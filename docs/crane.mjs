// 종이학: 정사각형 종이 한 장이 그대로 접힌 모양이다. 네 귀퉁이가 머리·날개·꼬리·날개가 된다.
// 꼭짓점마다 '펼친 자리'와 '접힌 자리'를 함께 두고 그 사이를 움직여, 날아온 학이 그대로 글 종이로 펼쳐진다.
import { BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, MeshStandardMaterial, NoBlending, RGBADepthPacking } from './vendor/three.mjs';

const SIZE = .6, STEPS = 4;
/** [접힌 자리 x, y, z] · 앞은 +x, 위는 +y, 날개는 ±z. a 는 앞쪽(또는 왼쪽) 모서리, b 는 그 반대쪽. */
const KEEL = [[.07, -.34, .05], [-.07, -.34, .05], [-.07, -.34, -.05], [.07, -.34, -.05]];
const wing = s => ({ ridge: [0, .11, s * .1], bend: [-.01, .15, s * .74], tip: [-.08, .13, s * 1.24], a1: [.35, .03, s * .2], a2: [.15, .1, s * .8], b1: [-.35, .03, s * .2], b2: [-.2, .1, s * .8], wing: s });
const PARTS = [
  { ridge: [.24, .07, 0], bend: [.8, .8, 0], tip: [1.08, .58, 0], a1: [.34, -.06, -.055], a2: [.86, .73, -.022], b1: [.34, -.06, .055], b2: [.86, .73, .022], wing: 0 },
  wing(1),
  { ridge: [-.24, .07, 0], bend: [-.82, .68, 0], tip: [-1.1, .97, 0], a1: [-.34, -.06, .055], a2: [-.88, .62, .022], b1: [-.34, -.06, -.055], b2: [-.88, .62, -.022], wing: 0 },
  wing(-1),
];
const CORNERS = [[.5, .5], [-.5, .5], [-.5, -.5], [.5, -.5]], MIDS = [[0, .5], [-.5, 0], [0, -.5], [.5, 0]];
const mix = (a, b, t) => a.map((value, index) => value + (b[index] - value) * t);

function geometry() {
  const fold = [], flat = [], beat = [];
  const put = (p, side) => { fold.push(p.at[0] * SIZE, p.at[1] * SIZE, p.at[2] * SIZE); flat.push(...p.on); beat.push(side, side ? Math.max(0, (Math.abs(p.at[2]) - .1) / 1.14) : 0); };
  const triangle = (a, b, c, side) => {
    const at = (i, j) => { const u = i / STEPS, v = j / STEPS, w = 1 - u - v; return { at: [0, 1, 2].map(k => a.at[k] * w + b.at[k] * u + c.at[k] * v), on: [0, 1].map(k => a.on[k] * w + b.on[k] * u + c.on[k] * v) }; };
    for (let i = 0; i < STEPS; i += 1) for (let j = 0; j < STEPS - i; j += 1) {
      put(at(i, j), side); put(at(i + 1, j), side); put(at(i, j + 1), side);
      if (i + j < STEPS - 1) { put(at(i + 1, j), side); put(at(i + 1, j + 1), side); put(at(i, j + 1), side); }
    }
  };
  PARTS.forEach((part, index) => {
    const corner = CORNERS[index], hump = { at: [0, .24, 0], on: [0, 0] };
    const ridge = { at: part.ridge, on: mix([0, 0], corner, .46) }, bend = { at: part.bend, on: mix([0, 0], corner, .8) }, tip = { at: part.tip, on: corner };
    // 귀퉁이 앞뒤의 변. 0번 변(위쪽)은 머리와 왼쪽 날개 사이다.
    for (const [side, mid] of [['a', (index + 3) % 4], ['b', index]]) {
      const m = { at: KEEL[mid === 0 ? 0 : mid === 1 ? 1 : mid === 2 ? 2 : 3], on: MIDS[mid] };
      const near = { at: part[`${side}1`], on: mix(MIDS[mid], corner, .46) }, far = { at: part[`${side}2`], on: mix(MIDS[mid], corner, .8) };
      for (const [p, q, r] of [[hump, m, ridge], [m, near, ridge], [ridge, near, bend], [near, far, bend], [bend, far, tip]]) side === 'a' ? triangle(p, q, r, part.wing) : triangle(p, r, q, part.wing);
    }
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(fold), 3));
  shape.setAttribute('sheet', new BufferAttribute(new Float32Array(flat), 2));
  shape.setAttribute('beat', new BufferAttribute(new Float32Array(beat), 2));
  shape.computeVertexNormals();
  return shape;
}

