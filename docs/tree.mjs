// 크리스마스 트리. 전나무 가지·전구·화분·선물 상자와 눈 내리는 창을 모두 코드로 만든다(사진과 모델 파일이 없다).
// 걸린 장식은 글마다 하나씩이고 crane.mjs 의 종이별·종이꽃·주름 종이공이다. 처음에는 반짝이는 진짜 장식처럼 보인다.
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SRGBColorSpace, TorusGeometry, Vector2, Vector3 } from './vendor/three.mjs';
import { NOISE, sparks } from './night.mjs';

const TAU = Math.PI * 2, Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
/** 바닥 0, 꼭대기 1 에서 나무의 높이와 폭. */
const tall = h => .62 + h * 2.42, wide = h => 1.16 * (1 - h) ** .92 + .07;

/** 저녁의 방: 전구 빛이 번지는 벽과 눈 내리는 창. uPale 이 커지면 아침이 되어 글을 읽는 밝은 벽이 된다. */
export const EVE = `${NOISE}
uniform float uTime, uJar, uPale, uGone;
float inside(vec2 p, vec2 c, vec2 r, float s){ vec2 d = abs(p - c) - r; return smoothstep(s, -s, max(d.x, d.y)); }
vec3 wall(vec2 p){
  vec2 g = (p - vec2(0., 1.9)) * vec2(.25, .27); float glow = exp(-dot(g, g)), beat = .97 + .03 * sin(uTime * .9);
  // 나무 판벽: 판마다 결과 색이 다르고, 이음매에 골이 진다.
  float row = p.x * .72 + .31, plank = floor(row), edge = abs(fract(row) - .5), grain = fbm(vec2(p.x * 7. + plank * 5., p.y * .5 + plank)), line = noise(vec2(p.x * 60., p.y * 1.6 + plank * 7.));
  vec3 tone = mix(vec3(.040, .022, .018), vec3(.30, .155, .080), glow * beat); tone *= .72 + .36 * grain + .12 * line; tone *= .88 + .24 * hash(vec2(plank, 2.)); tone *= 1. - .75 * smoothstep(.486, .496, edge); tone *= 1. + .22 * smoothstep(.460, .474, edge) * smoothstep(.486, .478, edge);
  vec2 c = vec2(0., 3.35), r = vec2(2.65, 2.85); vec2 q = p - c;
  tone *= 1. - .55 * inside(p, c - vec2(-.10, .20), r + .24, .34);
  // 눈 내리는 밤: 초점이 먼 숲과 마을. 불빛은 둥글게 번진다.
  vec3 out3 = mix(vec3(.10, .145, .235), vec3(.022, .036, .085), smoothstep(.9, 5.6, p.y + .35 * fbm(p * .7)));
  float far = 2.05 + .26 * sin(p.x * .9 + 1.) + .30 * noise(vec2(p.x * 2.6, 1.)), wood = 1.50 + .55 * pow(noise(vec2(p.x * 5.2, 4.)), 1.6) + .22 * noise(vec2(p.x * 13., 8.)), near = 1.18 + .20 * sin(p.x * 1.1 + 4.);
  out3 = mix(out3, vec3(.085, .125, .205), smoothstep(.22, -.12, p.y - far)); out3 = mix(out3, vec3(.030, .050, .085), smoothstep(.13, -.07, p.y - wood)); out3 = mix(out3, mix(vec3(.15, .20, .30), vec3(.26, .33, .44), fbm(p * vec2(1.4, 5.))), smoothstep(.10, -.10, p.y - near));
  for (int i = 0; i < 9; i++) { float f = float(i), k = hash(vec2(f, 9.)); vec2 at = vec2(-2.4 + 4.8 * hash(vec2(f, 1.)), 1.32 + .46 * hash(vec2(f, 5.))); float d = length(p - at), size = .055 + .065 * k; out3 += mix(vec3(1., .56, .20), vec3(1., .74, .44), k) * (.26 + .30 * k) * (.90 + .10 * sin(uTime * (.5 + k) + f * 4.)) * (smoothstep(size, size * .72, d) * (.62 + .38 * smoothstep(size * .4, size, d)) + .20 * exp(-d * 6.)); }
  for (int k = 0; k < 5; k++) { // 눈송이. 가까운 것은 크고 흐리며 빠르고, 먼 것은 작고 또렷하다.
    float f = float(k), many = 1.15 + f * .95, blur = 1.2 - f * .22; vec2 s = vec2(p.x + .20 * sin(uTime * .32 + f * 2. + p.y * .8) + uTime * .035 * (5. - f), p.y + uTime * (.40 - f * .055)) * many + f * 9.7, cell = floor(s); float pick = hash(cell); vec2 at = vec2(hash(cell + 3.1), hash(cell + 7.7)) * .7 + .15; float size = (.040 + .045 * pick) * (1. - f * .07); out3 += vec3(.66, .72, .84) * step(.42, pick) * smoothstep(size * (1. + blur), size * .35 * (1.6 - blur), length(fract(s) - at)) * (.26 + f * .085); }
  out3 += vec3(.30, .15, .06) * .10 * glow; // 유리에 비친 전구 빛
  // 창틀: 해묵은 나무. 윗면과 왼쪽 모서리는 밝고 아랫면은 어둡다. 창턱과 살에는 눈이 소복하다.
  vec3 frame = mix(vec3(.085, .048, .030), vec3(.40, .235, .130), glow) * (.70 + .5 * fbm(p * vec2(2., 9.))); vec2 pane = vec2(abs(abs(q.x) - 1.33), abs(mod(q.y + .95, 1.9) - .95));
  float glass = inside(p, c, r, .012), bar = max(smoothstep(.062, .054, abs(q.x)), max(smoothstep(.056, .048, abs(q.y - .95)), smoothstep(.056, .048, abs(q.y + .95)))), lip = max(smoothstep(.10, .06, abs(q.x)), max(smoothstep(.10, .055, abs(q.y - .95 + .03)), smoothstep(.10, .055, abs(q.y + .95 + .03))));
  float heap = .055 + .05 * sin(q.x * 1.9 + floor((q.y + 2.85) / 1.9) * 2.) + .05 * noise(vec2(q.x * 5., floor((q.y + 2.85) / 1.9))) + .10 * smoothstep(.85, 1.3, abs(abs(q.x) - 1.33) + .0) , lie = mod(q.y + 2.85, 1.9) - .05; float snow = smoothstep(.030, -.015, lie - heap);
  out3 = mix(out3, mix(vec3(.24, .31, .45), vec3(.52, .57, .68), smoothstep(-.02, heap, lie) * (.7 + .3 * noise(p * 22.))), snow * .92); out3 *= 1. - .5 * lip * (1. - bar);
  float cut = .5 + .5 * smoothstep(.05, -.05, abs(q.x) < .07 ? q.x : q.y + (q.y > 0. ? -.95 : .95)); vec3 wood3 = frame * mix(.62, 1.15, cut);
  float rim = max(abs(q.x) - r.x, abs(q.y) - r.y); vec3 trim = frame * (1.12 - .55 * smoothstep(.02, .0, abs(rim - .10)) - .35 * smoothstep(.03, .0, rim)); tone = mix(tone, trim, inside(p, c, r + .19, .012)); tone = mix(tone, mix(out3, wood3, bar), glass);
  tone = mix(tone, tone * .4 + vec3(.46, .24, .20), smoothstep(0., .3, uPale));
  vec3 morning = mix(vec3(.93, .72, .55), vec3(.80, .78, .82), smoothstep(4., 10., p.y)), page = vec3(.925, .87, .78) + .02 * fbm(p * 1.3);
  return mix(mix(tone, morning, smoothstep(.18, .62, uPale)), page, smoothstep(.45, 1., uPale));
}`;

