// 유리병 연출. 병·코르크·꼬리표·나무 상판·창가 빛을 모두 코드로 만든다(사진과 모델 파일이 없다).
// 닫힌 병 → 마개가 뽑힘 → 종이학이 날아오름 → 펼쳐져 화면의 글 종이 자리에 내려앉음.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, DirectionalLight, DoubleSide, Euler, Group, HemisphereLight, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, NoBlending, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, Points, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, ShaderMaterial, ShadowMaterial, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer } from './vendor/three.mjs';
import { HANDS, fontOf } from './core.mjs';
import { arrange, makeBouquet } from './bouquet.mjs';
import { makeCranes, makeMixed } from './crane.mjs';
import { makeLens } from './lens.mjs';
import { EVE, hang, makeTree, treeTiming } from './tree.mjs';
import { NOISE, SKY, constellation, makeNight, starTiming } from './night.mjs';

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const swing = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
/** 같은 병은 늘 같은 모습이 되도록 씨앗이 있는 난수를 쓴다. */
const seeded = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const HEIGHT = 7.4, NEAR = 3;
/** 선물마다 다른 사진 분위기: 빛 번짐과 그것이 시작되는 밝기, 맞닿은 곳의 그늘 색, 가장자리 어둠. */
const LIGHT = { crane: { bloom: .22, cut: .86 }, flower: { bloom: .2, cut: .86 }, star: { bloom: .8, cut: .5, tint: [.3, .32, .5], frame: .45 }, tree: { bloom: .75, cut: .55, tint: [.3, .2, .2], frame: .45 } };
/** 벽 색. 회벽의 잔 요철 위로 창으로 든 햇빛과 화분 그림자가 천천히 흔들린다. 상판 끝도 같은 색으로 흐려져 초점이 나간 것처럼 보인다. */
const WALL = `${NOISE}
uniform float uTime, uJar, uPale, uGone;
float box(vec2 p, vec2 c, vec2 r, float s){ vec2 d = abs(p - c) - r; return smoothstep(s, -s, d.x) * smoothstep(s, -s, d.y); }
vec3 wall(vec2 p){
  vec3 tone = mix(vec3(.47, .39, .305), vec3(.77, .68, .56), smoothstep(-7., 8., p.x * -.62 + p.y));
  float rough = fbm(p * 7.) - fbm(p * 7. + vec2(.10, -.08)); tone *= .95 + .09 * fbm(p * .9) + .16 * rough;
  vec2 q = vec2(p.x + p.y * .34, p.y - p.x * .1); float sway = sin(uTime * .5) * .06, sun = 0.;
  // 멀리서 온 빛일수록 가장자리가 무르다. 위로 갈수록 창에서 멀다.
  float soft = mix(.13, .34, smoothstep(0., 7., p.y));
  for(int i = 0; i < 2; i++) for(int j = 0; j < 3; j++) sun += box(q, vec2(-1.5 + float(i) * 2.5, 1.1 + float(j) * 2.3), vec2(1.10, 1.0), soft);
  float leaf = 0.;
  for(int i = 0; i < 15; i++){ float f = float(i), side = mod(f, 2.) * 2. - 1.; vec2 c = vec2(-2.7 + f * .20 + sway * (1. + f * .12), 5.9 - f * .30 + .010 * f * f); c += vec2(.30, .16) * side * vec2(1., side); vec2 d = q - c; float a = side * .75 + .55 + .25 * sin(f * 2.3) + sway; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; float w = .15 * (1. - .55 * smoothstep(-.1, .55, d.x)); leaf = max(leaf, smoothstep(1.35, .35, length(vec2(d.x / .46, d.y / w)))); }
  tone += vec3(.31, .26, .185) * sun * (1. - .78 * leaf) * (1. + .5 * rough) * mix(1., .78, smoothstep(2., 8., p.y));
  // 글을 읽는 화면에서는 같은 벽이 옅어진다.
  return mix(tone, vec3(.91, .85, .755) + (tone - .6) * .10, uPale);
}`;

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const texture = (source, colour = true) => { const t = new CanvasTexture(source); if (colour) t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 8; return t; };

/** 유리에 비칠 방: 왼쪽 앞에 큰 창, 오른쪽에 흰 벽 반사, 위에 옅은 하늘빛. */
function surroundings(renderer) {
  const room = new Scene(), panel = (w, h, x, y, z, colour, power) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(power), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); room.add(m); return m; };
  room.add(new Mesh(new BoxGeometry(30, 20, 30), new MeshBasicMaterial({ color: new Color('#b9b6ae').multiplyScalar(.42), side: DoubleSide })));
  const window = new Group();
  for (let i = 0; i < 2; i += 1) for (let j = 0; j < 3; j += 1) { const pane = new Mesh(new PlaneGeometry(2.6, 2.3), new MeshBasicMaterial({ color: new Color('#fff8ec').multiplyScalar(12), side: DoubleSide })); pane.position.set(i * 2.9 - 1.45, j * 2.6 - 2.6, 0); window.add(pane); }
  window.position.set(-8.5, 5.2, 6.5); window.lookAt(0, 1.5, 0); room.add(window);
  panel(3, 8, 10, 4, 2, '#fff', 2.2); panel(1.1, 7, 6, 4, -9, '#ffe9c8', 4); panel(9, 9, 0, 9.8, 0, '#eef4ff', 1.1); panel(22, 22, 0, -4, 0, '#8f7a66', .5);
  const maker = new PMREMGenerator(renderer), result = maker.fromScene(room, .012);
  maker.dispose(); room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return result;
}

function cork(random) {
  const seed = Math.floor(random() * 1e9);
  const speck = (g, w, h, bump) => {
    const random = seeded(seed);
    g.fillStyle = bump ? '#999' : '#cba679'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i += 1) {
      const x = random() * w, y = random() * h, r = .6 + random() ** 4 * 8, dark = random();
      g.fillStyle = bump ? (dark < .3 ? `rgba(20,20,20,${.25 + random() * .5})` : `rgba(230,230,230,${random() * .3})`) : dark < .13 ? `rgba(98,64,38,${.2 + random() * .45})` : dark < .6 ? `rgba(232,200,158,${random() * .5})` : `rgba(168,124,82,${random() * .42})`;
      for (const shift of [0, -w, w]) { g.beginPath(); g.ellipse(x + shift, y, r * (.7 + dark), r * .6, dark * 9, 0, TAU); g.fill(); }
    }
  };
  const paint = bump => canvas(512, 256, (g, w, h) => speck(g, w, h, bump));
  const map = texture(paint(false)), bump = texture(paint(true), false), skin = new MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.3, roughness: .96 });
  const profile = [[.5, -.3], [.535, -.27], [.6, .26], [.585, .3], [.55, .315]].map(p => new Vector2(...p));
  const body = new Mesh(new LatheGeometry(profile, 64), skin); body.castShadow = body.receiveShadow = true;
  // 위아래 면은 따로 덮는다. 옆면에 이어 붙이면 알갱이가 가운데로 몰려 늘어난다.
  for (const [radius, y, tilt] of [[.5, -.3, Math.PI / 2], [.55, .315, -Math.PI / 2]]) {
    const cap = new CircleGeometry(radius, 48), uv = cap.attributes.uv; for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * .34, uv.getY(i) * .68);
    const face = new Mesh(cap, skin); face.rotation.x = tilt; face.position.y = y; face.castShadow = face.receiveShadow = true; body.add(face);
  }
  return body;
}