/**
 * 종이꽃: 정사각형 종이로 접은 백합이다. 종이 가운데가 꽃 밑, 네 귀퉁이가 꽃잎 끝이고 꽃의 얼굴은 +z 를 본다.
 * 대각선(꽃잎 등줄기)과 그 양옆, 변의 가운데에 접힌 선이 있다. 꽃잎 사이 종이는 안으로 접혀 들어가 있다.
 * 자리와 결은 모두 셰이더(lily)가 sheet 에서 구한다. position 에는 그 면의 가운데 방향을 담아, 접힌 선에서만 빛이 꺾이게 한다. 면은 늘어나지 않고 접힌 선에서만 꺾인다.
 */
const PETAL = 16, RINGS = 22; // PETAL: 등줄기에서 옆 접힌 선까지의 각도
function flower() {
  const at = [], flat = [], beat = [], TAU = Math.PI * 2, tuck = 45 - PETAL, steps = [0, tuck / 4, tuck / 2, tuck * .75, tuck, ...[1, 2, 3, 4].map(k => tuck + PETAL * k / 4)];
  const rays = [0, 1, 2, 3].flatMap(k => [...steps.map(a => k * 90 + a), ...steps.slice(1, -1).reverse().map(a => k * 90 + 90 - a)]).map(a => a / 360 * TAU);
  const put = (angle, ring, face) => { // 꽃잎이 말리기 시작하는 선에 면의 경계를 맞춘다.
    const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle)), edge = .5 / Math.max(c, s), curl = Math.min(edge, .5 / (c + s)), half = RINGS / 2, far = ring < half ? curl * ring / half : curl + (edge - curl) * (ring - half) / half, x = Math.cos(angle) * far, y = Math.sin(angle) * far; at.push(Math.cos(face), Math.sin(face), 0); flat.push(x, y); beat.push(2, 0); };
  rays.forEach((a, k) => { const b = rays[(k + 1) % rays.length] + (k + 1 === rays.length ? TAU : 0), c = (a + b) / 2; for (let ring = 0; ring < RINGS; ring += 1) { put(a, ring, c); put(a, ring + 1, c); put(b, ring + 1, c); if (ring) { put(a, ring, c); put(b, ring + 1, c); put(b, ring, c); } } });
  // 꽃술: 가운데서 솟은 가는 종이 띠와 둥근 머리. 꽃잎이 풀릴 때 먼저 안으로 사라진다.
  for (let i = 0; i < 9; i += 1) {
    const a = i / 9 * TAU + (i % 2) * .2, out = i % 3 ? .085 : .035, top = i % 3 ? .4 : .45, x = Math.cos(a), y = Math.sin(a), wide = .007, head = .018;
    const root = [x * .01, y * .01, .06], tip = [x * out, y * out, top], side = [-y, x], move = (p, k, up = 0) => [p[0] + side[0] * k, p[1] + side[1] * k, p[2] + up];
    for (const spot of [move(root, wide), move(tip, wide), move(tip, -wide), move(root, wide), move(tip, -wide), move(root, -wide), move(tip, head), move(tip, 0, head * 1.5), move(tip, -head), move(tip, -head), move(tip, 0, -head), move(tip, head)]) { at.push(...spot); flat.push(0, 0); beat.push(3, 0); }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); shape.setAttribute('sheet', new BufferAttribute(new Float32Array(flat), 2)); shape.setAttribute('beat', new BufferAttribute(new Float32Array(beat), 2));
  shape.computeVertexNormals(); return shape;
}

/**
 * 종이별: 글 종이를 세 번 반으로 접어 가는 띠를 만들고, 띠를 오각형으로 다섯 번 감은 뒤 옆을 눌러 부풀린 별이다.
 * 펴질 때는 그 차례를 거꾸로 밟는다. 자리는 셰이더(paperStar)가 구하고, position 에는 감긴 마디 번호와 띠 겹의 가운데를 담는다.
 */
