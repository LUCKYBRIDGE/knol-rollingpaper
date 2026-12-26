// 사진기: 다 그린 장면에 물건이 맞닿은 곳의 그늘, 빛 번짐, 가장자리 어둠과 필름 알갱이를 얹는다.
// 장면은 화면과 같은 색(톤 매핑, sRGB)으로 종이 한 장에 먼저 그리고, 그 종이와 깊이를 읽어 화면에 옮긴다. 비치는 곳(알파)은 그대로 둔다.
import { BufferAttribute, BufferGeometry, DepthTexture, LinearFilter, Mesh, NearestFilter, NoBlending, PerspectiveCamera, SRGBColorSpace, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderTarget } from './vendor/three.mjs';

const VERTEX = 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
/** 깊이만 보고 구한 그늘. 둘레의 점이 이 면보다 앞에 있으면 그만큼 하늘빛이 덜 든다. */
const NOOK = `varying vec2 vUv; uniform sampler2D uDepth; uniform mat4 uBack; uniform vec2 uDot, uReach;
vec3 at(vec2 uv){ vec4 p = uBack * vec4(vec3(uv, texture2D(uDepth, uv).r) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){
  vec3 p = at(vUv); if (-p.z > 40.) { gl_FragColor = vec4(1.); return; }
  vec3 l = at(vUv - vec2(uDot.x, 0.)), r = at(vUv + vec2(uDot.x, 0.)), d = at(vUv - vec2(0., uDot.y)), u = at(vUv + vec2(0., uDot.y));
  vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(u.z - p.z) ? p - d : u - p, n = normalize(cross(dx, dy));
  vec2 cell = mod(floor(gl_FragCoord.xy), 4.); float spin = fract(52.9829189 * fract(dot(cell, vec2(.06711056, .00583715)))) * 6.2831853, step2 = fract(dot(cell, vec2(.25, .5625))), sum = 0.;
  for (int i = 0; i < 14; i++) {
    float t = (float(i) + .35 + step2 * .6) / 14., a = spin + float(i) * 2.3999632; vec2 off = vec2(cos(a), sin(a)) * t * uReach / -p.z;
    vec3 v = at(vUv + off) - p; float dd = dot(v, v), near = max(0., 1. - dd / .36);
    sum += near * near * max(0., dot(v, n) - .012) / (sqrt(dd) + .02);
  }
  float open = clamp(1. - sum / 14. * 2.6, 0., 1.), far = clamp(-p.z / 40., 0., 1.); gl_FragColor = vec4(open, floor(far * 255.) / 255., fract(far * 255.), 1.);
}`;
const GLOW = `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uWay;
void main(){ vec3 s = vec3(0.); float w = 0.; for (int i = -5; i <= 5; i++) { float f = float(i), k = exp(-f * f / 11.); vec3 c = texture2D(uFrom, vUv + uWay * f).rgb; s += c * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`;
/** 여덟 칸을 빠짐없이 고르게 줄인다. 듬성듬성 읽으면 작은 별이 네모로 번진다. */
const SIFT = `varying vec2 vUv; uniform sampler2D uFrom; uniform vec2 uWay; uniform float uCut;
void main(){ vec3 s = vec3(0.); for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec3 c = texture2D(uFrom, vUv + (vec2(float(x), float(y)) - 1.5) * 2. * uWay).rgb; s += c * smoothstep(uCut, 1., max(c.r, max(c.g, c.b))); } gl_FragColor = vec4(s / 16., 1.); }`;
const PRINT = `varying vec2 vUv; uniform sampler2D uFrom, uNook, uGlow, uDepth; uniform mat4 uBack; uniform vec2 uDot; uniform float uTime, uMood, uBloom, uShade, uFrame; uniform vec3 uTint;
float far(vec4 t){ return t.g + t.b / 255.; }
float grit(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main(){
  vec4 c = texture2D(uFrom, vUv); vec4 deep4 = uBack * vec4(vec3(vUv, texture2D(uDepth, vUv).r) * 2. - 1., 1.); float here = clamp(-deep4.z / deep4.w / 40., 0., 1.), sum = 0., w = 1e-5; // 또렷한 깊이로 가려야 가장자리가 계단지지 않는다.
  for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec4 t = texture2D(uNook, vUv + (vec2(float(x), float(y)) - 1.5) * uDot); float k = 1. / (1. + abs(far(t) - here) * 1600.); sum += t.r * k; w += k; }
  float open = mix(1., sum / w, uShade);
  // 그늘은 검지 않고 물건 색을 머금어 짙다.
  vec3 deep = mix(uTint, vec3(1.), open); c.rgb *= deep * mix(1., open, .35);
  c.rgb += texture2D(uGlow, vUv).rgb * uBloom * uMood * (1. - c.rgb);
  vec2 q = (vUv - .5) * vec2(1., .86); c.rgb *= 1. - uMood * uFrame * smoothstep(.22, .95, dot(q, q) * 2.);
  c.rgb += (grit(vUv + fract(uTime)) - .5) * .022 * uMood * c.a;
  gl_FragColor = c;
}`;