/** 삼끈을 감은 매듭과 이름표. */
function tie(name, ribbon, hand) {
  const group = new Group();
  // 삼끈: 세 가닥을 꼰 골과, 가닥을 따라 흐르는 가는 섬유. 겉에는 잔털이 인다.
  const fibres = seeded(11), twist = texture(canvas(128, 128, (g, w, h) => {
    for (let x = 0; x < w; x += 1) { const t = (x % 43) / 43, round = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); g.fillStyle = `rgb(${88 + 92 * round},${66 + 80 * round},${40 + 60 * round})`; for (let y = 0; y < h; y += 2) g.fillRect((x + y * .336) % w, y, 1.6, 2); }
    for (let i = 0; i < 900; i += 1) { const x = fibres() * w, y = fibres() * h; g.strokeStyle = fibres() < .5 ? `rgba(240,218,176,${.1 + fibres() * .4})` : `rgba(74,50,26,${.1 + fibres() * .35})`; g.lineWidth = .5 + fibres() * .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + fibres() * 7, y + 16 + fibres() * 16); g.stroke(); }
  }));
  const rope = (length, tone = '#fff') => { const map = twist.clone(); map.repeat.set(length * 5, 1); return new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: 1, color: tone, transparent: true, envMapIntensity: .35 }); };
  const add = (geometry, material) => { const m = new Mesh(geometry, material); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  for (let i = 0; i < 4; i += 1) { const ring = add(new TorusGeometry(.655, .032, 10, 90), rope(4)); ring.position.y = 2.42 + i * .058; ring.rotation.set(Math.PI / 2 + (i % 2 ? .025 : -.02), 0, i); }
  const string = (points, radius = .027) => add(new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), 60, radius, 8), rope(1.4));
  const z = .69;
  const loops = [string([[0, 2.5, z], [-.2, 2.66, z + .1], [-.47, 2.66, z + .08], [-.52, 2.46, z + .07], [-.28, 2.42, z + .1], [0, 2.5, z + .03]]), string([[0, 2.5, z], [.2, 2.65, z + .1], [.45, 2.62, z + .09], [.47, 2.43, z + .08], [.25, 2.41, z + .1], [0, 2.5, z + .03]])];
  const tails = [string([[0, 2.5, z + .03], [.07, 2.36, z + .13], [.2, 2.24, .9], [.3, 2.17, .97]])];
  string([[0, 2.5, z + .04], [-.08, 2.32, z + .16], [-.22, 2.08, 1.], [-.31, 1.84, 1.13], [-.297, 1.70, 1.15], [-.288, 1.668, 1.115], [-.286, 1.68, 1.06], [-.27, 1.82, 1.05], [-.17, 2.08, .99], [-.02, 2.36, z + .12]], .017);
  for (const [x, lean] of [[-.03, .16], [.028, -.1]]) { const knot = add(new TorusGeometry(.062, .031, 10, 24), rope(.5)); knot.scale.set(.8, 1.15, 1); knot.position.set(x, 2.5, z + .055); knot.rotation.set(0, Math.PI / 2 + lean * 2, lean); }
  // 잔털. 끈에서 비스듬히 일어난 가는 섬유가 있어야 플라스틱처럼 보이지 않는다.
  const hairs = [], from = new Vector3(), out = new Vector3(); let index = 0;
  const hair = (x, y, z, dx, dy, dz) => { const l = .02 + fibres() * .055, w = .0016; hairs.push(x - w, y - w, z, x + w, y + w, z, x + dx * l, y + dy * l, z + dz * l); };
  for (let i = 0; i < 420; i += 1) { const a = fibres() * TAU, ring = i % 4, t = fibres() * TAU, c = Math.cos(t), s = Math.sin(t); hair(Math.cos(a) * (.655 + .03 * c), 2.42 + ring * .058 + .03 * s, Math.sin(a) * (.655 + .03 * c), Math.cos(a) * c - Math.sin(a) * .8, s, Math.sin(a) * c + Math.cos(a) * .8); }
  for (const mesh of [...loops, ...tails]) { const at = mesh.geometry.attributes.position, face = mesh.geometry.attributes.normal; for (let i = 0; i < 90; i += 1) { index = Math.floor(fibres() * at.count); from.fromBufferAttribute(at, index); out.fromBufferAttribute(face, index); hair(from.x, from.y, from.z, out.x + fibres() - .5, out.y + fibres() - .5, out.z + fibres() - .5); } }
  const fuzz = new BufferGeometry(); fuzz.setAttribute('position', new BufferAttribute(new Float32Array(hairs), 3)); fuzz.computeVertexNormals(); const down = add(fuzz, new MeshStandardMaterial({ color: '#cbb088', roughness: 1, side: DoubleSide, transparent: true, opacity: .75, envMapIntensity: .5 })); down.castShadow = false; loops.push(down);
  const face = texture(canvas(640, 360, (g, w, h) => {
    g.beginPath(); g.moveTo(70, 8); g.lineTo(w - 26, 8); g.quadraticCurveTo(w - 8, 8, w - 8, 26); g.lineTo(w - 8, h - 26); g.quadraticCurveTo(w - 8, h - 8, w - 26, h - 8); g.lineTo(70, h - 8); g.lineTo(8, h / 2 + 62); g.lineTo(8, h / 2 - 62); g.closePath(); g.clip();
    g.fillStyle = '#ead7b4'; g.fillRect(0, 0, w, h);
    const r = seeded(7); for (let i = 0; i < 1500; i += 1) { g.strokeStyle = r() < .5 ? `rgba(120,84,44,${r() * .16})` : `rgba(255,248,230,${r() * .3})`; const x = r() * w, y = r() * h, a = r() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 6); g.stroke(); }
    g.strokeStyle = 'rgba(110,74,38,.5)'; g.lineWidth = 3; g.setLineDash([12, 9]); g.strokeRect(92, 30, w - 126, h - 60); g.setLineDash([]);
    g.fillStyle = '#3a2a1c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 120; do { size -= 4; g.font = fontOf(hand, size); } while (size > 40 && g.measureText(name).width > w - 170); g.fillText(name, w / 2 + 28, h / 2 + 4);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(50, h / 2, 13, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = ribbon; g.lineWidth = 9; g.beginPath(); g.arc(50, h / 2, 19, 0, TAU); g.stroke();
  }));
  const tag = add(new PlaneGeometry(1.16, .65, 12, 1), new MeshStandardMaterial({ map: face, bumpMap: face, bumpScale: .5, roughness: .9, side: DoubleSide, alphaTest: .5, transparent: true, envMapIntensity: .6 }));
  const bend = tag.geometry.attributes.position; for (let i = 0; i < bend.count; i += 1) bend.setZ(i, -.1 * bend.getX(i) ** 2 * 1.6); tag.geometry.computeVertexNormals();
  // 구멍을 축으로 흔들린다.
  tag.geometry.translate(.489, 0, .038); tag.position.set(-.288, 1.668, 1.11); tag.rotation.set(-.05, .1, -.1);
  return { group, tag, loops, tails };
}