const BAND = .125, SIDE = BAND / Math.sin(Math.PI * .4), HOP = SIDE * 1.309017, SLANT = 1 / Math.tan(Math.PI * .4); // 띠 너비, 오각형 한 변, 마디 길이, 접는 선의 기울기
function paperStarShape() {
  const at = [], flat = [], beat = [];
  const crease = (i, v) => (i <= -3 ? -.5 : i >= 3 ? .5 : Math.max(-.5, Math.min(.5, i * HOP + (i % 2 ? -1 : 1) * (v - BAND / 2) * SLANT))); // 짝수 선은 오른쪽으로, 홀수 선은 왼쪽으로 기운다.
  for (let panel = 0; panel < 8; panel += 1) for (let k = -3; k < 3; k += 1) { // 별의 겉이 되는 겹(4번)만 촘촘하게 나눈다.
    const ACROSS = panel === 4 ? 16 : 3, UP = panel === 4 ? 8 : 1;
    const low = -.5 + panel * BAND, mirrored = panel % 2 === 1, point = (a, b) => { const y = low + BAND * b / UP, v = mirrored ? BAND * (1 - b / UP) : BAND * b / UP, l = crease(k, v), r = crease(k + 1, v); return [l + (r - l) * a / ACROSS, y]; };
    for (let a = 0; a < ACROSS; a += 1) for (let b = 0; b < UP; b += 1) for (const [i, j] of [[a, b], [a + 1, b], [a + 1, b + 1], [a, b], [a + 1, b + 1], [a, b + 1]]) { at.push(k, low + BAND / 2, 0); flat.push(...point(i, j)); beat.push(4, 0); }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); shape.setAttribute('sheet', new BufferAttribute(new Float32Array(flat), 2)); shape.setAttribute('beat', new BufferAttribute(new Float32Array(beat), 2));
  shape.computeVertexNormals(); return shape;
}
const STAR = `
const float BAND = ${BAND}, HOP = ${HOP.toFixed(6)}, THIN = .0011, THICK = .0092, ROUND = ${(SIDE * .850651).toFixed(6)}; const vec2 HEART = vec2(${(HOP / 2).toFixed(6)}, ${(BAND - SIDE * .688191).toFixed(6)});
// 띠를 가로지르는 i 번째 선을 축으로 접는다. way 는 접히는 쪽(오른쪽 1, 왼쪽 -1), high 는 겹친 두께만큼 띄운 축의 높이.
vec3 wrap(vec3 p, float i, float way, float shut, float high){
  high *= smoothstep(.8, 1., shut); // 두께는 다 접혔을 때만 둔다. 펴지는 동안 접힌 선이 벌어지지 않는다.
  vec3 c = vec3(i * HOP, BAND * .5, high), d = normalize(vec3(mod(abs(i), 2.) > .5 ? -${SLANT.toFixed(6)} : ${SLANT.toFixed(6)}, 1., 0.)), r = p - c; float a = -way * shut * 3.14159265, k = cos(a), s = sin(a);
  return c + r * k + cross(d, r) * s + d * dot(d, r) * (1. - k);
}
vec3 paperStar(vec2 sheet, vec2 cell, float open){
  float part = cell.x, y0 = cell.y, flatten = smoothstep(.93, 1., open), ripple = smoothstep(.84, .95, open) * (1. - flatten);
  // 1. 부푼 별이 납작한 오각형이 된다. 2. 감긴 띠가 바깥 마디부터 하나씩 풀린다. 3. 세 번 접은 띠가 작은 겹부터 책장처럼 펴진다.
  float puff = 1. - smoothstep(0., .13, open);
  #define TURN(a) (1. - smoothstep(a, a + .13, open))
  vec3 high = vec3(.5, 1.5, 3.5) * THIN;
  // 앞의 겹이 다 펴진 뒤에 다음 겹이 펴져야 종이가 찢어지지 않는다.
  float o3 = 1. - smoothstep(.54, .67, open), o2 = 1. - smoothstep(.66, .80, open), o1 = 1. - smoothstep(.79, .95, open);
  high *= smoothstep(vec3(.8), vec3(1.), vec3(o1, o2, o3)); vec3 p = vec3(sheet, 0.); float y1 = abs(y0), y2 = y1 > .25 ? .5 - y1 : y1, a, c, s; vec2 q;
  if (y0 < 0.) { a = o1 * 3.14159265; c = cos(a); s = sin(a); q = vec2(p.y, p.z - high.x); p.y = q.x * c + q.y * s; p.z = high.x - q.x * s + q.y * c; }
  if (y1 > .25) { a = o2 * 3.14159265; c = cos(a); s = sin(a); q = vec2(p.y - .25, p.z - high.y); p.y = .25 + q.x * c - q.y * s; p.z = high.y + q.x * s + q.y * c; }
  if (y2 > .125) { a = o3 * 3.14159265; c = cos(a); s = sin(a); q = vec2(p.y - .125, p.z - high.z); p.y = .125 + q.x * c - q.y * s; p.z = high.z + q.x * s + q.y * c; }
  if (part > 1.5) p = wrap(p, 2., 1., TURN(.17), THICK * 1.5);
  if (part > .5) p = wrap(p, 1., 1., TURN(.34), THICK);
  if (part < -2.5) p = wrap(p, -2., -1., TURN(.10), THICK * 3.);
  if (part < -1.5) p = wrap(p, -1., -1., TURN(.25), THICK * 2.5);
  if (part < -.5) p = wrap(p, 0., -1., TURN(.42), THICK * 1.5);
  if (puff > 0.) { // 옆을 눌러 부풀린 별: 꼭짓점은 뾰족하게 남고 변의 가운데가 들어가며, 앞뒤가 볼록해진다.
    vec2 r = (p.xy - HEART) / ROUND; float far = length(r), turn = mod(atan(r.x, -r.y) + .6283185, 1.2566371) - .6283185, edge = .809017 / cos(.6283185 - abs(turn)), rim = min(1., far / edge), tip = 1.16, dent = .60;
    float star = tip * dent * .587785 / (dent * sin(.6283185 - abs(turn)) + tip * sin(abs(turn))), side = mod(abs(part), 2.) > .5 ? 1. : -1., inner = y0 > 0. && y0 < .125 ? 1. : .5; // 겉이 아닌 겹은 살짝 안으로 들인다.
    vec2 to = (far > 1e-4 ? r / far * rim * star : r) * inner; p.xy = mix(p.xy, HEART + to * ROUND, puff); p.z = mix(p.z, p.z * mix(1., .3, rim * rim), puff) + puff * side * inner * (.5 * (1. - rim) + .04) * ROUND;
  }
  float free = smoothstep(.12, .55, open);
  p.x -= HEART.x * (1. - free); p.y -= mix(HEART.y, .0625, free) + .0625 * (1. - o3) + .125 * (1. - o2) - .25 * (1. - o1); p.z -= THICK * (1. - free);
  p.z += ripple * .035 * (abs(fract(sheet.y * 4. + .5) * 2. - 1.) - .5); // 접었던 자리가 물결처럼 남았다가 눌려 판판해진다.
  return p * mix(4.2, 1., smoothstep(.06, .72, open));
}`;