/** 전나무 잔가지 하나. +y 로 자라고, 바늘잎은 끝으로 갈수록 짧고 밝다. */
function twigShape() {
  const at = [], tint = [], dark = [.045, .13, .085], light = [.20, .40, .23], add = (p, c) => { at.push(...p); tint.push(...c); };
  for (let i = 0; i < 24; i += 1) for (let side = 0; side < 4; side += 1) {
    const t = i / 24, a = side * TAU / 4 + (i % 2) * .7, long = (.25 - .13 * t) * (.85 + .3 * ((i * 7 + side * 3) % 5) / 5), x = Math.cos(a), z = Math.sin(a) * .7, w = .013;
    add([-z * w, t - w, x * w], dark); add([z * w, t + w, -x * w], dark); add([x * long, t + long * .95, z * long], light);
  }
  const shape = new BufferGeometry(); shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); shape.setAttribute('color', new BufferAttribute(new Float32Array(tint), 3)); shape.computeVertexNormals(); return shape;
}

// 모든 장식이 가지를 떠난 뒤에만 나무를 화면에서 내린다. 되감기에도 같은 시계를 쓴다.
export function treeTiming(count) {
  const gap = Math.min(.29, 1.85 / Math.max(1, count - 1));
  const leave = order => .86 + order * gap;
  const rise = leave(Math.max(0, count - 1)) + .58;
  const clear = rise + .52, unfold = order => rise + .83 + order * gap * .72;
  const progress = (seconds, order) => {
    const age = seconds - leave(order), open = seconds - unfold(order);
    if (age < .86) return .32 * age / .86;
    if (open < 0) return .32 + .12 * (age - .86) / (unfold(order) - leave(order) - .86);
    return .44 + .56 * open / 2.05;
  };
  return { leave, rise, clear, progress, end: unfold(Math.max(0, count - 1)) + 2.75 };
}

