// 종이학: 정사각형 종이 한 장이 그대로 접힌 모양이다. 네 귀퉁이가 머리·날개·꼬리·날개가 된다.
// 꼭짓점마다 '펼친 자리'와 '접힌 자리'를 함께 두고 그 사이를 움직여, 날아온 학이 그대로 글 종이로 펼쳐진다.
import { BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, MeshStandardMaterial, NoBlending, RGBADepthPacking } from './vendor/three.mjs';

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
 * 종이꽃: 같은 정사각형 종이의 귀퉁이 넷이 바깥 꽃잎, 변의 가운데 넷이 안쪽 꽃잎이 된다. 꽃의 얼굴은 +z 를 본다.
 * 줄마다 [가운데에서 나간 거리, 앞으로 나온 높이]이고, 꽃잎 등줄기와 꽃잎 사이 골을 따로 두어 접힌 주름을 만든다.
 */
const PETALS = {
  corner: [[0, -.3], [.13, -.22], [.28, -.03], [.44, .13], [.6, .21], [.74, .2], [.86, .11]],
  middle: [[0, -.3], [.09, -.2], [.17, .02], [.23, .2], [.29, .35], [.35, .44], [.42, .47]],
  valley: [[0, -.3], [.09, -.24], [.19, -.1], [.28, .03], [.34, .1], [.37, .13], [.385, .13]],
};
function flower() {
  const fold = [], flat = [], beat = [], AROUND = 48, OUT = 6, TAU = Math.PI * 2;
  const point = (k, ring) => {
    const angle = k / AROUND * TAU, from = ((k % 12) + 12) % 12, corner = Math.abs(from - 6) <= 3, off = Math.abs(corner ? from - 6 : from > 6 ? from - 12 : from) / 3;
    const ridge = PETALS[corner ? 'corner' : 'middle'][ring], valley = PETALS.valley[ring], t = off ** (corner ? 2.7 : 2.2), lift = ring / OUT;
    // 꽃잎은 등줄기가 살짝 접히고, 끝은 뾰족하게 모인다.
    const r = ridge[0] + (valley[0] - ridge[0]) * t, z = ridge[1] + (valley[1] - ridge[1]) * t - (off === 0 ? .035 * lift : 0) + (corner ? 0 : .015);
    const side = Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))), on = ring / OUT * .5 / side;
    return { at: [Math.cos(angle) * r, Math.sin(angle) * r, z], on: [Math.cos(angle) * on, Math.sin(angle) * on], w: lift };
  };
  const put = p => { fold.push(...p.at.map(value => value * SIZE * 1.55)); flat.push(...p.on); beat.push(2, p.w); };
  for (let k = 0; k < AROUND; k += 1) for (let ring = 0; ring < OUT; ring += 1) {
    const a = point(k, ring), b = point(k, ring + 1), c = point(k + 1, ring + 1), d = point(k + 1, ring);
    if (ring) [a, b, d, b, c, d].forEach(put); else [a, b, c].forEach(put);
  }
  // 꽃술: 가운데서 솟은 가는 종이 띠와 둥근 머리. 종이가 펴질 때는 가운데 한 점으로 사라진다.
  for (let i = 0; i < 9; i += 1) {
    const a = i / 9 * TAU + (i % 2) * .2, out = i % 3 ? .14 : .06, top = i % 3 ? .2 : .28, x = Math.cos(a), y = Math.sin(a), wide = .014, head = .034;
    const root = [x * .02, y * .02, -.24], tip = [x * out, y * out, top], side = [-y, x], move = (p, k, up = 0) => [p[0] + side[0] * k, p[1] + side[1] * k, p[2] + up];
    for (const at of [move(root, wide), move(tip, wide), move(tip, -wide), move(root, wide), move(tip, -wide), move(root, -wide), move(tip, head), move(tip, 0, head * 1.5), move(tip, -head), move(tip, -head), move(tip, 0, -head), move(tip, head)]) { fold.push(...at.map(value => value * SIZE * 1.55)); flat.push(0, 0); beat.push(3, 0); }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(fold), 3)); shape.setAttribute('sheet', new BufferAttribute(new Float32Array(flat), 2)); shape.setAttribute('beat', new BufferAttribute(new Float32Array(beat), 2));
  shape.computeVertexNormals(); return shape;
}