/**
 * 주름 종이공: 종이를 가로로 반 접고, 세로로 잘게 주름을 잡아 둥글게 만 뒤 위아래를 오므린 장식이다.
 * 오므린 끝이 풀리고 → 말린 종이가 펴지고 → 주름이 펴지고 → 반 접힌 종이가 열린다. 자리는 셰이더(paperBall)가 구하고 position.y 에는 접힌 쪽을 담는다.
 */
const PLEATS = 16;
function paperBallShape() {
  const at = [], flat = [], beat = [], ACROSS = PLEATS * 2, UP = 24;
  for (let a = 0; a < ACROSS; a += 1) for (let b = 0; b < UP; b += 1) for (const [i, j] of [[a, b], [a + 1, b], [a + 1, b + 1], [a, b], [a + 1, b + 1], [a, b + 1]]) { at.push(0, b < UP / 2 ? -1 : 1, 0); flat.push(i / ACROSS - .5, j / UP - .5); beat.push(5, 0); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); shape.setAttribute('sheet', new BufferAttribute(new Float32Array(flat), 2)); shape.setAttribute('beat', new BufferAttribute(new Float32Array(beat), 2));
  shape.computeVertexNormals(); return shape;
}
const BALL = `
vec3 paperBall(vec2 sheet, float half2, float open){
  float pinch = 1. - smoothstep(.0, .26, open), curl = 1. - smoothstep(.16, .60, open), shut = 1. - smoothstep(.70, .93, open), flatten = smoothstep(.90, 1., open), pleat = mix(.10, 1., 1. - smoothstep(.48, .74, open)) * (1. - flatten);
  float m = abs(sheet.y) - .25, bend = max(.001, pinch * 6.2831853), up = sin(bend * m) / bend, drop = (1. - cos(bend * m)) / bend, turn = max(.002, curl * 6.2831853), round = 1. / turn, a = sheet.x * turn;
  float ridge = abs(fract(sheet.x * ${PLEATS}. + .5) * 2. - 1.) - .5, deep = ridge * .030 * pleat * (1. - .55 * pinch * smoothstep(.12, .25, abs(m))) + half2 * .0022 * smoothstep(.0, .3, shut) - drop;
  vec3 p = vec3((round + deep) * sin(a), up, deep * cos(a) - 2. * round * sin(a * .5) * sin(a * .5) + round * smoothstep(.55, 1., curl));
  // 반 접힌 뒷장은 접힌 선을 축으로 열린다.
  if (half2 < 0.) { float w = shut * 3.14159265, y = -(up + .25), z = p.z; p.y = y * cos(w) - .25; p.z = z + y * sin(w); }
  p.y += .25 * (1. - shut);
  return p * mix(2.6, 1., smoothstep(.10, .72, open));
}`;