/** 꼭대기 별도 한 장이다. 윗단부터 아래로 한 줄씩 넓혀 잎 앞에 단다. */
export function hang(count, random) {
  const places = [], face = new Vector3(), kinds = ['ball', 'flower', 'star', 'ball', 'star', 'flower'];
  if (!count) return { places };
  places.push({ kind: 'star', size: .64, at: new Vector3(0, tall(1) + .27, .04), rest: new Quaternion().setFromAxisAngle(Z, Math.PI) });
  const n = count - 1, rows = Math.max(1, Math.round((Math.sqrt(8 * n + 1) - 1) / 2));
  const size = Math.min(.51, 1.20 / Math.sqrt(Math.max(n, 1)));
  for (let row = 0; row < rows; row++) {
    const end = Math.round(n * (row + 1) * (row + 2) / (rows * (rows + 1)));
    const many = end - places.length + 1, h = rows === 1 ? .44 : .76 - .63 * row / (rows - 1);
    for (let k = 0; k < many; k++) {
      const col = many === 1 ? 0 : k * 2 / (many - 1) - 1, kind = kinds[(places.length - 1) % kinds.length];
      const r = wide(h) + .10, x = r * col * (many === 2 ? .59 : .79), z = Math.sqrt(r * r - x * x);
      const at = new Vector3(x, tall(h) + .09 * col * col + (random() - .5) * .04, z + .10);
      face.set(.42 * x, .09, 1).normalize();
      places.push({ kind, size: size * (kind === 'flower' ? .81 : 1), at, rest: new Quaternion().setFromUnitVectors(Z, face).multiply(new Quaternion().setFromAxisAngle(Z, (kind === 'star' ? Math.PI : 0) + (random() - .5) * .26)) });
    }
  }
  return { places };
}