export function makeLens(renderer, { bloom = .35, cut = .82, tint = [.42, .30, .24], frame = .24 } = {}) {
  const shape = new BufferGeometry(); shape.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const eye = new PerspectiveCamera(), sheet = new Mesh(shape), size = new Vector2(); sheet.frustumCulled = false;
  const pass = (fragmentShader, uniforms) => new ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
  const plate = options => new WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, ...options });
  const film = plate({ depthBuffer: true, samples: 4, depthTexture: new DepthTexture(4, 4, UnsignedIntType) }), nook = plate({ minFilter: NearestFilter, magFilter: NearestFilter }), glow = [plate(), plate()];
  film.texture.internalFormat = 'RGBA8'; film.texture.colorSpace = SRGBColorSpace; film.isXRRenderTarget = true; // 화면에 바로 그릴 때와 같은 색으로 그리게 한다.
  const one = () => ({ value: null }), dot = { value: new Vector2() }, half = { value: new Vector2() }, reach = { value: new Vector2() };
  const shade = pass(NOOK, { uDepth: { value: film.depthTexture }, uBack: one(), uDot: dot, uReach: reach }), blur = pass(GLOW, { uFrom: one(), uWay: { value: new Vector2() } }), sift = pass(SIFT, { uFrom: { value: film.texture }, uWay: dot, uCut: { value: cut } });
  const print = pass(PRINT, { uDepth: shade.uniforms.uDepth, uBack: shade.uniforms.uBack, uFrom: { value: film.texture }, uNook: { value: nook.texture }, uGlow: { value: glow[1].texture }, uDot: half, uTime: { value: 0 }, uMood: { value: 1 }, uBloom: { value: bloom }, uShade: { value: 1 }, uFrame: { value: frame }, uTint: { value: tint } });
  const lay = (material, target) => { sheet.material = material; renderer.setRenderTarget(target); renderer.render(sheet, eye); };
  let w = 0, h = 0;
  return {
    film,
    /** mood 는 방의 분위기(1)에서 글을 읽는 화면(0)까지. 0 이면 색을 조금도 바꾸지 않아 글 종이와 이어진다. */
    draw(scene, camera, { time, mood, contact = 1 }) {
      renderer.getDrawingBufferSize(size); if (size.x !== w || size.y !== h) { w = size.x; h = size.y; film.setSize(w, h); nook.setSize(w >> 1, h >> 1); for (const one of glow) one.setSize(Math.max(1, w >> 3), Math.max(1, h >> 3)); dot.value.set(1 / w, 1 / h); half.value.set(2 / w, 2 / h); }
      renderer.setRenderTarget(film); renderer.render(scene, camera);
      const e = camera.projectionMatrix.elements; shade.uniforms.uBack.value = camera.projectionMatrixInverse; reach.value.set(e[0], e[5]).multiplyScalar(.5 * .6); lay(shade, nook);
      if (mood > .01) { lay(sift, glow[0]); blur.uniforms.uFrom.value = glow[0].texture; blur.uniforms.uWay.value.set(0, 10 / h); lay(blur, glow[1]); blur.uniforms.uFrom.value = glow[1].texture; blur.uniforms.uWay.value.set(10 / w, 0); lay(blur, glow[0]); print.uniforms.uGlow.value = glow[0].texture; }
      Object.assign(print.uniforms.uTime, { value: time % 7 }); print.uniforms.uMood.value = mood; print.uniforms.uShade.value = contact; lay(print, null);
    },
    stop() { for (const one of [film, nook, ...glow]) { one.depthTexture?.dispose(); one.dispose(); } for (const one of [shade, blur, sift, print]) one.dispose(); shape.dispose(); },
  };
}