const LILY = `
const float DEG = .0174533, BETA = ${PETAL}. * DEG, TUCK = ${45 - PETAL}. * DEG;
// 등줄기가 축에서 a 만큼 벌어졌을 때, 변의 가운데 선이 있을 수 있는 범위(가운데, 폭).
vec2 reach(float a){ float x = cos(a), y = sin(a) * .70711; return vec2(atan(y, x), acos(min(1., .70711 / length(vec2(x, y))))); }
vec3 lily(vec2 sheet, float open, float bloom, float sway){
  float sx = sheet.x < 0. ? -1. : 1., sy = sheet.y < 0. ? -1. : 1.; vec2 on = abs(sheet); bool wide = on.x >= on.y; vec2 q = wide ? on : on.yx;
  // 1. 말린 꽃잎이 하나씩 펴진다. 2. 마주 보는 꽃잎끼리 벌어지며 안에 접혀 있던 종이가 나온다. 3. 자국만 남고 판판해진다.
  float order = sx > 0. ? (sy > 0. ? 0. : 2.) : (sy > 0. ? 3. : 1.), pair = sx * sy;
  float uncurl = smoothstep(.0, .2, open - order * .055);
  float first = mix(26., 78., smoothstep(.25, .8, open)), second = mix(26., 70., smoothstep(.36, .9, open)), last = smoothstep(.86, 1., open);
  first = mix(first, 90., last) * DEG; second = mix(second, 90., last) * DEG;
  vec2 ra = reach(first), rb = reach(second); float low = max(ra.x - ra.y, rb.x - rb.y), high = min(ra.x + ra.y, rb.x + rb.y);
  float mid = low > high ? .5 * (low + high) : mix(low, high, mix(.29, .2, smoothstep(.4, .8, open))), tilt = pair > 0. ? first : second;
  vec3 D = vec3(sin(tilt) * .70711, sin(tilt) * .70711, cos(tilt)), M = vec3(sin(mid), 0., cos(mid)), X = cross(D, M);
  float k = dot(D, M), n = max(1e-5, 1. - k * k), a = (cos(BETA) - k * cos(TUCK)) / n, b = (cos(TUCK) - k * cos(BETA)) / n, c = sqrt(max(0., 1. - a * a - b * b - 2. * a * b * k) / n);
  vec3 T = normalize(a * D + b * M + c * X), p; vec2 side = vec2(cos(TUCK), sin(TUCK));
  if (q.y > q.x * side.y / side.x) p = T * ((q.x - q.y) * .70711 / sin(BETA)) + D * ((side.x * q.y - side.y * q.x) / sin(BETA)); else { float up = q.y / side.y; p = T * up + M * (q.x - up * side.x); }
  // 꽃잎 말기: 등줄기를 따라 바깥으로 둥글게 휘고 양옆도 뒤로 살짝 말린다.
  float u = (q.x + q.y) * .70711, s = u - .3536;
  if (s > 0.) {
    float bend = (1. - uncurl) * (mix(-1.6, 5.9, bloom) + sway * 5. * (.6 + .4 * sin(order * 2.1))) + uncurl * (1. - last) * .5, roll = (1. - uncurl) * bloom * 11. * smoothstep(0., .22, s);
    if (abs(bend) < .02) bend = .02 * (1. - last) + .001;
    vec3 E = vec3(.70711, .70711, 0.), F = vec3(-.70711, .70711, 0.), off = p - D * u; float along = dot(off, D), across = dot(off, F), thick = dot(off, vec3(E.xy * cos(tilt), -sin(tilt)));
    float ang = tilt + bend * s; vec3 back = vec3(E.xy * cos(ang), -sin(ang));
    if (roll > .01) { thick += (1. - cos(roll * across)) / roll; across = sin(roll * across) / roll; }
    p = D * .3536 + E * ((cos(tilt) - cos(ang)) / bend) + vec3(0., 0., (sin(ang) - sin(tilt)) / bend) + F * across + back * thick + vec3(E.xy * sin(ang), cos(ang)) * along;
  }
  p = vec3((wide ? p.xy : p.yx) * vec2(sx, sy), p.z);
  // 펴는 손에 눌린 종이의 잔 구김. 접힌 동안과 다 펴졌을 때는 없다.
  p.z += .012 * sin(sheet.x * 17. + 1.) * sin(sheet.y * 13. + 2.) * smoothstep(.5, .85, open) * (1. - last);
  p.z -= .24 * (1. - smoothstep(.3, .8, open));
  return p * mix(2.05, 1., smoothstep(.15, .85, open));
}
vec3 lilyNormal(vec2 sheet, vec2 face, vec4 pose){
  vec2 at = sheet + face * .004 - sheet * .01, x = face * .002, y = vec2(-x.y, x.x) * min(1., length(at) * 2.); vec3 o = lily(at, 1. - pose.x, pose.y, pose.z);
  return normalize(cross(lily(at + x, 1. - pose.x, pose.y, pose.z) - o, lily(at + y, 1. - pose.x, pose.y, pose.z) - o));
}`;