const SHAPE = `
attribute vec2 sheet; attribute vec2 beat; attribute vec4 pose; attribute vec4 paint;
vec3 craneShape(){
  vec3 p = position; float w = beat.y;
  // 날개는 뿌리를 축으로 돌고, 끝으로 갈수록 조금 늦게 따라온다.
  float turn = pose.y * (.72 + .5 * w) + pose.z * w * w;
  float hinge = .06; vec2 q = vec2(p.y - .03, abs(p.z) - hinge);
  if (beat.x > 1.5) { // 종이꽃: pose.y 만큼 피고, pose.z 만큼 꽃잎이 하늘거린다.
    float shut = 1. - pose.y, curl = w * w; p.xy *= 1. - shut * .62 * smoothstep(0., .7, w); p.z += shut * .34 * curl + pose.z * curl * (.5 + .5 * sin(atan(p.y, p.x) * 4. + 1.));
  } else if (beat.x != 0. && q.y > 0.) { float c = cos(turn), s = sin(turn); p.y = .03 + q.x * c + q.y * s; p.z = beat.x * (hinge + q.y * c - q.x * s); }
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
varying vec2 vSheet; varying vec4 vPaint; varying float vOpen; varying float vShow; varying float vBloom;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float grain(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + 1.), f.x), f.y); }
float line(float x, float width){ float d = abs(fract(x) - .5), e = fwidth(x); return smoothstep(.5 - width - e, .5 - width + e, d); }`;

function patch(material, paint) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${SHAPE}\n${paint ? 'varying vec2 vSheet; varying vec4 vPaint; varying float vOpen; varying float vShow; varying float vBloom;' : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed = craneShape();${paint ? 'vSheet = sheet; vPaint = paint; vOpen = 1. - pose.x; vShow = min(1., pose.w); vBloom = beat.x > 2.5 ? 2. : beat.x > 1.5 ? 1. : 0.;' : ''}`);
    if (!paint) return;
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${PAPER}`)
      .replace('#include <color_fragment>', `
        vec2 on = vSheet; vec3 tone = vPaint.rgb;
        float fibre = grain(on * vec2(210., 34.)) * .5 + grain(on * vec2(40., 260.)) * .5, cloud = grain(on * 9.);
        tone *= .95 + .07 * fibre + .03 * cloud;
        // 줄 종이와 모눈종이는 접혀 있을 때도 무늬가 보인다.
        if (vPaint.a > .5 && vPaint.a < 1.5) tone = mix(tone, vec3(.77, .62, .2), .55 * line(on.y * 11., .035));
        if (vPaint.a > 1.5) tone = mix(tone, vec3(.86, .53, .31), .5 * max(line(on.x * 14., .04), line(on.y * 14., .04)));
        // 종이꽃은 가운데로 갈수록 색이 짙고, 꽃술 자리는 노랗다. 펴지면 사라진다.
        if (vBloom > 1.5) tone = vec3(.98, .74, .2) * (.9 + .1 * fibre); else if (vBloom > .5) { float r = length(on), shutUp = 1. - vOpen; vec3 deep = tone * tone * vec3(1., .86, .9); tone = mix(tone, deep, shutUp * .75 * smoothstep(.42, .06, r)); tone = mix(tone, vec3(1.), shutUp * .28 * smoothstep(.34, .6, r)); float vein = line(atan(on.y, on.x) * 7.64, .03) * smoothstep(.1, .3, r); tone *= 1. - .05 * vein * shutUp; }
        // 접었던 자국: 종이 결이 눌려 조금 밝고 가장자리가 어둡다.
        float a = abs(on.x), b = abs(on.y), d = min(min(a, b), abs(a - b) * .7071);
        float bent = smoothstep(.012, .0, d); tone *= 1. - .07 * bent * (1. - .4 * vOpen);
        tone *= 1. - .1 * smoothstep(.485, .5, max(a, b)) * (1. - vOpen);
        if (!gl_FrontFacing) tone = mix(tone, vec3(1., .985, .95), .5 * (1. - vOpen));
        diffuseColor.rgb = tone;`)
      // 얇은 종이는 뒤에서 온 빛이 조금 비친다.
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(.14, .3, vOpen);`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n // 다 펴지면 화면의 글 종이와 같은 색이 된다.\n vec3 page = mix(sRGBTransferOETF(vec4(pow(vPaint.rgb, vec3(1. / 1.12)), 1.)).rgb, vec3(1.), .5); gl_FragColor.rgb = mix(gl_FragColor.rgb, page * (.975 + .03 * grain(vSheet * 60.)), .85 * smoothstep(.7, 1., vOpen));\n gl_FragColor = vec4(gl_FragColor.rgb * vShow, vShow);`);
  };
  material.customProgramCacheKey = () => `crane-${paint}`;
  return material;
}

/** 종이학(또는 종이꽃) 여럿을 한 번에 그린다. pose = [접힘, 날개 각도, 날개 끝 휘어짐, 보임], paint = [빨강, 초록, 파랑, 무늬]. */
export function makeCranes(count, kind = 'crane') {
  const mesh = new InstancedMesh(kind === 'flower' ? flower() : geometry(), patch(new MeshStandardMaterial({ roughness: .82, metalness: 0, side: DoubleSide, flatShading: true, blending: NoBlending }), true), count);
  mesh.customDepthMaterial = patch(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), false);
  const pose = new InstancedBufferAttribute(new Float32Array(count * 4), 4), paint = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  mesh.geometry.setAttribute('pose', pose); mesh.geometry.setAttribute('paint', paint);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, pose, paint };
}