function glass(light) {
  const out = [[0, 0], [.7, 0], [.86, .02], [.96, .09], [1, .22], [1.005, 1.5], [.99, 1.72], [.93, 1.92], [.82, 2.1], [.71, 2.23], [.645, 2.34], [.63, 2.46], [.63, 2.66], [.66, 2.72], [.7, 2.765], [.705, 2.82], [.67, 2.86], [.62, 2.862], [.585, 2.83], [.575, 2.7], [.572, 2.4], [.64, 2.24], [.75, 2.07], [.86, 1.88], [.915, 1.7], [.93, 1.5], [.925, .28], [.88, .17], [.78, .12], [.4, .16], [0, .18]];
  const lathe = profile => new LatheGeometry(new CatmullRomCurve3(profile.map(([x, y]) => new Vector3(x, y, 0)), false, 'centripetal').getPoints(profile.length * 6).map(p => new Vector2(Math.max(0, p.x), p.y)), light ? 64 : 128);
  // 겉면에서 한 번만 휘게 한다. 안팎을 모두 휘게 하면 안쪽 학이 겹쳐 보인다. 비침과 테두리는 안팎 모두에 있다.
  const shape = lathe(out), skin = light ? shape : lathe(out.slice(0, 18));
  const material = light
    ? new MeshPhysicalMaterial({ color: '#eaf6f2', roughness: .04, transparent: true, opacity: .2, side: DoubleSide, depthWrite: false, envMapIntensity: 1.6 })
    : new MeshPhysicalMaterial({ color: '#fff', roughness: 0, transmission: 1, ior: 1.2, thickness: .2, attenuationColor: new Color('#cfe6e2'), attenuationDistance: 1.6, envMapIntensity: .3, depthWrite: false });
  const jar = new Mesh(skin, material);
  if (!light) { // 겉면에 비친 창과 가장자리의 빛. 비침만 더하므로 안쪽 학을 가리지 않는다.
    const shine = new Mesh(shape, new MeshPhysicalMaterial({ color: '#000', roughness: .03, ior: 1.5, envMapIntensity: .85, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    // 방 안의 흐린 빛은 걷어 내고 창과 밝은 벽만 비치게 한다. 그래야 유리가 뿌옇지 않고 맑다.
    shine.material.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = max(vec3(0.), outgoingLight - .16) * 1.25;\n#include <opaque_fragment>'); };
    shine.renderOrder = -1; jar.add(shine);
    // 유리는 가장자리로 갈수록 두꺼워 보이고 뒤가 어두워진다. 이 테두리가 없으면 비누 거품처럼 보인다.
    const edge = new Mesh(shape, new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN, vV; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -v.xyz; gl_Position = projectionMatrix * v; }', fragmentShader: 'varying vec3 vN, vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = .62 * smoothstep(.66, .97, f); gl_FragColor = vec4(vec3(.12, .17, .155), a); }' }));
    edge.renderOrder = -2; jar.add(edge);
  }
  return jar;
}

/** 상판: 결이 긴 오크 나무. 병을 지난 빛이 만드는 그림자와 밝은 무늬를 함께 그린다. */
function table(uniforms, WALL_ = WALL) {
  const material = new MeshStandardMaterial({ roughness: .55, color: '#fff', envMapIntensity: .22 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${WALL_}\nfloat vGrain;`)
      .replace('#include <color_fragment>', `
        vec2 w = vAt.xz; float row = (w.y + .95) / 2.3, plank = floor(row), seam = abs(fract(row) - .5) * 2.3;

        // 통나무를 켠 자리: 나이테까지의 거리로 산 모양 결을 만들고, 봄재에 가는 물관을 촘촘히 새긴다.
        float mine = hash(vec2(plank, 7.)), z = (fract(row) - .5) * 2.3 + (mine - .5) * .9, bow = fbm(vec2(w.x * .16 + plank * 9.1, plank)), wob = fbm(vec2(w.x * .55 + plank * 3.7, z * 1.7)) - .5;
        float r2 = length(vec2(z + wob * .20, .16 + bow * 1.05 + w.x * .035)) * 11. + wob * 1.3, year = fract(r2), late = smoothstep(.30, .90, year) * smoothstep(1., .955, year);
        float fibre = noise(vec2(w.x * 5. + plank * 9., w.y * 150.)), broad = fbm(vec2(w.x * .5 + plank * 4., w.y * 3.)), pore = smoothstep(.60, .82, noise(vec2(w.x * 7. + plank * 5., w.y * 120.))) * (1. - late * .8);
        vec3 oak = mix(vec3(.505, .345, .212), vec3(.345, .212, .118), late * .72); oak *= .80 + .36 * broad; oak *= .93 + .14 * fibre; oak *= 1. - .34 * pore; oak *= .88 + .24 * mine; float fine = broad;
        oak *= mix(.22, 1., smoothstep(1.147, 1.136, seam)); oak *= 1. + .16 * smoothstep(1.10, 1.13, seam) * smoothstep(1.142, 1.132, seam); vGrain = .5 * fibre + .5 * pore;
        // 병 바닥의 그늘, 해 반대쪽으로 길게 누운 유리 그림자(가장자리가 짙다), 가운데로 모인 햇빛.
        oak *= 1. - uJar * (.42 * smoothstep(1.45, .85, length(w)) + .42 * smoothstep(1.10, .93, length(w - vec2(.02, -.02))) * smoothstep(.55, .9, length(w)) + .16 * smoothstep(.95, .2, length(w)));
        vec2 far = vec2(1.78, -1.56); float along = clamp(dot(w, far) / dot(far, far), 0., 1.), off = length(w - far * along), soft = .06 + along * .16;
        float shade = uJar * smoothstep(1. + soft, 1. - soft, off), rim = exp(-pow((off - .88) / .13, 2.));
        oak *= 1. - shade * (.24 + .26 * rim) * (1. - .25 * along);
        float across = (w.x * far.y - w.y * far.x) / length(far), spark = exp(-pow((across - .1) / (.1 + .16 * along), 2.)) * smoothstep(.12, .4, along) * smoothstep(1., .62, along), arc = exp(-pow((off - .62 - .1 * sin(along * 7.)) / .045, 2.)) * smoothstep(.2, .5, along) * smoothstep(1., .8, along);
        oak += vec3(1., .82, .55) * (spark * .5 + arc * .3) * (.6 + .5 * fbm(w * 6.)) * uJar;
        diffuseColor.rgb = oak;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = .40 + .34 * vGrain;')
      // 바니시를 얇게 먹인 상판에 창가의 밝은 벽이 흐릿하게 비친다. 비스듬히 볼수록 진하다.
      .replace('#include <opaque_fragment>', 'vec3 look = normalize(vAt - cameraPosition), off3 = normalize(vec3(look.x, -look.y, look.z) + vec3(.05, .10, 0.) * (vGrain - .5)); if (off3.z < -.05) { float skim = .045 + .55 * pow(1. - abs(look.y), 5.); outgoingLight = mix(outgoingLight, wall((vAt + off3 * ((-5. - vAt.z) / off3.z)).xy) * .95, skim * (.85 - .4 * vGrain)); }\n#include <opaque_fragment>')
      .replace('#include <tonemapping_fragment>', '#include <tonemapping_fragment>\nvec3 ray = vAt - cameraPosition; vec2 behind = (cameraPosition + ray * ((-5. - cameraPosition.z) / ray.z)).xy; gl_FragColor.rgb = mix(gl_FragColor.rgb, wall(behind), smoothstep(-1.2, -4.4, vAt.z));');
  };
  const top = new Mesh(new PlaneGeometry(40, 32), material); top.rotation.x = -Math.PI / 2; top.position.z = 11.2; top.receiveShadow = true;
  return top;
}

/** 이렇게 기울인 학의 가장 낮은 곳이 가운데에서 얼마나 아래인지. 바닥에 닿게 놓을 때 쓴다. */
function lowest(shape, rest) {
  const at = shape.attributes.position, beat = shape.attributes.beat, p = new Vector3(); let low = 0;
  for (let i = 0; i < at.count; i += 3) if (beat.getY(i) < .1) low = Math.min(low, p.fromBufferAttribute(at, i).applyQuaternion(rest).y);
  return -low;
}

/** 병 안에 학을 쌓는다. 공처럼 서로 밀어내며 가라앉힌 자리다. */
function pack(low, size, random) {
  const count = low.length, radius = size * .4, wide = .9 - radius, balls = Array.from({ length: count }, (_, i) => ({ x: (random() - .5) * wide, y: .5 + i * radius * .55, z: (random() - .5) * wide }));
  for (let step = 0; step < 420; step += 1) {
    for (const p of balls) p.y -= .014;
    for (let i = 0; i < count; i += 1) for (let j = i + 1; j < count; j += 1) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || .001, gap = radius * 2 - d;
      if (gap > 0) { const k = gap / d / 2; a.x -= dx * k; a.y -= dy * k; a.z -= dz * k; b.x += dx * k; b.y += dy * k; b.z += dz * k; }
    }
    balls.forEach((p, i) => { p.y = Math.max(.175 + low[i], p.y); });
    for (const p of balls) { const d = Math.hypot(p.x, p.z), limit = wide - Math.max(0, p.y + radius - 1.6) * .8; if (d > limit) { p.x *= limit / d; p.z *= limit / d; } }
  }
  return balls;
}

/**
 * canvas 에 병을 그린다. notes = [{ paper: '#ffe1e8', pattern: 0|1|2 }]
 * grips 는 화면 위에 놓는 투명한 손잡이(마개와 병), set 은 정지 그림을 찍을 때 쓰는 소품이다.
 * open({ onPage, targets, onLand, onDone }) — onPage 때 글 화면을 준비하고, targets() 는 글 종이의 화면 자리를 돌려준다.
 */
/** gift 가 'star' 이면 방 대신 밤하늘이고, 별자리로 떠 있던 종이별이 내려온다. 'tree' 이면 크리스마스 트리에 걸린 장식이 내려온다. */
/** gift 가 'flower' 이면 유리병 대신 꽃다발이 서고, 학 대신 종이꽃이 난다. 빛·상판·길·글 종이로 내려앉는 방법은 같다. */
export async function createJar(view, { notes, name, ribbon = '#ff8a8a', still = false, seed = 1, gift = 'crane', hand = HANDS.pen, onSlow = () => {}, space = () => null, onSound = () => {}, grips = null, set = {} }) {
  await document.fonts.load(fontOf(hand, 80), name).catch(() => {});
  const renderer = new WebGLRenderer({ canvas: view, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const random = seeded(seed), scene = new Scene(), camera = new PerspectiveCamera(28, 1, .1, 80), count = notes.length;
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.setClearAlpha(0);
  let lens = set.lens === false ? null : makeLens(renderer, LIGHT[gift] ?? LIGHT.crane);
  /** 장면 한 장을 화면에 옮긴다. */
  const shoot = () => { if (!lens) return renderer.render(scene, camera); lens.draw(scene, camera, { time: clock, mood: 1 - uniforms.uPale.value }); };
  const around = surroundings(renderer); scene.environment = around.texture; scene.environmentIntensity = .62;

  const uniforms = { uTime: { value: 0 }, uJar: { value: set.jar === false || gift !== 'crane' ? 0 : 1 }, uPale: { value: 0 }, uGone: { value: 0 }, uShoot: { value: 9 }, uMoon: { value: new Vector3(3, 4, 1) } }, starry = gift === 'star', festive = gift === 'tree';
  const back = new Mesh(new PlaneGeometry(60, 60), new ShaderMaterial({ uniforms, blending: NoBlending, toneMapped: false, vertexShader: 'varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vAt = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec2 vAt; ${starry ? SKY : festive ? EVE : WALL} void main(){ gl_FragColor = vec4(wall(vAt), 1.); #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * (1. - uGone), 1. - uGone); }`.replace('#include', '\n#include') }));
  back.position.set(0, 4, -5); scene.add(back);

  const sun = new DirectionalLight('#fff0d6', 3.1); sun.position.set(-5.2, 7.5, 4.6); sun.target.position.set(0, 1.2, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 1, far: 20 }); const fill = new HemisphereLight('#fff7ea', '#c9a37c', .7); scene.add(sun, sun.target, fill);

  const room = new Group(), vessel = new Group(), posy = gift === 'flower', stopper = gift === 'crane' ? cork(random) : null, knots = starry || festive ? null : tie(name, ribbon, hand), layout = posy ? arrange(count, random) : starry ? constellation(count, random) : festive ? hang(count, random) : null, tree = festive && set.jar !== false ? makeTree({ random, places: layout.places }) : null, lamp = festive ? new PointLight('#ffb765', 26, 14, 1.6) : null, night = starry ? makeNight({ time: uniforms.uTime, count, links: layout.links }) : null, bouquet = posy && set.jar !== false ? makeBouquet({ random, count, size: layout.size, knots }) : null; scene.add(room);
  if (starry) { room.add(night.land); scene.add(night.lights.mesh); } else if (festive) { if (tree) { vessel.add(tree.group); scene.add(tree.lights.mesh); } lamp.position.set(-1.7, 2.6, 3.4); scene.add(lamp); } else if (posy) { if (bouquet) vessel.add(bouquet.group); } else { stopper.position.y = 2.86; vessel.add(glass(false), knots.group); } if (stopper && set.out) { stopper.position.set(...set.out); stopper.rotation.set(0, .55, Math.PI / 2 - .04); room.add(stopper); } else if (stopper) vessel.add(stopper);
  if (!starry) room.add(table(uniforms, festive ? EVE : WALL)); if (set.jar !== false) room.add(vessel);
  // 글 화면에 지는 학의 그림자만 받는 투명한 면.
  const veil = new Mesh(new PlaneGeometry(40, 40), new ShadowMaterial({ color: '#4a2f12', opacity: 0, depthWrite: false })); veil.position.set(0, HEIGHT, NEAR - .04); veil.receiveShadow = true; veil.visible = false; scene.add(veil);

  const size = starry || festive ? .66 : posy ? layout.size : Math.min(.98, Math.max(.58, 1.74 / Math.cbrt(Math.max(count, 3)))), loose = set.loose ?? [], cranes = festive ? makeMixed([...layout.places, ...loose].map(one => one.kind)) : makeCranes(count + loose.length, gift); scene.add(cranes.mesh);
  const rests = layout ? layout.places.map(place => place.rest) : notes.map(() => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), random() * TAU).multiply(new Quaternion().setFromAxisAngle(new Vector3(random() - .5, 0, random() - .5).normalize(), .12 + random() * .55))), home = layout ? layout.places.map(place => place.at) : pack(rests.map(rest => lowest(cranes.mesh.geometry, rest) * size), size, random);
  const birds = notes.map((note, i) => {
    const tone = new Color(note.paper), glow = tone.clone().lerp(new Color('#fff2cf'), .45); cranes.paint.setXYZW(i, tone.r ** 1.12, tone.g ** 1.12, tone.b ** 1.12, note.pattern ?? 0);
    return { paper: [tone.r ** 1.12, tone.g ** 1.12, tone.b ** 1.12], tone: [glow.r, glow.g, glow.b], kind: layout?.places[i].kind ?? gift, small: layout?.places[i].size ?? 1, at: new Vector3(home[i].x, home[i].y, home[i].z), rest: rests[i], wings: posy ? .8 + random() * .2 : .95 + random() * .3, late: random(), phase: random() * TAU, beat: 2.3 + random() * .8, turn: random() * TAU, landed: false };
  });

  // 햇빛 속 먼지와, 마개가 열릴 때 나오는 반짝임.
  const motes = 110, spots = new Float32Array(motes * 3), kinds = new Float32Array(motes * 2);
  for (let i = 0; i < motes; i += 1) { const spark = i > 50; spots.set([(random() - .5) * (spark ? 1 : 9), spark ? random() : random() * 5, (random() - .5) * (spark ? 1 : 5)], i * 3); kinds.set([spark ? 1 : 0, random()], i * 2); }
  const dustShape = new BufferGeometry(); dustShape.setAttribute('position', new BufferAttribute(spots, 3)); dustShape.setAttribute('kind', new BufferAttribute(kinds, 2));
  const dustUniforms = { uTime: uniforms.uTime, uPop: { value: -1 }, uScale: { value: 1 } };
  const dust = new Points(dustShape, new ShaderMaterial({ uniforms: dustUniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: `attribute vec2 kind; uniform float uTime, uPop, uScale; varying float vGlow;
    void main(){ vec3 p = position; float size = .018 + kind.y * .02;
      if (kind.x < .5) { p.x += sin(uTime * .21 + kind.y * 40.) * .4; p.y = mod(p.y - uTime * .05, 5.); vGlow = .22 + .2 * sin(uTime * .8 + kind.y * 60.); }
      else { float t = uPop - kind.y * .5, life = clamp(t / 1.6, 0., 1.); p = vec3(position.x * (.5 + life * 2.6), 2.9 + position.y * .2 + life * (1.2 + kind.y * 1.8), position.z * (.5 + life * 2.6)); vGlow = t > 0. ? sin(life * 3.1416) * .85 : 0.; size *= 1.3; }
      vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, size * uScale / -v.z); }`,
    fragmentShader: 'varying float vGlow; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 4.) * vGlow; gl_FragColor = vec4(vec3(1., .86, .58) * a, 0.); }' }));
  dust.frustumCulled = false; dust.renderOrder = 3; if (!starry && !festive) room.add(dust);

  let stageRise = 0, place = null, width = 1, height = 1, far = 9, clock = 0, last = 0, frame = 0, play = null, over = false, density = set.size ? 1 : Math.min(devicePixelRatio || 1, 2), slow = 0, drawn = 0;
  const aim = new Vector3(), pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  function fit() {
    [width, height] = set.size ?? [view.clientWidth || innerWidth, view.clientHeight || innerHeight];
    renderer.setPixelRatio(density); renderer.setSize(width, height, false); camera.aspect = width / height;
    // 세로 화면에서는 병이 폭에 맞고, 가로 화면에서는 높이에 맞는다.
    const tall = Math.tan(camera.fov * Math.PI / 360); far = Math.max(2.3 / tall, 1.55 / (tall * camera.aspect));
    // 세로 화면에서는 글자와 단추 사이의 빈자리에 병을 맞춘다.
    const free = camera.aspect > 1.15 ? null : space(); if (free?.height > 80 && free.width > 80) place = { zoom: Math.max((festive ? 2.12 : 1.86) * height / free.height, (festive ? 1.42 : 1.32) * width / free.width / camera.aspect), drop: (free.top + free.height / 2) / height - .5 };
    if (camera.aspect <= 1.15 && place) far = place.zoom / tall; dustUniforms.uScale.value = height * density / (2 * tall); for (const one of [night, tree]) if (one) one.lights.scale.value = dustUniforms.uScale.value;
  }

  const spot = new Vector3(), ahead = new Vector3(), side = new Vector3(), up = new Vector3(), matrix = new Matrix4(), basis = new Matrix4(), turn = new Quaternion(), flat = new Quaternion(), scale = new Vector3(), Z = new Vector3(0, 0, 1);
  const sequence = festive ? treeTiming(count) : starry ? starTiming(count) : null;
  // 같은 프레임의 별과 꼬리는 같은 시각, 같은 투영 크기를 사용한다.
  let skyHalf = 0, skyHigh = 0, alignStars = 0;
  // 하늘은 가장 밝은 별부터, 트리는 꼭대기 별을 마지막으로. 되감을 때도 글마다 같은 길을 쓴다.
  function resetSequence(stretch = 0) {
    birds.forEach((bird, i) => { bird.pull = stretch; fresh(bird).order = starry ? i : i ? i - 1 : count - 1; });
  }
  const soft = gift !== 'crane', exitGap = posy ? Math.min(.27, 3 / count) : Math.min(.19, 2.3 / count), TRIP = posy ? 4.3 : 3.2, POP = 1.15;
  const pull = { want: 0, now: 0 }; let jolt = 9, squeak = 0, popped = false, tied = 9;
  const Y = new Vector3(0, 1, 0), whirl = new Quaternion(), lean = new Quaternion(); let gathered = still || !posy ? 9 : 0;
  const begins = bird => sequence ? sequence.leave(bird.order) : POP + .1 + bird.order * play.gap + (bird.final ? .25 : 0), fresh = bird => Object.assign(bird, { path: null, goal: undefined, box: null, aimed: false, gone: false, landed: false, faded: false, lifted: false });
  /** 꽃다발이 다 묶였다. 살짝 흔들리며 반짝이고, 처음 보는 꽃다발처럼 다시 풀 수 있다. */
  function finish() { const { ready, onPage, onDone } = play; play = null; popped = false; squeak = 0; jolt = 0; tied = 0; if (!ready) onPage(); onSound('tap'); onDone(); }
  /** 화면의 점(px)을 학이 내려앉는 평면의 자리로 바꾼다. */
  const unit = () => 2 * (far - NEAR) * Math.tan(camera.fov * Math.PI / 360) / height;
  // 원래 별자리에서 조그만 호를 그려 앞으로 떠오른다. 별 모양을 유지한 채 각자 편지 자리를 찾는다.
  // 배경을 걷어 낸 뒤 실제 종이 자리를 알아도 별이나 빛의 꼬리가 다른 자리로 튀지 않는다.
  function fall(bird, target) {
    const side = Math.sign(bird.at.x) || (bird.order % 2 ? 1 : -1);
    return { getPointAt(t, point) {
      const lift = smooth(0, .32, t), drift = smooth(.32, .44, t);
      const arc = Math.sin(lift * Math.PI), wide = camera.aspect > 1.15;
      const x = skyHalf * (bird.at.x * .48 + side * .035 * Math.sin(drift * Math.PI) - (wide ? .24 * (1 - stageRise) : 0));
      const y = skyHigh * (bird.at.y * .39 + .09 + .035 * Math.cos(drift * Math.PI));
      starAt(bird, point);
      point.x = lerp(point.x, x, lift) + side * arc * .12;
      point.y = aim.y + lerp(point.y, y, lift) + arc * .16;
      point.z = lerp(point.z, NEAR + .18, lift);
      point.lerp(target, alignStars);
      // 좌우를 건너가는 별은 서로 다른 높이로 스쳐 지나간다.
      point.y += Math.sin(alignStars * Math.PI) * side * Math.min(.23, Math.abs(target.x - x) * .14);
    } };
  }
  const at0 = new Vector3(), GOLD = [1, .84, .5];
  /** 별자리 속 별의 자리. 넓은 화면에서는 조금 옆으로 퍼진다. */
  const seats = birds.map(() => new Vector3()), ages = new Float32Array(count), trail = new Vector3();
  const starAt = (bird, out) => out.set(bird.at.x * (camera.aspect > 1.15 ? 1.44 : 1.16), bird.at.y * 1.08 + .16, bird.at.z);
  function route(bird, order, target) {
    const half = width * unit() / 2, tall = height * unit() / 2, wide = Math.min(1.7, half * .8), way = order % 2 ? 1 : -1, points = [bird.at.clone(), new Vector3(bird.at.x * .3, 2.1, bird.at.z * .3), new Vector3(0, 2.95, 0)];
    if (bird.final) { // 마지막 한 마리는 화면을 크게 한 바퀴 돈 뒤 내려앉는다.
      points.push(new Vector3(.5, 4.2, .9));
      for (const [x, y] of [[.72, -.35], [.62, .55], [-.1, .72], [-.7, .3], [-.35, -.3]]) points.push(new Vector3(half * x, HEIGHT + tall * y, NEAR + .75));
    } else for (let k = 1; k <= 4; k += 1) { const a = order * 2.4 + way * k * 1.15, r = wide * (.34 + k * .15); points.push(new Vector3(Math.cos(a) * r + target.x * k * .14, 3.1 + k * .98 + (order % 3) * .1, Math.sin(a) * r * .8 * (1 - k / 4) + k * .93)); }
    points.push(new Vector3(target.x + (Math.sign(target.x) || way) * .3, target.y + .9, NEAR + .75), target.clone());
    return new CatmullRomCurve3(points, false, 'centripetal');
  }

  // 나뭇가지에서 뜬 장식을 카메라가 따라간다. 종이가 펼쳐지기 전까지 도착 위치를 몰라도 같은 길을 간다.
  function fromTree(bird, target) {
    return { getPointAt(t, point) {
      const lift = smooth(0, .32, t), drift = smooth(.32, .44, t), settle = smooth(.44, .89, t);
      const half = width * unit() / 2, high = height * unit() / 2;
      const sign = Math.sign(bird.at.x) || (bird.order % 2 ? 1 : -1);
      const edge = clamp(bird.at.x * .53 + sign * .085, -.56, .56);
      const level = clamp((bird.at.y - 1.90) * .43, -.57, .48);
      const x = (edge + sign * .035 * Math.sin(drift * Math.PI) - (camera.aspect > 1.15 ? .24 * (1 - stageRise) : 0)) * half;
      const y = aim.y + level * high + .09 * Math.sin(drift * Math.PI);
      point.copy(bird.at);
      point.x = lerp(point.x, x, lift);
      point.y = lerp(point.y, y, lift) + .16 * Math.sin(lift * Math.PI);
      point.z = lerp(point.z, NEAR + .18, lift);
      point.lerp(target, settle);
      point.y += .16 * Math.sin(settle * Math.PI);
    } };
  }

  function pose(time) {
    const s = play ? play.time : -1, u = unit(), targets = play && play.ready !== !!play.back ? play.targets() : null;
    if (starry) {
      skyHalf = width * u / 2;
      skyHigh = height * u / 2;
      alignStars = smooth(sequence.clear + .04, sequence.clear + 1.43, s);
    }
    let landed = 0;
    birds.forEach((bird, i) => {
      let fold = 1, wings = bird.wings, tip = 0, show = 2;
      spot.copy(bird.at); turn.copy(bird.rest); scale.setScalar(size);
      if (posy) { // 처음에는 꽃이 하나씩 내려와 꽃다발이 된다. 병처럼 툭 치면 함께 흔들린다.
        const come = smooth(0, 1, (gathered - bird.late * .9) / 1.15), away = 1 - come;
        if (away > 0) { spot.x += Math.cos(bird.phase + away * 2.6) * away * 1.5; spot.z += Math.sin(bird.phase + away * 2.6) * away * 1.1; spot.y += away * (1.5 + bird.late * .9); turn.multiply(whirl.setFromAxisAngle(Z, away * 3.4)); wings = lerp(.12, wings, smooth(.35, 1, come)); show = 1; scale.multiplyScalar(smooth(0, .35, come)); }
        wings += Math.sin(time * 1.1 + bird.phase) * .025; tip = Math.sin(time * 1.7 + bird.phase) * .02; show = 1; spot.applyAxisAngle(Z, vessel.rotation.z * 1.4);
      }
      const start = play ? begins(bird) : Infinity;
      if (starry) {
        const age = s - start;
        ages[i] = age;
        const pulse = smooth(-.46, -.08, age) * (1 - smooth(-.08, .24, age));
        const wink = .5 + .5 * Math.sin(time * (.9 + bird.late * 1.3) + bird.phase);
        const hop = Math.exp(-jolt * 2.2) * Math.max(0, Math.sin(jolt * 9 - i * .5));
        starAt(bird, spot);
        const stretch = play ? (bird.pull ?? 0) * (1 - smooth(.55, 1.08, s)) : pull.now;
        spot.y += aim.y - stretch * (i ? .1 : .32) + hop * .06;
        seats[i].copy(spot);
        scale.setScalar(bird.small * (.97 + .05 * wink + .17 * pulse));
        turn.multiply(whirl.setFromAxisAngle(Z, Math.sin(time * .65 + bird.phase) * .09));
        wings = .36; tip = 0; show = 1;
        bird.glow = (i ? .36 : .56) + .14 * wink + .62 * pulse + .35 * hop;
        bird.beam = i ? 1 : 1.12;
      }
      if (festive) { // 걸려 있을 때는 빛나는 장식이다. 끌거나 열면 광택이 걷히며 종이가 드러난다.
        const bare = play ? smooth(start - .34, start + .55, s) : pull.now * .45, sway = Math.sin(time * 1.1 + bird.phase) * .035 + Math.sin(jolt * 11 + bird.phase) * .22 * Math.exp(-jolt * 2.4);
        spot.applyAxisAngle(Z, vessel.rotation.z); if (!i) spot.y -= play ? 0 : pull.now * .16; scale.setScalar(bird.small); turn.multiply(whirl.setFromAxisAngle(Z, i ? sway : sway * .3)); show = 1; tip = 0;
        cranes.gloss.setX(i, .69 * (1 - bare)); if (!i) cranes.paint.setXYZW(0, lerp(1, bird.paper[0], bare), lerp(.78, bird.paper[1], bare), lerp(.34, bird.paper[2], bare), bare > .5 ? notes[0].pattern ?? 0 : 0); /* 꼭대기 별은 금빛이다가 제 종이 색을 드러낸다. */ wings = bird.kind === 'flower' ? .82 : i ? .05 : lerp(.55, .25, bare); bird.glow = i ? .22 * (1 - bare) : lerp(.46, .34, bare) + .12 * Math.sin(time * 1.4); bird.beam = i ? .9 : 1.25;
        if (play) bird.glow += .68 * smooth(start - .4, start, s) * (1 - smooth(start, start + .3, s));
      }
      const t = sequence ? (play ? sequence.progress(s, bird.order) : -1) : (s - start) / (bird.final ? TRIP * 1.2 : TRIP), back = play?.back;
      if (starry || festive) { /* 위에서 다 정했다. */ } else if (posy) { if (play && t <= 0) { const free = smooth(POP - .1, POP + .7, s); spot.y += free * .1 + Math.sin(time * 5 + bird.phase) * .012 * free; wings += .08 * free; } } else if (play && t <= 0) { const shiver = smooth(.2, 1.1, s); wings += Math.sin(time * 19 + bird.phase) * .07 * shiver; spot.y += Math.max(0, Math.sin(time * 9 + bird.phase)) * .025 * shiver; }
      if (!soft && !play && (pull.now > .02 || jolt < 1)) { wings += Math.sin(time * 19 + bird.phase) * .07 * pull.now; spot.y += Math.abs(Math.sin(time * 9 + bird.phase)) * (.02 * pull.now + .09 * Math.exp(-jolt * 5) * smooth(0, .08, jolt)); }
      if (t > 0) {
        if (!bird.gone && !back) { bird.gone = true; onSound(starry || festive ? 'twinkle' : 'flutter'); }
        show = t < .1 && !soft ? 2 : 1;
        // 되감을 때는 종이가 접히기 시작한 자리를 기억해 둔다. 그 뒤로는 글 화면이 없어진다.
        if (back && t >= 1 && targets?.[i]) bird.box = targets[i];
        const box = back ? bird.box : targets?.[i], goal = bird.goal ??= new Vector3(((i * .37) % 1 - .5) * 2, HEIGHT, NEAR);
        if (box) { goal.set((box.x - width / 2) * u, HEIGHT - (box.y - height / 2) * u, NEAR); }
        // 자리가 화면 밖이면 조금만 내려가 사라진다. 스크롤하면 이미 글이 놓여 있다.
        const floor = HEIGHT - height * u * .75; const y = Math.max(floor, goal.y);
        if (!bird.path || box && !bird.aimed) {
          const target = new Vector3(goal.x, y, goal.z);
          bird.path = starry ? fall(bird, target) : festive ? fromTree(bird, target) : route(bird, bird.order, target);
          bird.aimed = !!box;
          if (!sequence) { bird.path.arcLengthDivisions = 60; bird.path.getLength(); }
        }
        const go = clamp(t), e = sequence ? go : posy ? (go < .14 ? go * go * 2.4 : go < .6 ? lerp(.047, .93, (go - .14) / .46) : lerp(.93, 1, smooth(.6, .97, go))) : go < .16 ? go * go * 2.2 : go < .84 ? lerp(.0563, .9, (go - .16) / .68) : 1 - (1 - (go - .84) / .16) ** 2 * .1;
        bird.path.getPointAt(clamp(e), spot); bird.path.getPointAt(clamp(e + .012), ahead); if (!sequence && e > .985) bird.path.getTangentAt(.985, ahead).add(spot);
        const out = smooth(.1, .24, go), open = sequence ? clamp((go - .445) / .535) : posy ? clamp((go - .56) / .42) : smooth(.78, 1, go);
        ahead.sub(spot).normalize(); up.set(-ahead.x * .35, 1, -ahead.z * .35).normalize(); side.crossVectors(ahead, up).normalize(); up.crossVectors(side, ahead);
        if (starry) {
          // 접힌 별의 앞면을 계속 보여 준다. 별 모양이 오각형으로 납작해질 때만 띠 방향을 돌린다.
          turn.copy(bird.rest).multiply(whirl.setFromAxisAngle(Z, .26 * Math.sin(go * 12) * (i % 2 ? 1 : -1)));
          turn.multiply(lean.setFromAxisAngle(Y, .35 * Math.sin(go * 10)));
        } else if (festive) {
          turn.copy(bird.rest).multiply(whirl.setFromAxisAngle(Z, Math.sin(go * 9) * .29 * (i % 2 ? 1 : -1)));
          turn.multiply(lean.setFromAxisAngle(Y, Math.sin(go * 7) * .45));
        } else if (soft) {
          turn.setFromAxisAngle(up.set(-ahead.y, ahead.x, 0).normalize(), .5).multiply(whirl.setFromAxisAngle(Z, (time * 1.5 + bird.phase) * (bird.order % 2 ? 1 : -1))); turn.slerpQuaternions(bird.rest, turn, smooth(0, .22, go));
        } else { turn.setFromRotationMatrix(basis.makeBasis(ahead, up, side)); turn.slerpQuaternions(bird.rest, turn, smooth(0, .12, go)); }
        const glide = .55 + .45 * Math.sin(time * 1.7 + bird.phase), stroke = Math.sin(time * bird.beat * TAU + bird.phase);
        wings = lerp(1.3, .18 + stroke * (.3 + .42 * glide), out); tip = Math.cos(time * bird.beat * TAU + bird.phase) * -.42 * out * glide;
        if (sequence) {
          const sky = night ?? tree;
          wings = festive && bird.kind === 'flower' ? .8 : (festive ? .12 : .34) * (1 - smooth(.1, .5, open));
          tip = 0;
          const lit = out * (1 - smooth(.05, .5, open)) * (starry ? 1 - alignStars : 1);
          bird.glow = lerp(.85, .36, out) * (1 - smooth(.1, .6, open));
          if (sky) for (let j = 0; j < sky.TAIL; j++) {
            if (!lit) { sky.tail(i, j, spot, 0, bird.tone); continue; }
            bird.path.getPointAt(clamp(e - (j + 1) * .011), trail);
            trail.x += Math.sin(j * 7.1 + bird.phase) * .008 * j;
            trail.y += Math.cos(j * 5.3 + bird.phase) * .008 * j;
            sky.tail(i, j, trail, lit * (.7 + .30 * Math.sin(time * 13 + j * 2.4)), bird.tone);
          }
        } else if (posy) { wings = lerp(bird.wings, .74 + stroke * .1, out) ; tip = Math.sin(time * 3.1 + bird.phase) * .07 * out * (1 - open); spot.y += Math.sin(time * 1.9 + bird.phase) * .05 * out * (1 - open); } else spot.y -= stroke * .05 * out;
        const w = box ? box.w * u : 1, h = box ? box.h * u : 1, bigger = festive ? lerp(bird.small, Math.min(.83, 1.55 / Math.sqrt(count), .33 * width * u), smooth(.02, .42, go)) : starry ? lerp(bird.small * 1.1, Math.min(.72, 1.4 / Math.sqrt(count), .27 * width * u, bird.small * 1.25), smooth(.01, .32, go)) : posy ? lerp(size, Math.min(.68, size * 1.12), out) : lerp(size * (1 - .3 * smooth(0, .07, go)), Math.min(.98, size * 1.4), out);
        flat.setFromAxisAngle(Z, box ? -box.turn : 0);
        if (soft) {
          const face = smooth(starry ? .41 : posy ? .46 : .36, starry ? .54 : posy ? .62 : .5, go);
          turn.slerp(flat, face);
          lean.setFromAxisAngle(side.set(-.86, .5 * (bird.order % 2 ? 1 : -1), 0), (posy ? .62 : .5) * face * (1 - smooth(.8, .97, go)));
          turn.multiply(lean);
        } else turn.slerp(flat, smooth(.74, .95, go));
        fold = 1 - open;
        const settle = soft ? smooth(.66, .96, go) : smooth(.84, 1, go); scale.set(lerp(bigger, w, settle), lerp(bigger, h, settle), lerp(bigger, Math.min(w, h), settle)); spot.z += Math.sin(open * Math.PI) * .22;
        if (box && t >= 1) { spot.set(goal.x, goal.y, goal.z); if (back) { if (t < 1.2 && !bird.faded) { bird.faded = true; play.onFade(i); } } else if (!bird.landed) { bird.landed = true; play.onLand(i); onSound('paper'); } show = 1 - smooth(1.03, 1.12, t); landed += t > 1.12 ? 1 : 0; }
        if (back && t < 1 && !bird.lifted) { bird.lifted = true; play.onLift(i); onSound('paper'); }
      } else if (back && !bird.landed) { bird.landed = true; onSound('rustle'); }
      if (tree) { tree.halo(i, at0.copy(spot).setZ(spot.z + (i ? .12 : .34)), Math.max(.4, scale.x * (i ? 1.7 : 2.5)) * bird.beam, bird.glow * (1 - .85 * uniforms.uPale.value), i ? bird.tone : GOLD); if (!(t > 0)) for (let j = 0; j < tree.TAIL; j += 1) tree.tail(i, j, spot, 0, bird.tone); }
      if (starry) { night.halo(i, at0.copy(spot).setZ(spot.z + .12), Math.max(.26, scale.x * 3.25) * bird.beam, bird.glow * (1 - .85 * uniforms.uPale.value), bird.tone); if (!(t > 0)) for (let j = 0; j < night.TAIL; j += 1) night.tail(i, j, spot, 0, bird.tone); }
      cranes.mesh.setMatrixAt(i, matrix.compose(spot, turn, scale)); cranes.pose.setXYZW(i, fold, wings, tip, show);
    });
    loose.forEach((one, k) => { const i = count + k, tone = new Color(one.paper); cranes.paint.setXYZW(i, tone.r ** 1.12, tone.g ** 1.12, tone.b ** 1.12, one.pattern ?? 0); turn.setFromEuler(new Euler(...one.turn)); cranes.mesh.setMatrixAt(i, matrix.compose(spot.set(...one.at), turn, scale.setScalar(one.size))); cranes.pose.setXYZW(i, one.fold, one.wings ?? .7, 0, 1); cranes.gloss.setX(i, one.gloss ?? 0); });
    if (festive) cranes.gloss.needsUpdate = cranes.paint.needsUpdate = true; if (tree) { tree.glow(time, (1 - uniforms.uPale.value) * lerp(.62, .95, play ? 1 - smooth(sequence.rise, sequence.clear, s) : pull.now), vessel.rotation.z); tree.lights.done(); }
    if (starry) {
      night.join(seats, set.lines ?? (play ? 1 : 1 - pull.now * .3), ages);
      night.lights.done();
    }
    cranes.mesh.instanceMatrix.needsUpdate = cranes.pose.needsUpdate = true;
    return landed;
  }

  /** 투명한 손잡이를 화면에 보이는 마개와 병 위에 맞춘다. */
  function hold() {
    camera.updateMatrixWorld(); if (starry || festive) { if (!count) return; const c = starry ? starAt(birds[0], trail) : trail.copy(birds[0].at), y = c.y + (starry ? aim.y : 0), r = Math.max(.36, 26 * unit() * (far - c.z) / (far - NEAR)); /* 작은 화면에서도 손가락으로 잡을 만큼 */ for (const [node, w, low, high, mid] of [[grips.cork, r, y - r, y + r, c.x], [grips.body, festive ? 1.2 : 1.7, starry ? aim.y - 1.6 : .1, starry ? aim.y + 1.5 : 2.9, 0]]) fitGrip(node, mid - w, mid + w, low, high, c.z); return; }
    for (const [node, w, low, high] of posy ? [[grips.cork, .62, .62, 1.42], [grips.body, 1.12, 0, 2.95]] : [[grips.cork, .74, 2.5, 3.25], [grips.body, 1.02, 0, 2.5]]) {
      fitGrip(node, -w, w, low, high, 0);
    }
  }
  function fitGrip(node, left, right, low, high, z) {
      const a = spot.set(left, high, z).project(camera), x = (a.x + 1) / 2 * width, y = (1 - a.y) / 2 * height, b = spot.set(right, low, z).project(camera), key = [x, y, (b.x + 1) / 2 * width - x, (1 - b.y) / 2 * height - y].map(Math.round).join();
      if (node.dataset.at !== key) { node.dataset.at = key; const [l, t, c, d] = key.split(','); Object.assign(node.style, { left: `${l}px`, top: `${t}px`, width: `${c}px`, height: `${d}px` }); }
  }

  function stage(time, step = 0) {
    const s = play ? play.time : 0;
    pointer.sx += (pointer.x - pointer.sx) * .05; pointer.sy += (pointer.y - pointer.sy) * .05;
    const rise = set.lift ?? (play ? swing(clamp(sequence ? (s - sequence.rise) / 2.02 : (s - POP - .35) / 2.7)) : 0), calm = 1 - rise, near = play ? smooth(0, POP, s) * calm * .05 : pull.now * .05;
    stageRise = rise;
    camera.position.set((Math.sin(time * .23) * .22 + pointer.sx * .55) * calm, lerp((set.eye ?? 2.35) + pointer.sy * .25, HEIGHT, rise), far * (1 - near)); aim.set(0, lerp(set.aim ?? (festive ? (camera.aspect <= 1.15 ? 1.76 : 1.64) : 1.5), HEIGHT, rise), 0); camera.lookAt(aim);
    // 닫힌 병은 글자를 피해 넓은 화면에서는 오른쪽, 세로 화면에서는 아래로 비켜 있다.
    const wide = camera.aspect > 1.15; camera.setViewOffset(width, height, wide ? -width * (set.side ?? .17) * calm : 0, -(wide ? .035 : place?.drop ?? .05) * height * calm, width, height);
    uniforms.uTime.value = time; const clear = set.lift ?? (play ? clamp(sequence ? (s - sequence.clear) / 1.65 : (s - POP - 1.8) / 1.5) : 0); uniforms.uPale.value = smooth(0, .75, clear); uniforms.uGone.value = set.lift ? 0 : smooth(.45, 1, clear);
    sun.position.set(-5.2, 7.5 + HEIGHT * rise, 4.6 + NEAR * rise); sun.target.position.set(0, lerp(1.2, HEIGHT, rise), NEAR * rise); veil.visible = clear > 0 && !set.lift; veil.material.opacity = (starry || festive ? .17 : .3) * smooth(.4, 1, clear);
    if (starry) { uniforms.uShoot.value = (time + 3) % 11; const view = (far + 5) * Math.tan(camera.fov * Math.PI / 360); if (wide) uniforms.uMoon.value.set(view * camera.aspect * .555, 1.5 + view * .5, 1); /* 세로 화면에서는 글자를 피해 하트 아래 왼쪽에 낮게 뜬다. */ else uniforms.uMoon.value.set(view * camera.aspect * -.72, 1.5 - .62 * (far + 5) / far, view * camera.aspect * .3); }
    // 밝은 글 화면 위로 나오면 그늘도 함께 밝아진다.
    if (lamp) lamp.intensity = 26 * (1 - rise);
    fill.intensity = lerp(starry ? .55 : festive ? .34 : .7, 2.1, rise); sun.intensity = lerp(starry ? 1.1 : festive ? .75 : 3.1, 2.1, rise); if (starry || festive) scene.environmentIntensity = lerp(.25, .62, rise);
    gathered += step * (play ? 4 : 1); jolt += step; vessel.rotation.z = Math.sin(jolt * 21) * .022 * Math.exp(-jolt * 4.5); if (knots && jolt < 2 && !play) knots.tag.rotation.z = -.1 + Math.sin(jolt * 11) * .12 * Math.exp(-jolt * 2);
    if (!play) {
      if (tied < 3) { tied += step; dustUniforms.uPop.value = tied; }
      const old = pull.now; pull.now += (pull.want - pull.now) * Math.min(1, step * (pull.want ? 14 : 9)); const speed = Math.abs(pull.now - old);
      if (bouquet) bouquet.pose(pull.now, 0); else if (stopper && !set.out && set.jar !== false) { stopper.position.y = 2.86 + pull.now * .24; stopper.rotation.set(Math.sin(time * 27) * Math.min(.04, speed * 2), pull.now * 1.9, Math.cos(time * 23) * Math.min(.04, speed * 2)); }
      if (pull.want) { squeak += speed; if (squeak > .09) { squeak = 0; onSound(starry || festive ? 'twinkle' : posy ? 'rustle' : 'squeak'); } }
      if (grips) hold(); return;
    }
    if (s < POP && s > .3 && (squeak += step) > .17) { squeak = 0; onSound(starry || festive ? 'twinkle' : posy ? 'rustle' : 'squeak'); }
    if (!play.back && s >= POP && !popped) { popped = true; onSound(starry || festive ? 'sky' : posy ? 'unwrap' : 'pop'); }
    if (!play.back) dustUniforms.uPop.value = s - POP;
    // 마개: 살짝 흔들리며 올라오다 튀어 오르고, 상판에 떨어져 구른다.
    if (starry || festive) { /* 병도 끈도 없다. */ } else if (posy) bouquet?.pose(smooth(.1, POP, s), Math.max(0, s - POP));
    else if (s < POP) { const pull = smooth(.15, POP, s) ** 2; stopper.position.set(0, 2.86 + pull * .24, 0); stopper.rotation.set(Math.sin(s * 27) * .035 * smooth(.1, .5, s), pull * 1.9, Math.cos(s * 23) * .03 * smooth(.1, .5, s)); }
    else { const f = s - POP, y = 3.1 + 3.5 * f - 6.2 * f * f, x = 1.6 * f; stopper.position.set(x, y, 1.1 * f); stopper.rotation.set(f * 5.2, 1.9 + f * 2, -f * 6.5); if (f > .978) { const roll = f - .978, slide = 1 - Math.exp(-roll * 1.8); stopper.position.set(1.565 + slide * .8, .58 + Math.abs(Math.sin(roll * 7.5)) * .24 * Math.exp(-roll * 3.2), 1.076 + slide * .25); } }
    if (knots) knots.tag.rotation.z = -.1 + Math.sin(s * 9) * .05 * Math.exp(-Math.max(0, s - POP) * 1.6) * smooth(.2, .6, s);
    // 펼칠 때는 방이 옅어지기 시작하면, 되감을 때는 방이 화면을 다 가리면 뒤의 화면을 바꾼다.
    if (!play.ready && (play.back ? clear < .4 : clear > 0)) { play.ready = true; play.onPage(); }
    room.visible = rise <= .985;
  }

  /** 연출이 잘못되어도 글은 보여야 한다. */
  function draw(now) { try { paint(now); } catch (error) { console.error(error); const fail = play?.onFail ?? onSlow; stop(); fail(); } }
  function paint(now) {
    frame = 0; if (over) return;
    const step = Math.min(.1, last ? (now - last) / 1000 : .016), raw = last ? now - last : 0; last = now; clock += step; if (play) play.time += play.back ? -step * play.rate : step;
    // 느린 기기에서는 화소를 줄인다. 움직임이 먼저다.
    if (set.size) { /* 영상은 시각을 정해 두고 그린다. */ } else if (drawn++ > 4 && raw > 30 && raw < 3000) slow += raw / 40; else slow = Math.max(0, slow - .5);
    if (set.size) { /* 화소를 줄이지 않는다. */ } else if (slow > 14 && lens) { lens.stop(); lens = null; slow = 0; } // 사진 효과를 먼저 끄고, 그래도 느리면 화소를 줄인다.
    else if (slow > 14 && density > .8) { density = Math.max(.8, density * .72); slow = 0; fit(); }
    // 가장 낮춰도 초당 여덟 장이 안 되면 3D를 그만둔다.
    else if (!play && raw > 125 && slow > 14) return onSlow();
    if (play?.back && play.time <= 0) finish();
    stage(clock, step); const landed = pose(clock); shoot();
    if (play && !play.back && play.ready && landed === count) { const done = play.onDone; stop(); done(); return; }
    if (!still) frame = requestAnimationFrame(draw);
  }
  const move = event => { pointer.x = event.clientX / innerWidth * 2 - 1; pointer.y = 1 - event.clientY / innerHeight * 2; };
  const again = () => { fit(); if (still) requestAnimationFrame(draw); };
  function stop() {
    if (over) return; over = true; cancelAnimationFrame(frame); removeEventListener('resize', again); removeEventListener('pointermove', move);
    scene.traverse(o => { o.geometry?.dispose(); if (o.material) { for (const key of ['map', 'bumpMap']) o.material[key]?.dispose(); o.material.dispose(); } o.customDepthMaterial?.dispose(); }); around.dispose(); lens?.stop(); renderer.dispose(); renderer.forceContextLoss(); view.remove();
  }
  fit(); if (set.far) far *= set.far; addEventListener('resize', again); if (!still) addEventListener('pointermove', move, { passive: true });
  if (lens) renderer.setRenderTarget(lens.film); await renderer.compileAsync(scene, camera); if (!over) renderer.setRenderTarget(null); if (!over) draw(performance.now());
  return {
    stop,
    /** pulled 이면 손으로 이미 뽑은 것이다. 바로 마개가 튀어 오른다. */
    open(steps, pulled = false) {
      if (sequence) resetSequence(pulled ? pull.now : 0);
      else [...birds].sort((a, b) => b.at.y - a.at.y).forEach((bird, order) => { fresh(bird).order = order; bird.final = count > 2 && order === count - 1; });
      tied = 9;
      play = { time: pulled ? (sequence ? .57 : POP) : 0, ready: false, gap: exitGap, ...steps };
    },
    /**
     * 펼치기를 되감는다: 화면의 글 종이가 위에서부터 하나씩 꽃으로 접혀 날아가 꽂히고, 포장지와 끈이 여며져 꽃다발이 된다.
     * onFade(i) 때 글씨가 옅어지고, onLift(i) 때 종이가 화면에서 떠난다. onPage 는 방이 화면을 다 가렸을 때, onDone 은 다 묶였을 때다.
     */
    gather(steps) {
      gathered = 9; popped = true; play = { time: 0, ready: false, back: true, gap: Math.min(.42, 4.8 / count), rate: 1.2, ...steps };
      if (sequence) {
        resetSequence();
        play.time = sequence.end;
        return;
      }
      const boxes = play.targets(), rank = birds.map((_, i) => i).sort((a, b) => (boxes[a].y - boxes[a].h / 2) - (boxes[b].y - boxes[b].h / 2) || boxes[a].x - boxes[b].x);
      rank.forEach((i, k) => { const bird = fresh(birds[i]); bird.order = count - 1 - k; bird.final = count > 2 && k === 0; });
      play.time = Math.max(...birds.map(bird => begins(bird) + TRIP * (bird.final ? 1.2 : 1) * 1.21)) + .5;
    },
    /** 되감기를 건너뛰어 다 묶인 꽃다발을 바로 보인다. */
    settle() { if (play?.back) finish(); },
    pull(amount) { pull.want = clamp(amount); },
    nudge() { jolt = 0; onSound(starry || festive ? 'twinkle' : posy ? 'rustle' : 'tap'); },
    /** 영상용(still, set.size): 정한 만큼만 시간을 보내고 한 장을 그린다. 실제로 걸린 시간과 상관없다. */
    step(seconds) { cancelAnimationFrame(frame); paint(last + seconds * 1000); },
    /** 확인용: 정한 시각의 장면 하나를 그린다. */
    peek(time) { cancelAnimationFrame(frame); clock = time + 3; if (play) play.time = time; stage(clock); pose(clock); shoot(); },
  };
}