const SHAPE = `${LILY}${STAR}${BALL}
attribute vec2 sheet; attribute vec2 beat; attribute vec4 pose; attribute vec4 paint; attribute float gloss;
vec3 craneShape(){
  vec3 p = position; float w = beat.y;
  // 날개는 뿌리를 축으로 돌고, 끝으로 갈수록 조금 늦게 따라온다.
  float turn = pose.y * (.72 + .5 * w) + pose.z * w * w;
  float hinge = .06; vec2 q = vec2(p.y - .03, abs(p.z) - hinge);
  if (beat.x > 4.5) return paperBall(sheet, position.y, 1. - pose.x);
  if (beat.x > 3.5) return paperStar(sheet, position.xy, 1. - pose.x);
  if (beat.x > 2.5) { float gone = 1. - smoothstep(0., .22, 1. - pose.x); return vec3(p.xy * gone, p.z * gone - .24) * 2.05; }
  if (beat.x > 1.5) return lily(sheet, 1. - pose.x, pose.y, pose.z);
  if (beat.x != 0. && q.y > 0.) { float c = cos(turn), s = sin(turn); p.y = .03 + q.x * c + q.y * s; p.z = beat.x * (hinge + q.y * c - q.x * s); }
  float open = 1. - pose.x, edge = max(abs(sheet.x), abs(sheet.y)) * 2.;
  // 가운데가 먼저 펴지고 귀퉁이가 뒤따라 펴진다.
  float t = clamp(open * 1.5 - edge * .5, 0., 1.); t = t * t * (3. - 2. * t);
  float crease = (abs(abs(sheet.x) - abs(sheet.y)) - .16) * .05 + .02 * sin(sheet.x * 9.) * sin(sheet.y * 8.);
  vec3 flatPaper = vec3(sheet, crease * (1.25 - open) * 1.6 + sin(open * 3.1416) * .16 * edge);
  p = mix(p, flatPaper, t);
  #ifdef USE_INSTANCING
  if (pose.w > 1.5) { // 병 안: 유리에 닿은 날개는 뚫고 나가지 않고 안쪽으로 휜다.
    vec3 at = (instanceMatrix * vec4(p, 1.)).xyz; float size = dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
    at.y = max(at.y, .17); float room = mix(.885, .53, smoothstep(1.5, 2.3, at.y)), r = length(at.xz); if (r > room) { at.xz *= room / r; at.y += (r - room) * .35; }
    p = transpose(mat3(instanceMatrix)) * (at - instanceMatrix[3].xyz) / size;
  }
  #endif
  return p;
}`;
const PAPER = `
const float BAND = ${BAND}, HOP = ${HOP.toFixed(6)};
varying vec2 vSheet; varying vec4 vPaint; varying float vOpen; varying float vShow; varying float vBloom; varying float vStar; varying vec2 vAt5; varying vec3 vEx, vEy, vEz; varying float vGloss, vBall;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y); }
float line(float x, float width){ float d = abs(fract(x) - .5), e = fwidth(x); return smoothstep(.5 - width - e, .5 - width + e, d); }`;

