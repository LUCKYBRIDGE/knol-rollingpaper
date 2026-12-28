// 종이별이 떠 있는 밤하늘. 은하수·잔별·달·종이로 오린 언덕과 마을을 모두 코드로 그린다(사진과 모델 파일이 없다).
// 글마다 별 하나다. 별들은 점선으로 이어진 별자리가 되어 떠 있다가, 내려오면서 종이별이었음이 드러난다.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Mesh, PlaneGeometry, Points, Quaternion, ShaderMaterial, Vector3 } from './vendor/three.mjs';

export const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }`;
/** 하늘 색. uPale 이 커지면 새벽을 지나 글을 읽는 밝은 벽이 된다. */
export const SKY = `${NOISE}
uniform float uTime, uPale, uGone, uShoot; uniform vec3 uMoon; // 자리와 크기
float ridged(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * (1. - abs(noise(p) * 2. - 1.)); p = p * 2.07 + 3.7; a *= .5; } return s; }
vec3 wall(vec2 p){
  // 깊은 밤에서 지평선의 희미한 빛까지. 카메라를 오래 열어 둔 하늘처럼 아래로 갈수록 옅은 청록과 살구빛이 돈다.
  float high = smoothstep(-1.5, 8.5, p.y); vec3 sky = mix(vec3(.115, .165, .27), vec3(.030, .050, .125), pow(high, .7));
  sky += vec3(.30, .21, .15) * .62 * exp(-max(0., p.y + .9) * 1.15) + vec3(.05, .13, .13) * exp(-pow((p.y - 1.2) / 1.6, 2.)) * .55;
  // 은하수: 별구름과 그 가운데를 가르는 먼지 띠. 한쪽 끝이 더 밝다.
  vec2 q = vec2(p.x * .80 + p.y * .60, p.y * .80 - p.x * .60); float bend = .55 * (fbm(q * .33) - .5), across = (q.y - 1.35 + bend) / 1.15, band = exp(-across * across), core = exp(-pow((q.x - 2.4) / 3.2, 2.));
  float cloud = fbm(q * vec2(1.1, 1.9) + 4.), fine = fbm(q * vec2(3.2, 4.6)), dust = smoothstep(.44, .80, ridged(q * vec2(.75, 1.5) + 2.)) * exp(-pow((across + .10) / .62, 2.));
  sky += band * (.35 + .65 * core) * (mix(vec3(.17, .20, .33), vec3(.42, .31, .27), core * smoothstep(1., 0., abs(across))) * (.35 + 1.1 * cloud * cloud + .7 * fine * cloud)) * (1. - .82 * dust);
  for (int k = 0; k < 4; k++) { // 잔별 네 겹. 어두운 별이 훨씬 많고, 아주 밝은 별은 드물다.
    float f = float(k), many = 2.1 + f * f * .95 + f * 1.6; vec2 g = p * many + f * 17.3, cell = floor(g); float pick = hash(cell + f * 3.1);
    if (pick > .80 - band * .30 * min(1., f)) { vec2 at = vec2(hash(cell + 1.7), hash(cell + 8.3)) * .8 + .1; float d = length(fract(g) - at) / many, rare = pow(hash(cell + 4.4), 9.), wink = 1. - .35 * rare - (.22 + .2 * rare) * (.5 + .5 * sin(uTime * (.8 + pick * 2.4) + pick * 60.)), big = .0062 + .012 * rare, lum = .30 + .95 * rare + .25 * hash(cell + 6.1);
      vec3 hue = mix(vec3(.66, .79, 1.), vec3(1., .83, .62), smoothstep(.35, .95, hash(cell + 2.2))); sky += hue * wink * lum * (1. - .5 * dust) * (exp(-d * d / (big * big)) + .16 * rare * exp(-d / (big * 3.)) * smoothstep(.5, .3, max(abs(fract(g.x) - .5), abs(fract(g.y) - .5)))) * smoothstep(-1.4, .8, p.y); }
  }
  // 달: 둥근 면에 비스듬히 든 햇빛, 바다와 크레이터, 어두운 쪽의 지구빛.
  vec2 m = (p - uMoon.xy) / uMoon.z / .33; float r2 = dot(m, m);
  if (r2 < 1.02) { vec3 n = vec3(m, sqrt(max(0., 1. - r2))); vec2 on = n.xy / (1. + n.z * .55) * 2.6; float seas = smoothstep(.42, .66, fbm(on * 1.05 + 11.)), pits = ridged(on * 2.6 + 5.) * .5 + fbm(on * 7.) * .5; vec3 way = normalize(vec3(-.80, .22, -.50)); float day = smoothstep(-.03, .30, dot(n, way) + (pits - .5) * .10);
    vec3 face = mix(vec3(.98, .94, .84), vec3(.60, .60, .60), seas * .75) * (.72 + .45 * pits); sky = mix(sky, face * day * 1.25 + min(sky, vec3(.26, .29, .38)) * .96 + vec3(.030, .038, .058) * pits, smoothstep(1.02, .97, r2)); }
  sky += vec3(.40, .38, .36) * (.34 * exp(-max(0., sqrt(r2) - .9) * 1.6) + .10 * exp(-max(0., sqrt(r2) - .9) * .45)) * mix(.62, 1., step(1., r2)); // 달무리는 달 앞에도 끼어 그늘진 쪽이 하늘보다 검지 않다.
  // 별똥별.
  float run = clamp(uShoot / .9, 0., 1.); vec2 w = p - (vec2(-1.2, 5.) + vec2(5.2, -2.3) * run), way = normalize(vec2(5.2, -2.3)); float along = dot(w, -way), off = abs(w.x * way.y - w.y * way.x); sky += vec3(1., .95, .85) * step(0., along) * exp(-along * 1.7) * exp(-off * off * 2600.) * sin(run * 3.1416) * 1.3;
  sky = pow(sky, vec3(1.55)) * 1.06;
  // 별이 종이로 풀리는 동안 은하수를 남기고, 족자의 실제 색은 아래 화면에서 비쳐 올라온다.
  vec3 horizon = mix(vec3(.31, .15, .28), vec3(.06, .08, .21), smoothstep(4.4, 10.6, p.y));
  return mix(sky, sky * .46 + horizon, smoothstep(.0, .86, uPale));
}`;

/** 달빛 아래 산줄기 한 겹. 멀수록 하늘빛에 잠겨 옅고, 골짜기마다 안개가 고인다. 가까운 산에는 전나무 숲이 선다. */
const HILL = `${NOISE}
varying vec2 vAt; uniform vec3 uTone, uMist; uniform float uSeed, uHigh, uTown, uTime, uRough, uFir;
float ground(float x){ float s = 0., a = 1., f = .23; for (int i = 0; i < 6; i++) { s += a * (noise(vec2(x * f + uSeed * 3.1, uSeed)) - .5); f *= 2.05; a *= uRough; } return uHigh + s * .92; }
// 전나무 한 그루: 곧은 우듬지에서 아래로 갈수록 처지며 넓어지고, 가지 끝이 들쭉날쭉하다.
float fir(vec2 p, float x, float tall, float key){ float y = p.y - ground(x) + tall * .06, v = y / tall; if (v < 0. || v > 1.) return 0.; float tier = fract(v * (7. + 3. * key) + key), side = p.x > x ? 1. : -1., wide = pow(1. - v, .82) * .19 * tall * (.62 + .55 * (1. - tier)) * (.82 + .36 * noise(vec2(v * 26. + key * 40., side * 3. + key))); return smoothstep(.006, -.006, abs(p.x - x) - wide - .004); }
void main(){
  float top = ground(vAt.x), shape = smoothstep(.010, -.010, vAt.y - top); vec3 lit = vec3(0.);
  if (uFir > 0.) for (int k = 0; k < 2; k++) for (int i = -2; i <= 2; i++) { float f = float(k), gap = uFir * (.36 + .17 * f), c = floor(vAt.x / gap) + float(i), key = hash(vec2(c, uSeed + f * 9.)), grove = smoothstep(.30, .62, noise(vec2(c * gap * .55, uSeed * 2.))); if (key < .92 * grove + .10) shape = max(shape, fir(vAt, (c + .15 + .7 * hash(vec2(c, uSeed + 2. + f))) * gap, uFir * (.55 + .75 * hash(vec2(c, uSeed + 4. + f))) * (.55 + .5 * grove), key)); }
  if (uTown > .5) for (int i = -2; i <= 2; i++) { // 골짜기 마을의 불빛. 창 몇 개와 눈 덮인 지붕의 어슴푸레한 윤곽만 보인다.
    float c = floor(vAt.x / .30) + float(i), r = hash(vec2(c, uSeed + 5.)), near = smoothstep(.40, .75, noise(vec2(c * .13, uSeed + 1.))); if (r > near) continue; float x = (c + .5 + (r - .5) * .7) * .30, base = ground(x) - .16 - .34 * hash(vec2(c, 3.)), y = vAt.y - base, dx = abs(vAt.x - x), w = .050 + .025 * r, h = .055 + .03 * r;
    float body = step(dx, w) * step(0., y) * step(y, h), roof = step(h, y) * step(dx, (w + .016) * (1. - (y - h) / .055)); lit = mix(lit, vec3(.020, .024, .038), body); lit = mix(lit, vec3(.10, .12, .17), roof);
    vec2 win = abs(vec2(dx - w * .5, y - h * .45)) - vec2(.010, .013); float glow = .84 + .16 * sin(uTime * (.4 + r) + r * 50.); lit += vec3(1.5, .92, .40) * glow * smoothstep(.004, -.004, max(win.x, win.y)) + vec3(1., .50, .18) * .20 * glow * exp(-length(vec2(dx, y - h * .4)) * 13.); }
  float deep = top - vAt.y, slope = ground(vAt.x + .03) - ground(vAt.x - .03), grit = fbm(vAt * vec2(11., 17.) + uSeed), face = fbm(vec2(vAt.x * 2.6 + deep * 1.3, deep * 4.2) + uSeed);
  // 달은 오른쪽 위에 있다. 달을 보는 비탈의 눈이 푸르게 빛난다.
  vec3 tone = uTone * (.62 + .55 * face + .30 * grit); tone += uMist * .55 * smoothstep(.02, .10, -slope + (face - .5) * .10) * smoothstep(.9, 0., deep) * (uFir > 0. ? .35 : 1.);
  float fog = smoothstep(.15, 1.5, deep + (fbm(vec2(vAt.x * .55 + uTime * .018, vAt.y * 1.6) + uSeed) - .5) * 1.1); tone = mix(tone, uMist, fog * .80) + lit * shape;
  gl_FragColor = vec4(pow(tone, vec3(1.)), shape);
}`;
function hill({ tone, mist, z, high, seed, rough, fir = 0, town = false }, time) {
  const mesh = new Mesh(new PlaneGeometry(46, 9), new ShaderMaterial({ uniforms: { uTone: { value: new Vector3(...tone) }, uMist: { value: new Vector3(...mist) }, uSeed: { value: seed }, uHigh: { value: high }, uRough: { value: rough }, uFir: { value: fir }, uTown: { value: town ? 1 : 0 }, uTime: time }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vAt = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: HILL }));
  mesh.position.set(0, high - 3.1, z); return mesh;
}

// 마지막 종이가 제자리를 떠난 다음 배경을 걷는다. .44부터는 이미 글 위치를 알고 있어야 한다.
// 열기와 다시 보기, 영상이 같은 시간을 쓰므로 되감아도 글과 장식의 순서가 보존된다.
export function letterTiming(count, first, interval, spread, pause = 0) {
  const gap = Math.min(interval, spread / Math.max(1, count - 1));
  const leave = order => first + order * gap;
  const rise = leave(Math.max(0, count - 1)) + .58;
  const clear = rise + .52, unfold = order => rise + .83 + pause + order * gap * .72;
  const progress = (seconds, order) => {
    const age = seconds - leave(order), open = seconds - unfold(order);
    if (age < .86) return .32 * age / .86;
    if (open < 0) return .32 + .12 * (age - .86) / (unfold(order) - leave(order) - .86);
    return .44 + .56 * open / 2.05;
  };
  return { leave, rise, clear, progress, end: unfold(Math.max(0, count - 1)) + 2.75 };
}

export const starTiming = count => letterTiming(count, .94, .29, 1.97, 1.18);

/** 밝은 첫 별에서 출발한 빛이 다음 별에 닿으면 앞선 점선부터 걷힌다. */
export function linkLight(age, fraction) {
  const pulse = Math.max(0, 1 - Math.abs(age + .34 - fraction * .44) / .19);
  return Math.min(1, Math.max(0, (.20 - age) / .28)) * (.82 + pulse * 2.4);
}

/** 0번은 당길 수 있는 별. 작은 별자리는 지그재그로, 여섯 장부터는 하트의 둘레를 따라 놓는다. */
export function constellation(count, random) {
  const few = [[0, .48], [.77, -.16], [-.28, -.63], [-1.04, .08], [-.62, .81]];
  const at = [], links = [], rows = Math.max(1, Math.ceil(Math.sqrt(count / 18)));
  if (count < 6) {
    for (let i = 0; i < count; i++) {
      at.push(count === 1 ? [0, .12] : few[i]);
      if (i) links.push([i - 1, i]);
    }
  } else {
    // 호 길이로 보간하여 꼭짓점에도 간격을 둔다. 안쪽 고리에는 둘레에 비례해 더 적은 별을 놓는다.
    // 하트의 오목한 곳과 아래 꼭짓점에 각도를 주어 양쪽 별이 겹치지 않게 한다.
    const path = [], distance = [0], samples = 256;
    const cubic = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * t * (1 - t) * (b * (1 - t) + c * t) + d * t ** 3;
    for (let i = 0; i <= samples; i++) {
      const part = 4 * Math.min(i, samples - i) / samples, t = part < 1 ? part : part - 1;
      const x = (i > samples / 2 ? -1 : 1) * (part < 1 ? cubic(0, .48, 1.29, 1.29, t) : cubic(1.29, 1.29, .55, 0, t));
      const y = part < 1 ? cubic(.53, 1.41, 1.14, .46, t) : cubic(.46, -.18, -.66, -1.13, t);
      path.push([x, y]);
      if (i) distance.push(distance[i - 1] + Math.hypot(x - path[i - 1][0], y - path[i - 1][1]));
    }
    for (let row = rows; row > 0; row--) {
      const first = at.length, n = Math.round((count - first) * 2 / (row + 1));
      const radius = row / rows;
      let j = 1;
      for (let k = 0; k < n; k++) {
        const along = distance[samples] * k / n;
        while (j < samples && distance[j] < along) j++;
        const part = (along - distance[j - 1]) / (distance[j] - distance[j - 1]);
        const [x, y] = path[j - 1].map((v, axis) => v + (path[j][axis] - v) * part);
        at.push([radius * x, radius * (y + .13) - .13]);
        if (n > 2) links.push([first + k, first + (k + 1) % n]);
      }
    }
  }
  const Z = new Vector3(0, 0, 1), face = new Vector3();
  const size = Math.min(.43, .53 / rows, 2.48 * (rows + 1) / Math.max(1, count));
  return { links, places: at.map(([x, y], i) => ({
    size: size * (i ? 1 : 1.24),
    at: new Vector3(x, y, -1.52 + (random() - .5) * size * .46),
    rest: new Quaternion().setFromUnitVectors(Z, face.set((random() - .5) * .36, (random() - .5) * .36, 1).normalize()).multiply(new Quaternion().setFromAxisAngle(Z, Math.PI + (random() - .5) * .38)),
  })) };
}

/** 빛점 여럿을 한 번에 그린다. kind 1 은 십자로 번지는 빛무리, 0 은 작은 반짝임. */
export function sparks(total) {
  const spots = new BufferAttribute(new Float32Array(total * 3), 3), marks = new BufferAttribute(new Float32Array(total * 3), 3), tones = new BufferAttribute(new Float32Array(total * 3), 3), shape = new BufferGeometry(), scale = { value: 1 };
  shape.setAttribute('position', spots); shape.setAttribute('mark', marks); shape.setAttribute('tone', tones);
  const lights = new Points(shape, new ShaderMaterial({ uniforms: { uScale: scale }, transparent: true, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true, vertexShader: 'attribute vec3 mark, tone; uniform float uScale; varying vec3 vMark, vTone; void main(){ vMark = mark; vTone = tone; vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1., mark.x * uScale / -v.z); }',
    fragmentShader: `varying vec3 vMark, vTone; void main(){ vec2 p = (gl_PointCoord - .5) * 2.; float d = length(p), a;
      if (vMark.z > .5) { // 빛무리와 십자로 번지는 빛
        float ray = exp(-abs(p.x) * 34.) * exp(-abs(p.y) * 4.2) + exp(-abs(p.y) * 34.) * exp(-abs(p.x) * 4.2); a = (.55 * exp(-d * 5.) + .8 * exp(-d * d * 60.) + .55 * ray) * smoothstep(1., .55, d); }
      else a = exp(-d * d * 4.);
      gl_FragColor = vec4(vTone * a * vMark.y, 0.); }` }));
  lights.frustumCulled = false; lights.renderOrder = 4;
  const put = (i, p, size, glow, kind, tone) => { spots.setXYZ(i, p.x, p.y, p.z); marks.setXYZ(i, size, glow, kind); tones.setXYZ(i, tone[0], tone[1], tone[2]); };
  return { mesh: lights, put, scale, done() { spots.needsUpdate = marks.needsUpdate = tones.needsUpdate = true; } };
}

const TAIL = 16, DOTS = 15;
/** 언덕과, 별마다의 빛무리·꼬리·별자리 점선. */
export function makeNight({ time, count, links }) {
  const land = new Group(); land.add(...[
    { tone: [.115, .165, .275], mist: [.215, .270, .385], z: -4.6, high: .62, seed: 1.3, rough: .60 },
    { tone: [.078, .118, .205], mist: [.170, .225, .335], z: -4.1, high: .02, seed: 6.2, rough: .54 },
    { tone: [.042, .068, .120], mist: [.115, .160, .250], z: -3.5, high: -.52, seed: 4.1, rough: .47, fir: .34, town: true },
    { tone: [.017, .029, .052], mist: [.050, .078, .125], z: -2.6, high: -1.12, seed: 7.7, rough: .46, fir: .92 },
  ].map(one => hill(one, time)));
  const lights = sparks(count * (1 + TAIL) + links.length * DOTS), put = lights.put, mid = new Vector3(), white = [1, .94, .78];
  return { land, lights, TAIL,
    halo(i, p, size, glow, tone) { put(i, p, size, glow, 1, tone); },
    tail(i, j, p, glow, tone) { put(count + i * TAIL + j, p, .05 * (1 - j / TAIL) + .012, glow * (1 - j / TAIL), 0, tone); },
    join(at, glow, ages) {
      links.forEach(([a, b], k) => {
        const age = Math.max(ages[a], ages[b]);
        if (age >= .2) {
          for (let j = 0; j < DOTS; j++) put(count * (1 + TAIL) + k * DOTS + j, at[a], 0, 0, 0, white);
          return;
        }
        const span = Math.min(1, at[a].distanceTo(at[b]) / .8);
        for (let j = 0; j < DOTS; j++) {
          const f = j / (DOTS - 1), light = linkLight(age, f);
          put(count * (1 + TAIL) + k * DOTS + j, mid.lerpVectors(at[a], at[b], .21 + .58 * f),
            (.038 + .012 * light) * span, glow * light, 0, white);
        }
      });
    } };
}
