// 크리스마스 트리. 전나무 가지·전구·화분·선물 상자와 눈 내리는 창을 모두 코드로 만든다(사진과 모델 파일이 없다).
// 걸린 장식은 글마다 하나씩이고 crane.mjs 의 종이별·종이꽃·주름 종이공이다. 처음에는 반짝이는 진짜 장식처럼 보인다.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector2, Vector3 } from './vendor/three.mjs';
import { NOISE, sparks } from './night.mjs';

const TAU = Math.PI * 2, Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
/** 바닥 0, 꼭대기 1 에서 나무의 높이와 폭. */
const tall = h => .62 + h * 2.42, wide = h => 1.16 * (1 - h) ** .92 + .07;

/** 저녁의 방: 전구 빛이 번지는 벽과 눈 내리는 창. uPale 이 커지면 아침이 되어 글을 읽는 밝은 벽이 된다. */
export const EVE = `${NOISE}
uniform float uTime, uJar, uPale, uGone;
float inside(vec2 p, vec2 c, vec2 r, float s){ vec2 d = abs(p - c) - r; return smoothstep(s, -s, max(d.x, d.y)); }
vec3 wall(vec2 p){
  vec2 g = (p - vec2(0., 1.9)) * vec2(.27, .30); float glow = exp(-dot(g, g)), beat = .96 + .04 * sin(uTime * .9);
  vec3 tone = mix(vec3(.050, .026, .026), vec3(.33, .165, .085), glow * beat); tone *= .92 + .16 * fbm(p * 1.4); tone *= 1. - .10 * smoothstep(.47, .5, abs(fract(p.x * .9) - .5));
  vec2 c = vec2(0., 3.35), r = vec2(2.65, 2.85); vec2 q = p - c;
  vec3 frame = mix(vec3(.10, .055, .035), vec3(.46, .27, .15), glow); tone *= 1. - .35 * inside(p, c - vec2(-.12, .16), r + .22, .22); tone = mix(tone, frame, inside(p, c, r + .17, .03));
  vec3 out3 = mix(vec3(.085, .125, .27), vec3(.018, .032, .10), smoothstep(.6, 5.8, p.y));
  float far = 1.75 + .28 * sin(p.x * .9 + 1.) + .12 * sin(p.x * 2.1), near = 1.15 + .22 * sin(p.x * 1.3 + 4.); out3 = mix(out3, vec3(.13, .18, .34), smoothstep(.05, -.05, p.y - far)); out3 = mix(out3, vec3(.23, .30, .48), smoothstep(.05, -.05, p.y - near));
  for (int k = 0; k < 4; k++) { float f = float(k), many = 1.5 + f * .9; vec2 s = vec2(p.x + .22 * sin(uTime * .35 + f * 2. + p.y * .7), p.y + uTime * (.30 - f * .035)) * many + f * 9.7, cell = floor(s); float pick = hash(cell); vec2 at = vec2(hash(cell + 3.1), hash(cell + 7.7)) * .6 + .2; out3 += vec3(.62, .68, .82) * step(.35, pick) * smoothstep(.075 - f * .008, .0, length(fract(s) - at)) * (.75 - f * .12); }
  out3 = pow(out3, vec3(1.4)) * 1.15; out3 += vec3(.30, .15, .06) * .22 * glow; // 유리에 비친 전구 빛
  float glass = inside(p, c, r, .02), bar = max(smoothstep(.055, .035, abs(q.x)), max(smoothstep(.05, .03, abs(q.y - .95)), smoothstep(.05, .03, abs(q.y + .95)))); vec2 pane = vec2(abs(q.x) - 1.33, mod(q.y + .95, 1.9) - .95);
  out3 = mix(out3, vec3(.40, .46, .62), .75 * smoothstep(.13, .0, (mod(q.y + 2.85, 1.9)) - .10 - .06 * sin(q.x * 2.4 + floor((q.y + 2.85) / 1.9) * 2.)));
  tone = mix(tone, mix(out3, frame * .85, bar), glass);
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

/** 장식이 걸릴 자리. 0번은 꼭대기의 별이고, 나머지는 앞에서 보이는 쪽에 나선으로 고르게 건다. */
export function hang(count, random) {
  const kinds = ['ball', 'flower', 'ball', 'star'], size = Math.min(.46, Math.max(.31, 1.55 / Math.sqrt(Math.max(count, 4)))), face = new Vector3(), places = [];
  for (let i = 0; i < count; i += 1) {
    if (!i) { places.push({ kind: 'star', size: .66, at: new Vector3(0, tall(1) + .27, .04), rest: new Quaternion().setFromAxisAngle(Z, Math.PI) }); continue; }
    const t = (i - .5) / (count - 1), h = .09 + .76 * (1 - Math.sqrt(1 - t)), kind = kinds[(i - 1) % 4], sweep = ((i * .618034) % 1 * 2 - 1) * 1.12 + (random() - .5) * .1, r = wide(h) + .05;
    const at = new Vector3(Math.sin(sweep) * r, tall(h) - .04 + (random() - .5) * .05, Math.cos(sweep) * r + .06); face.set(Math.sin(sweep) * .75, .06, Math.cos(sweep) + .25).normalize();
    places.push({ kind, size: size * (kind === 'flower' ? .80 : 1), at, rest: new Quaternion().setFromUnitVectors(Z, face).multiply(new Quaternion().setFromAxisAngle(Z, (kind === 'star' ? Math.PI : 0) + (random() - .5) * .3)) });
  }
  return { places };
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
    const box = add(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color: paper, roughness: .72 }), x, h / 2, z), tape = new MeshStandardMaterial({ color: ribbon, roughness: .45 }); box.rotation.y = spin;
    for (const [bw, bd] of [[w * .15, d + .012], [w + .012, d * .15]]) { const strap = new Mesh(new BoxGeometry(bw, h + .012, bd), tape); strap.receiveShadow = true; box.add(strap); }
    for (const s of [1, -1]) { const loop = new Mesh(new TorusGeometry(.066, .02, 8, 20), tape); loop.position.set(s * .062, h / 2 + .045, 0); loop.scale.set(1.2, .7, 1); loop.rotation.z = s * .45; loop.castShadow = true; box.add(loop); }
  }
  // 장식을 건 금빛 고리. 장식이 떠난 뒤에도 가지에 남는다.
  const hooks = new InstancedMesh(new TorusGeometry(.030, .0065, 6, 18), new MeshStandardMaterial({ color: '#e2b650', metalness: .8, roughness: .3 }), Math.max(1, count)); hooks.count = Math.max(0, count - 1); hooks.frustumCulled = false;
  places.slice(1).forEach((place, i) => hooks.setMatrixAt(i, matrix.compose(at.copy(place.at).add(way.set(0, place.size * (place.kind === 'ball' ? .43 : .47), 0)), turn.identity(), scale.setScalar(1)))); group.add(hooks);
  const bulbs = Array.from({ length: BULBS }, (_, i) => { const h = .02 + .95 * (i / BULBS) ** .85, a = i * .52, r = wide(h) + .015; return { at: new Vector3(Math.cos(a) * r, tall(h) + .05 * Math.sin(i * 2.1), Math.sin(a) * r), beat: random() * TAU, warm: i % 6 === 3 ? [1, .52, .38] : [1, .76, .40] }; });
  // 전구를 잇는 가는 전선은 잎에 묻혀 보이지 않는다. 빛만 그린다.
  const lights = sparks(BULBS + count * (1 + TAIL)); let swing = 0;
  return { group, lights, TAIL,
    glow(time, power, sway) { swing = sway; bulbs.forEach((bulb, i) => { at.copy(bulb.at).applyAxisAngle(Z, swing); const wink = .72 + .28 * Math.sin(time * 1.6 + bulb.beat + Math.floor(i / 7)); lights.put(i, at, .34, power * wink * (bulb.at.z > -.25 ? .85 : .25), 1, bulb.warm); }); },
    halo(i, p, size, glow, tone) { lights.put(BULBS + i, p, size, glow, 1, tone); },
    tail(i, j, p, glow, tone) { lights.put(BULBS + count + i * TAIL + j, p, .05 * (1 - j / TAIL) + .012, glow * (1 - j / TAIL), 0, tone); } };
}