function patch(material, paint) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${SHAPE}\n${paint ? 'varying vec2 vSheet; varying vec4 vPaint; varying float vOpen; varying float vShow; varying float vBloom; varying float vStar; varying vec2 vAt5; varying vec3 vEx, vEy, vEz; varying float vGloss, vBall;' : ''}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n if (beat.x > 1.5 && beat.x < 2.5) objectNormal = lilyNormal(sheet, position.xy, pose);')
      .replace('#include <begin_vertex>', `vec3 transformed = craneShape();${paint ? 'vSheet = sheet; vPaint = paint; vOpen = 1. - pose.x; vShow = min(1., pose.w); vGloss = gloss; vBall = beat.x > 4.5 ? 1. : 0.; vStar = beat.x > 3.5 ? 1. + pose.y : 0.; vAt5 = transformed.xy / (4.2 * ROUND); { mat3 turned = mat3(modelViewMatrix) * mat3(instanceMatrix); vEx = normalize(turned[0]); vEy = normalize(turned[1]); vEz = normalize(turned[2]); } vBloom = beat.x > 3.5 ? 0. : beat.x > 2.5 ? 2. : beat.x > 1.5 ? 1. : 0.;' : ''}`);
    if (!paint) return;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${PAPER}`)
      .replace('#include <color_fragment>', `
        vec2 on = vSheet; vec3 tone = vPaint.rgb;
        float fibre = grain(on * vec2(210., 34.)) * .5 + grain(on * vec2(40., 260.)) * .5, cloud = grain(on * 9.);
        tone = mix(pow(tone, vec3(1.45)), tone, smoothstep(.25, .9, vOpen)); tone *= .93 + .09 * fibre + .04 * cloud;
        // 줄 종이와 모눈종이는 접혀 있을 때도 무늬가 보인다.
        if (vPaint.a > .5 && vPaint.a < 1.5) tone = mix(tone, vec3(.77, .62, .2), .55 * line(on.y * 11., .035));
        if (vPaint.a > 1.5) tone = mix(tone, vec3(.86, .53, .31), .5 * max(line(on.x * 14., .04), line(on.y * 14., .04)));
        // 종이꽃은 가운데로 갈수록 색이 짙고, 꽃술 자리는 노랗다. 펴지면 사라진다.
        if (vBloom > 1.5) tone = vec3(.98, .74, .2) * (.9 + .1 * fibre); else if (vBloom > .5) { float r = length(on), shut = 1. - smoothstep(.1, .75, vOpen); vec3 deep = tone * tone * vec3(1., .86, .9); tone = mix(tone, deep, shut * .55 * smoothstep(.46, .14, r)); tone = mix(tone, vec3(1.), shut * .3 * smoothstep(.42, .68, r)); }
        // 접었던 자국: 종이 결이 눌려 조금 밝고 가장자리가 어둡다.
        float a = abs(on.x), b = abs(on.y), d = min(min(a, b), abs(a - b) * .7071), mark = 0.;
        if (vBloom > .5 && vBloom < 1.5) { // 백합의 접힌 선. 다 펴진 뒤에도 자국이 남는다.
          float lo = min(a, b), hi = max(a, b), side = abs(lo * ${Math.cos((45 - PETAL) * Math.PI / 180).toFixed(5)} - hi * ${Math.sin((45 - PETAL) * Math.PI / 180).toFixed(5)}); d = min(d, side); float ridge = min((hi - lo) * .7071, 9.); mark = smoothstep(.007, 0., d) * smoothstep(.02, .06, hi); tone *= 1. + .05 * smoothstep(.02, .008, ridge) * smoothstep(.0, .008, ridge); tone *= 1. - .05 * smoothstep(.03, 0., side) * step(lo * ${Math.cos((45 - PETAL) * Math.PI / 180).toFixed(5)}, hi * ${Math.sin((45 - PETAL) * Math.PI / 180).toFixed(5)}); }
        if (vBall > .5) { d = min(b, abs(fract(on.x * ${PLEATS * 2}. + .5) - .5) / ${PLEATS * 2}.); mark = .55 * smoothstep(.004, 0., d); }
        else if (vStar > .5) { // 띠의 접힌 선(가로 일곱 줄)과 감았던 선(비스듬한 다섯 줄).
          float row = on.y * 8., v = abs(fract(row * .5) * 2. - 1.); v = (1. - v) * BAND; float line1 = abs(fract(row + .5) - .5) / 8. + step(.47, b) * 9., i = floor(on.x / HOP + .5), slant = on.x - i * HOP - (mod(abs(i), 2.) > .5 ? -1. : 1.) * (v - BAND * .5) * ${SLANT.toFixed(5)}; d = min(line1, abs(slant) + step(2.5, abs(i)) * 9.); mark = .6 * smoothstep(.005, 0., line1) + .3 * smoothstep(.005, 0., abs(slant) + step(2.5, abs(i)) * 9.); }
        float bent = smoothstep(.012, .0, d); tone *= 1. - .07 * bent * (1. - .4 * vOpen);
        tone = mix(tone, vec3(1., .985, .95) * .92, .55 * smoothstep(.488, .494, max(a, b)) * (1. - vOpen)); // 자른 단면은 속살이 희다.
        if (!gl_FrontFacing) tone = mix(tone, vec3(1., .985, .95), (vBloom > .5 ? .22 : vStar > .5 ? .18 : .5) * (1. - vOpen));
        // 걸려 있는 장식은 빛나는 유리와 금속처럼 보인다. 광택이 걷히면 종이다.
        { vec3 deep = tone * tone * tone; deep = mix(vec3(dot(deep, vec3(.3, .6, .1))), deep, .80) * .78; tone = mix(tone, deep, vGloss * .9); }
        diffuseColor.rgb = tone;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .17, vGloss);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = .5 * vGloss;')
      // 부푼 별의 면: 꼭짓점과 오목한 곳을 잇는 산과 골을 점마다 구해 또렷하게 꺾는다.
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        if (vStar > .5 && vBall < .5 && vOpen < .13) { float puff = 1. - smoothstep(0., .13, vOpen), turn = mod(atan(vAt5.x, -vAt5.y) + .6283185, 1.2566371) - .6283185, side = sign(turn), base = atan(vAt5.x, -vAt5.y) - turn, da = base + side * .6283185;
          vec3 top = vec3(0., 0., .5), tip = vec3(sin(base), -cos(base), 0.) * 1.16 - top, dent = vec3(sin(da), -cos(da), 0.) * .60 - top, face = normalize(cross(tip, dent) * side); if (face.z < 0.) face = -face; face = normalize(face + vec3(vAt5 * .35, 0.));
          float back = dot(vEz, normalize(vViewPosition)) < 0. ? -1. : 1.; normal = normalize(mix(normal, normalize(vEx * face.x + vEy * face.y + vEz * face.z * back), puff)); }`)
      // 손으로 만진 종이의 잔 요철과 섬유. 다 펴지면 판판하다.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 at = vSheet, e = vec2(.012, 0.); float k = (1. - vGloss) * (1. - vOpen * .9); vec2 dent = vec2(grain(at * 13. + e.xy * 13.) - grain(at * 13. - e.xy * 13.), grain(at * 13. + e.yx * 13.) - grain(at * 13. - e.yx * 13.)) * .26, rough = vec2(grain(at * 150.) - .5, grain(at * 150. + 31.) - .5) * .12; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); normal = normalize(normal + (normalize(dx) * (dent.x + rough.x) + normalize(dy) * (dent.y + rough.y)) * k); }`)
      // 얇은 종이는 뒤에서 온 햇빛이 비쳐 제 색으로 밝아진다.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { float back = max(0., -dot(normal, directionalLights[0].direction)); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * diffuseColor.rgb * back * .13 * (1. - vGloss); }
        #endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(.05, .3, vOpen); if (vStar > .5) totalEmissiveRadiance += (diffuseColor.rgb * .75 + vec3(.25, .2, .1)) * (vStar - 1.);`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n // 다 펴지면 화면의 글 종이와 같은 색이 된다.\n vec3 page = mix(sRGBTransferOETF(vec4(pow(vPaint.rgb, vec3(1. / 1.12)), 1.)).rgb, vec3(1.), .5); page *= 1. - .09 * mark; bool lily = vBloom > .5 || vStar > .5; gl_FragColor.rgb = mix(gl_FragColor.rgb, page * (.975 + .03 * grain(vSheet * 60.)), .85 * smoothstep(lily ? .86 : .7, 1., vOpen));\n gl_FragColor = vec4(gl_FragColor.rgb * vShow, vShow);`);
  };
  material.customProgramCacheKey = () => `crane-${paint}`;
  return material;
}