/** 선물 포장지: 종이 결 위에 가는 눈꽃 무늬를 찍고, 모서리에 접힌 그늘을 둔다. */
function wrapPaper(tone, random) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = tone; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i += 1) { g.fillStyle = random() < .5 ? `rgba(255,255,255,${random() * .07})` : `rgba(0,0,0,${random() * .07})`; g.fillRect(random() * 256, random() * 256, 1 + random() * 9, .8); }
  g.strokeStyle = 'rgba(255,244,222,.42)'; g.lineWidth = 1.5; for (let y = 0; y < 5; y += 1) for (let x = 0; x < 5; x += 1) { const cx = x * 56 + (y % 2 ? 44 : 16), cy = y * 56 + 16; for (let k = 0; k < 3; k += 1) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(cx - Math.cos(a) * 9, cy - Math.sin(a) * 9); g.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); g.stroke(); } }
  for (const [x0, y0, x1, y1] of [[0, 0, 14, 0], [256, 0, 242, 0], [0, 0, 0, 14], [0, 256, 0, 242]]) { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, 'rgba(40,14,8,.34)'); s.addColorStop(1, 'rgba(40,14,8,0)'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); }
  const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.anisotropy = 4; return map;
}
const TAIL = 14, BULBS = 84;
export function makeTree({ random, places }) {
  const group = new Group(), count = places.length, matrix = new Matrix4(), at = new Vector3(), way = new Vector3(), turn = new Quaternion(), roll = new Quaternion(), scale = new Vector3(), spots = [];
  const add = (geometry, material, x = 0, y = 0, z = 0) => { const m = new Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  for (let k = 0; k < 19; k += 1) { // 층마다 가지를 빙 두른다. 위로 갈수록 가지가 짧고 하늘을 본다.
    const h = k / 18, many = Math.round(9 + 21 * (1 - h)), pitch = -.30 + 1.15 * h ** 1.6;
    for (let i = 0; i < many * 2; i += 1) { const inner = i >= many, a = (i + random() * .5) / many * TAU + k * 1.3, r = wide(h) * (inner ? .72 : 1), long = (r * .5 + .26) * (.85 + random() * .3), p = pitch + (random() - .5) * .35 + (inner ? .3 : 0), c = Math.cos(p); way.set(Math.cos(a) * c, Math.sin(p), Math.sin(a) * c); spots.push([Math.cos(a) * r - way.x * long, tall(h) - way.y * long + (random() - .5) * .08, Math.sin(a) * r - way.z * long, way.clone(), long]); }
  }
  for (let i = 0; i < 5; i += 1) spots.push([0, tall(1) - .22 + i * .02, 0, new Vector3((random() - .5) * .3, 1, (random() - .5) * .3).normalize(), .34]);
  const needles = new InstancedMesh(twigShape(), new MeshStandardMaterial({ vertexColors: true, roughness: .8, side: DoubleSide, envMapIntensity: .6 }), spots.length), tone = new Color();
  spots.forEach(([x, y, z, d, long], i) => { needles.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn.setFromUnitVectors(Y, d).multiply(roll.setFromAxisAngle(Y, random() * TAU)), scale.set(long * 1.12, long, long * 1.12))); needles.setColorAt(i, tone.setScalar(.75 + random() * .5)); });
  needles.castShadow = needles.receiveShadow = true; needles.frustumCulled = false; group.add(needles);
  add(new CylinderGeometry(.05, .10, 1, 10), new MeshStandardMaterial({ color: '#5b3d28', roughness: .95 }), 0, .72, 0);
  // 화분과 붉은 리본.
  add(new LatheGeometry([[0, 0], [.30, 0], [.34, .03], [.42, .42], [.45, .46], [.45, .52], [.40, .52], [.38, .46], [0, .46]].map(p => new Vector2(...p)), 48), new MeshStandardMaterial({ color: '#e9dcc4', roughness: .62 }));
  const satin = new MeshStandardMaterial({ color: '#b3242e', roughness: .42, side: DoubleSide }); const band = add(new CylinderGeometry(.405, .385, .10, 48, 1, true), satin, 0, .25, 0); band.castShadow = false;
  for (const s of [1, -1]) { const loop = add(new TorusGeometry(.085, .026, 8, 24), satin, s * .085, .28, .41); loop.scale.set(1.15, .72, 1); loop.rotation.z = s * .35; const tail = add(new BoxGeometry(.05, .17, .012), satin, s * .055, .17, .415); tail.rotation.z = s * .35; } add(new BoxGeometry(.06, .06, .05), satin, 0, .27, .42);
  // 선물 상자.
  for (const [x, z, w, h, d, spin, paper, ribbon] of [[-.88, .42, .62, .40, .50, .38, '#b9404a', '#f4e2b8'], [.86, .55, .50, .32, .50, -.45, '#ead9b6', '#a92a34'], [-.50, .98, .34, .24, .34, -.2, '#4e7f68', '#f4e2b8']]) {
    const box = add(new BoxGeometry(w, h, d), new MeshStandardMaterial({ map: wrapPaper(paper, random), roughness: .58, envMapIntensity: .7 }), x, h / 2, z), tape = new MeshStandardMaterial({ color: ribbon, roughness: .45 }); box.rotation.y = spin;
    for (const [bw, bd] of [[w * .15, d + .012], [w + .012, d * .15]]) { const strap = new Mesh(new BoxGeometry(bw, h + .012, bd), tape); strap.receiveShadow = true; box.add(strap); }
    for (const s of [1, -1]) { const loop = new Mesh(new TorusGeometry(.066, .02, 8, 20), tape); loop.position.set(s * .062, h / 2 + .045, 0); loop.scale.set(1.2, .7, 1); loop.rotation.z = s * .45; loop.castShadow = true; box.add(loop); }
  }
  // 장식을 건 금빛 고리. 장식이 떠난 뒤에도 가지에 남는다.
  const hooks = new InstancedMesh(new TorusGeometry(.030, .0065, 6, 18), new MeshStandardMaterial({ color: '#e2b650', metalness: .8, roughness: .3 }), Math.max(1, count)); hooks.count = Math.max(0, count - 1); hooks.frustumCulled = false;
  places.slice(1).forEach((place, i) => hooks.setMatrixAt(i, matrix.compose(at.copy(place.at).add(way.set(0, place.size * (place.kind === 'ball' ? .43 : .47), 0)), turn.identity(), scale.setScalar(1)))); group.add(hooks);
  const threads = new InstancedMesh(new CylinderGeometry(.006, .006, 1, 5), hooks.material, Math.max(1, count - 1));
  threads.count = hooks.count; threads.frustumCulled = false;
  places.slice(1).forEach((place, i) => {
    const length = place.size * .36;
    threads.setMatrixAt(i, matrix.compose(at.copy(place.at).add(way.set(0, place.size * .64, -.035)), turn.setFromAxisAngle(new Vector3(1, 0, 0), -.46), scale.set(1, length, 1)));
  });
  group.add(threads);
  const bulbs = Array.from({ length: BULBS }, (_, i) => { const h = .02 + .95 * (i / BULBS) ** .85, a = i * .52, r = wide(h) + .015; return { at: new Vector3(Math.cos(a) * r, tall(h) + .05 * Math.sin(i * 2.1), Math.sin(a) * r), beat: random() * TAU, warm: i % 6 === 3 ? [1, .52, .38] : [1, .76, .40] }; });
  // 전구를 잇는 가는 전선은 잎에 묻혀 보이지 않는다. 빛만 그린다.
  const lights = sparks(BULBS + count * (1 + TAIL)); let swing = 0;
  return { group, lights, TAIL,
    glow(time, power, sway) { swing = sway; bulbs.forEach((bulb, i) => { at.copy(bulb.at).applyAxisAngle(Z, swing); const wink = .72 + .28 * Math.sin(time * 1.6 + bulb.beat + Math.floor(i / 7)); lights.put(i, at, .34, power * wink * (bulb.at.z > -.25 ? .85 : .25), 1, bulb.warm); }); },
    halo(i, p, size, glow, tone) { lights.put(BULBS + i, p, size, glow, 1, tone); },
    tail(i, j, p, glow, tone) { lights.put(BULBS + count + i * TAIL + j, p, .05 * (1 - j / TAIL) + .012, glow * (1 - j / TAIL), 0, tone); } };
}
