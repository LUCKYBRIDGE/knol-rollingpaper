// 저장한 글 종이가 종이학(또는 종이꽃, 종이별, 종이공)으로 접혀 병(또는 꽃다발, 밤하늘, 트리)으로 날아간다. 종이학은 약 2초, 접는 차례가 보이는 종이꽃과 종이별은 약 3초이고 그동안에도 화면을 쓸 수 있다.
import { Color, DirectionalLight, HemisphereLight, Matrix4, NeutralToneMapping, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from './vendor/three.mjs';
import { makeCranes } from './crane.mjs';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, FOV = 28;
/** from: 글 종이의 화면 자리, goal(): 병의 화면 자리. 둘 다 px. */
export function foldAway(from, { paper, pattern, gift = 'crane' }, goal, onDone = () => {}) {
  const view = document.createElement('canvas'); view.className = 'jar ready folding'; view.setAttribute('aria-hidden', 'true');
  const star = gift === 'star' || gift === 'tree', lily = gift === 'flower' || star, TIME = lily ? 3.1 : 2.1, late = lily ? 1 : 0, width = innerWidth, height = innerHeight, renderer = new WebGLRenderer({ canvas: view, antialias: true, alpha: true }), scene = new Scene(), camera = new PerspectiveCamera(FOV, width / height, .1, 100), far = 5 / Math.tan(FOV * Math.PI / 360), unit = 10 / height;
  document.body.append(view);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(width, height, false); renderer.setClearAlpha(0); renderer.toneMapping = NeutralToneMapping; camera.position.z = far;
  const sun = new DirectionalLight('#fff0d6', 2.1); sun.position.set(-5, 7, 6); scene.add(sun, new HemisphereLight('#fff7ea', '#c9a37c', 2.1));
  const crane = makeCranes(1, gift === 'tree' ? 'ball' : gift), tone = new Color(paper); crane.mesh.castShadow = crane.mesh.receiveShadow = false; crane.paint.setXYZW(0, tone.r ** 1.12, tone.g ** 1.12, tone.b ** 1.12, pattern); scene.add(crane.mesh);
  const place = box => new Vector3((box.left + box.width / 2 - width / 2) * unit, (height / 2 - box.top - box.height / 2) * unit, 0), start = place(from), w = from.width * unit, h = from.height * unit;
  const at = new Vector3(), end = new Vector3(), high = new Vector3(), ahead = new Vector3(), up = new Vector3(), side = new Vector3(), flying = new Quaternion(), flat = new Quaternion(), size = new Vector3(), matrix = new Matrix4(), basis = new Matrix4();
  const curve = (t, out) => out.set(0, 0, 0).addScaledVector(start, (1 - t) ** 2).addScaledVector(high, 2 * t * (1 - t)).addScaledVector(end, t * t);
  const whirl = new Quaternion(), lean = new Quaternion(), tiltOn = new Vector3(-.86, .5, 0).normalize(), Z = new Vector3(0, 0, 1); let begun = 0;
  const finish = () => { crane.mesh.geometry.dispose(); crane.mesh.material.dispose(); crane.mesh.customDepthMaterial.dispose(); renderer.dispose(); renderer.forceContextLoss(); view.remove(); };
  function draw(now) {
    try {
      begun ||= now; const s = (now - begun) / 1000, fold = lily ? Math.min(1, Math.max(0, (s - .1) / (star ? 2 : 1.75))) : smooth(.05, .85, s), go = smooth(.7 + late, TIME, s), box = goal();
      if (box) end.copy(place({ left: box.left, width: box.width, top: box.top + box.height * .1, height: box.height * .2 })); else end.set(start.x, 7, 0);
      high.set((start.x + end.x) / 2 + (start.x > end.x ? 1.2 : -1.2), Math.max(start.y, end.y) + 1.6, 2.4);
      curve(go, at); curve(Math.min(1, go + .02), ahead); if (go > .97) ahead.copy(end).add(new Vector3(end.x - high.x, end.y - high.y, 0)); ahead.sub(at); if (ahead.lengthSq() < 1e-6) ahead.set(Math.sign(end.x - start.x) || 1, .3, 0); ahead.normalize();
      up.set(0, 1, .25).normalize(); side.crossVectors(ahead, up).normalize(); up.crossVectors(side, ahead); if (lily) flying.setFromAxisAngle(up.set(-ahead.y, ahead.x, 0).normalize(), .55 * go).multiply(whirl.setFromAxisAngle(Z, gift === 'tree' ? 0 : star ? Math.PI + (s - TIME) * 1.2 : s * 1.6)); else flying.setFromRotationMatrix(basis.makeBasis(ahead, up, side));
      const even = Math.min(w, h, 3) * .8, small = even * (1 - .82 * smooth(.35, 1, go)), k = smooth(.1, .8 + late * .4, s);
      size.set(w + (small - w) * k, h + (small - h) * k, Math.min(w, h) + (small - Math.min(w, h)) * k);
      crane.mesh.setMatrixAt(0, matrix.compose(at, flat.identity().slerp(flying, smooth(.35 + late * 1.2, 1 + late, s)).multiply(lean.setFromAxisAngle(tiltOn, lily ? .6 * smooth(.2, .7, s) * (1 - smooth(1.6, 2.2, s)) : 0)), size)); if (star) crane.pose.setXYZW(0, fold, .3 * smooth(.9, 1, fold), 0, 1 - smooth(.93, 1, go)); else if (lily) crane.pose.setXYZW(0, fold, .85, Math.sin(s * 5) * .05 * go, 1 - smooth(.93, 1, go)); else crane.pose.setXYZW(0, fold, .25 + Math.sin(s * 19) * .55 * smooth(.8, 1.1, s), Math.cos(s * 19) * -.35, 1 - smooth(.93, 1, go));
      crane.mesh.instanceMatrix.needsUpdate = crane.pose.needsUpdate = true; renderer.render(scene, camera);
      if (s < TIME) return requestAnimationFrame(draw);
    } catch (error) { console.error(error); }
    finish(); onDone();
  }
  requestAnimationFrame(draw);
}