/** 종이학(또는 종이꽃, 종이별) 여럿을 한 번에 그린다. pose = [접힘, 날개 각도, 날개 끝 휘어짐, 보임], paint = [빨강, 초록, 파랑, 무늬]. */
export function makeCranes(count, kind = 'crane') {
  const mesh = new InstancedMesh(kind === 'flower' ? flower() : kind === 'star' ? paperStarShape() : kind === 'ball' ? paperBallShape() : geometry(), patch(new MeshStandardMaterial({ roughness: .82, metalness: 0, side: DoubleSide, flatShading: kind !== 'flower', blending: NoBlending }), true), count);
  mesh.customDepthMaterial = patch(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), false);
  const pose = new InstancedBufferAttribute(new Float32Array(count * 4), 4), paint = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const gloss = new InstancedBufferAttribute(new Float32Array(count), 1); mesh.geometry.setAttribute('gloss', gloss);
  mesh.geometry.setAttribute('pose', pose); mesh.geometry.setAttribute('paint', paint);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, pose, paint, gloss };
}

/** 모양이 섞인 여럿. kinds[i] 가 i 번째의 모양이고, 쓰는 방법은 makeCranes 와 같다. */
export function makeMixed(kinds) {
  const sets = {}, seat = kinds.map(kind => { const set = sets[kind] ??= { size: 0 }; return [kind, set.size++]; }), group = new Group();
  for (const [kind, set] of Object.entries(sets)) { Object.assign(set, makeCranes(set.size, kind)); group.add(set.mesh); }
  const all = Object.values(sets), relay = name => ({ setXYZW: (i, ...four) => sets[seat[i][0]][name].setXYZW(seat[i][1], ...four), setX: (i, one) => sets[seat[i][0]][name].setX(seat[i][1], one), set needsUpdate(on) { all.forEach(set => { set[name].needsUpdate = on; }); } });
  group.setMatrixAt = (i, matrix) => sets[seat[i][0]].mesh.setMatrixAt(seat[i][1], matrix); group.instanceMatrix = { set needsUpdate(on) { all.forEach(set => { set.mesh.instanceMatrix.needsUpdate = on; }); } };
  return { mesh: group, pose: relay('pose'), paint: relay('paint'), gloss: relay('gloss') };
}
