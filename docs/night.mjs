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
vec3 wall(vec2 p){
  float high = smoothstep(-2., 9., p.y); vec3 sky = mix(vec3(.20, .24, .46), vec3(.035, .055, .17), high); sky = mix(sky, vec3(.52, .40, .52), .55 * exp(-max(0., p.y + 1.) * .75));
  // 은하수: 비스듬한 띠 안에서 구름처럼 뭉친 빛과 어두운 골.
  vec2 q = vec2(p.x * .82 + p.y * .57, p.y * .82 - p.x * .57); float band = exp(-pow((q.y - 1.6 + .5 * fbm(q * .35)) / 1.25, 2.)), cloud = fbm(q * vec2(.7, 1.5)), rift = smoothstep(.42, .7, fbm(q * vec2(.9, 2.2) + 9.));
  sky += band * (vec3(.20, .22, .40) * cloud + vec3(.26, .17, .28) * pow(cloud, 3.)) * (1. - .65 * rift);
  for (int k = 0; k < 3; k++) { // 잔별 세 겹. 작을수록 많고, 저마다 다른 때에 반짝인다.
    float f = float(k), many = 2.2 + f * 2.3; vec2 g = p * many + f * 17.3, cell = floor(g); float pick = hash(cell + f * 3.1);
    if (pick > .74 - band * .24) { vec2 at = vec2(hash(cell + 1.7), hash(cell + 8.3)) * .7 + .15; float d = length(fract(g) - at) / many, wink = .62 + .38 * sin(uTime * (.7 + pick * 2.) + pick * 60.), big = (.010 + .015 * pow(hash(cell + 4.4), 5.)) * (1. - f * .16); sky += mix(vec3(.74, .84, 1.), vec3(1., .90, .74), hash(cell + 2.2)) * wink * (exp(-d * d / (big * big)) + .10 * exp(-d / (big * 3.4))); }
  }
  // 초승달. 달무리가 은은하다.
  vec2 m = (p - uMoon.xy) / uMoon.z; float disc = smoothstep(.43, .415, length(m)), bite = smoothstep(.40, .43, length(m - vec2(.19, .10))); sky += vec3(.66, .56, .36) * disc * bite * (.78 + .4 * fbm(m * 6.)) + vec3(.30, .28, .28) * exp(-length(m) * 1.5) * .55;
  // 별똥별.
  float run = clamp(uShoot / .9, 0., 1.); vec2 w = p - (vec2(-1.2, 5.) + vec2(5.2, -2.3) * run), way = normalize(vec2(5.2, -2.3)); float along = dot(w, -way), off = abs(w.x * way.y - w.y * way.x); sky += vec3(1., .95, .85) * step(0., along) * exp(-along * 1.7) * exp(-off * off * 2600.) * sin(run * 3.1416) * 1.3;
  sky = pow(sky, vec3(1.75));
  vec3 dawn = mix(vec3(.95, .60, .42), vec3(.34, .36, .62), smoothstep(4.4, 10.6, p.y + .5 * fbm(p * .5))), page = vec3(.925, .87, .78) + .02 * fbm(p * 1.3);
  vec3 rose = mix(vec3(.40, .20, .36), vec3(.08, .10, .30), smoothstep(4.4, 10.6, p.y)); sky = mix(sky, rose + sky * .35, smoothstep(0., .3, uPale));
  return mix(mix(sky, dawn, smoothstep(.18, .62, uPale)), page, smoothstep(.45, 1., uPale));
}`;

/** 종이를 오려 겹친 언덕 한 겹. 가장자리에 달빛이 얇게 비치고 뒤 종이에 그늘이 진다. */
const HILL = `${NOISE}
varying vec2 vAt; uniform vec3 uTone; uniform float uSeed, uHigh, uTown, uTime;
float ground(float x){ return uHigh + .34 * sin(x * .42 + uSeed) + .17 * sin(x * .93 + uSeed * 2.7) + .05 * sin(x * 2.3 + uSeed * 5.); }
float fir(vec2 p, float x, float tall){ float y = p.y - ground(x) + .03, v = y / tall; if (v < 0. || v > 1.) return 0.; float step3 = fract(v * 3.2), wide = (1. - v) * .30 * tall * (1.18 - .5 * step3); return smoothstep(.012, -.012, abs(p.x - x) - wide); }
void main(){
  float top = ground(vAt.x), shape = smoothstep(.012, -.012, vAt.y - top), lit = 0.;
  for (int i = -1; i <= 1; i++) { float c = floor(vAt.x / .62) + float(i), r = hash(vec2(c, uSeed)); if (r > .36) shape = max(shape, fir(vAt, (c + .3 + .4 * hash(vec2(c, uSeed + 2.))) * .62, .34 + .42 * r)); }
  if (uTown > .5) for (int i = -1; i <= 1; i++) { // 불 켜진 작은 집.
    float c = floor(vAt.x / 1.9) + float(i), r = hash(vec2(c, uSeed + 5.)); if (r < .3) continue; float x = (c + .5 + (r - .6) * .5) * 1.9, y = vAt.y - ground(x) + .05, dx = abs(vAt.x - x), w = .15 + .05 * r, h = .2 + .06 * r;
    shape = max(shape, max(step(dx, w) * step(y, h) * step(0., y), step(0., y - h) * step(dx, (w + .05) * (1. - (y - h) / .16)) * step(y, h + .16)));
    vec2 win = abs(vec2(dx - .055, y - h * .55)) - .03; lit += smoothstep(.006, -.006, max(win.x, win.y)) + .30 * exp(-length(vec2(dx, y - h * .5)) * 8.) * step(vAt.y, top + 1.); }
  float shade = smoothstep(.34, 0., vAt.y - top) * (1. - shape) * .16;
  vec3 tone = uTone * (.92 + .16 * fbm(vAt * vec2(9., 26.))) * (1. - .35 * smoothstep(0., 1.6, top - vAt.y)); tone += vec3(.20, .22, .32) * smoothstep(.05, 0., abs(vAt.y - top)) * shape * .5; tone = mix(tone, vec3(1., .78, .40), min(1., lit) * shape);
  float a = max(shape, shade); gl_FragColor = vec4(mix(vec3(.02, .03, .09), tone, shape), a);
}`;
function hill(tone, z, high, seed, town, time) {
  const mesh = new Mesh(new PlaneGeometry(46, 9), new ShaderMaterial({ uniforms: { uTone: { value: new Vector3(...tone) }, uSeed: { value: seed }, uHigh: { value: high }, uTown: { value: town ? 1 : 0 }, uTime: time }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vAt = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: HILL }));
  mesh.position.set(0, high - 3.4, z); return mesh;
}

/** 별이 떠 있을 자리(가운데가 0,0). 여섯 개부터는 하트 별자리가 되고, 많으면 안쪽에 작은 하트가 하나 더 생긴다. 0번이 가장 밝은 별이다. */
export function constellation(count, random) {
  const heart = (t, k) => [1.3 * k * Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 * 1.3 * k + .2], few = [[0, .75], [.62, .25], [-.1, -.2], [.55, -.75], [-.55, -.95]], outer = Math.min(count, 20), at = [], links = [];
  const ring = (n, k, from) => { // 곡선을 따라 고른 간격으로 놓는다.
    const line = Array.from({ length: 241 }, (_, i) => heart(i / 240 * Math.PI * 2, k)), far = [0]; for (let i = 1; i <= 240; i += 1) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    for (let i = 0; i < n; i += 1) { const want = far[240] * i / n; at.push(line[far.findIndex(d => d >= want)]); links.push([from + i, from + (i + 1) % n]); }
  };
  if (count < 6) { for (let i = 0; i < count; i += 1) { at.push(few[i]); if (i) links.push([i - 1, i]); } } else { ring(outer, 1, 0); if (count > outer) ring(count - outer, .52, outer); }
  const Z = new Vector3(0, 0, 1), face = new Vector3();
  return { links: count > outer + 1 || count === outer ? links : links.filter(([a, b]) => a !== b), places: at.map(([x, y], i) => ({ at: new Vector3(x + (random() - .5) * (i ? .07 : 0), y + (random() - .5) * .07, -1.6 + (random() - .5) * .5), rest: new Quaternion().setFromUnitVectors(Z, face.set((random() - .5) * .5, (random() - .5) * .5, 1).normalize()).multiply(new Quaternion().setFromAxisAngle(Z, Math.PI + (random() - .5) * .5)) })) };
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

const TAIL = 16, DOTS = 9;
/** 언덕과, 별마다의 빛무리·꼬리·별자리 점선. */
export function makeNight({ time, count, links }) {
  const land = new Group(); land.add(hill([.15, .18, .36], -4.4, -.2, 1.3, false, time), hill([.10, .125, .27], -3.6, -.62, 4.1, true, time), hill([.055, .07, .17], -2.6, -1.08, 7.7, false, time));
  const lights = sparks(count * (1 + TAIL) + links.length * DOTS), put = lights.put, mid = new Vector3(), white = [1, .94, .78];
  return { land, lights, TAIL,
    halo(i, p, size, glow, tone) { put(i, p, size, glow, 1, tone); },
    tail(i, j, p, glow, tone) { put(count + i * TAIL + j, p, .05 * (1 - j / TAIL) + .012, glow * (1 - j / TAIL), 0, tone); },
    /** 별자리 점선. at 은 별들의 지금 자리다. */
    join(at, glow) { links.forEach(([a, b], k) => { for (let j = 0; j < DOTS; j += 1) put(count * (1 + TAIL) + k * DOTS + j, mid.lerpVectors(at[a], at[b], .17 + .66 * j / (DOTS - 1)), .045, glow, 0, white); }); } };
}
