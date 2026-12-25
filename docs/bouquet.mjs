// 종이꽃 꽃다발. 크라프트 포장지·속지·줄기·잎·안개꽃을 모두 코드로 만든다(사진과 모델 파일이 없다).
// 줄기를 비스듬히 엮어 묶은 꽃다발은 스스로 선다. 끈이 풀리면 포장지가 벌어지고 꽃만 날아오른다.
import { BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, RepeatWrapping, SRGBColorSpace, TubeGeometry, Vector2, Vector3 } from './vendor/three.mjs';

const TAU = Math.PI * 2, GOLDEN = Math.PI * (3 - Math.sqrt(5)), Z = new Vector3(0, 0, 1);
const clamp = x => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 끈을 묶은 높이. 이보다 위는 꽃을 감싸고 아래는 치마처럼 퍼진다. */
const NECK = 1.02;

/** 구김과 섬유가 보이는 종이. */
function fibre(random, base, dark, light) {
  const make = bump => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = bump ? '#808080' : base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i += 1) { // 손으로 구겨진 자리의 넓은 명암
      const x = random() * 512, y = random() * 512, r = 40 + random() * 120, tone = random() < .5; for (const dx of [-512, 0, 512]) { const s = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); s.addColorStop(0, bump ? (tone ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.16)') : tone ? 'rgba(255,240,214,.1)' : 'rgba(84,50,22,.07)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, 512, 512); }
    }
    for (let i = 0; i < 4200; i += 1) { const x = random() * 512, y = random() * 512, a = random() * TAU, l = 3 + random() * 11; g.strokeStyle = random() < .5 ? dark : light; g.globalAlpha = .05 + random() * .16; g.lineWidth = .5 + random() * .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.globalAlpha = 1; const t = new CanvasTexture(c); if (!bump) t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(3, 1.4); t.anisotropy = 8; return t;
  };
  return { map: make(false), bumpMap: make(true) };
}

/** 주름 잡힌 포장지 한 겹. spread 로 벌어지며 가장자리부터 상판으로 눕는다. */
function wrapping(random, { top, wide, pleats, tone, dark, light, seam, glow, inset = 0 }) {
  const AROUND = 168, UP = 22, shape = new BufferGeometry(), count = (AROUND + 1) * (UP + 1), spots = new BufferAttribute(new Float32Array(count * 3), 3), uv = new Float32Array(count * 2), index = [];
  const fold = Array.from({ length: pleats * 2 }, () => .65 + random() * .7), torn = Array.from({ length: 24 }, () => random() - .5), wave = random() * TAU;
  for (let i = 0; i <= AROUND; i += 1) for (let j = 0; j <= UP; j += 1) { uv.set([i / AROUND, j / UP], (i * (UP + 1) + j) * 2); if (i < AROUND && j < UP) { const a = i * (UP + 1) + j, b = a + UP + 1; index.push(a, b, a + 1, b, b + 1, a + 1); } }
  shape.setAttribute('position', spots); shape.setAttribute('uv', new BufferAttribute(uv, 2)); shape.setIndex(index);
  const spreadTo = open => {
    for (let i = 0; i <= AROUND; i += 1) {
      const u = i / AROUND, angle = seam + u * (TAU * 1.06), f = u * pleats * 2, k = Math.floor(f) % fold.length, next = (k + 1) % fold.length, along = f - Math.floor(f), zig = (k % 2 ? 1 - along : along) * 2 - 1, deep = fold[k] * (1 - along) + fold[next] * along;
      const back = Math.cos(angle - Math.PI * 1.5) * .5 + .5, rim = top + back * .42 + Math.sin(angle * 3 + wave) * .07 + Math.sin(angle * 7 + wave * 2) * .035 + torn[Math.floor(u * 23.9)] * .02;
      for (let j = 0; j <= UP; j += 1) {
        const v = j / UP, y0 = .26 + (rim - .26) * v, up = clamp((y0 - NECK) / (rim - NECK)), down = clamp((NECK - y0) / .76);
        let r = .43 + (up > 0 ? (wide - .43) * up ** .78 : .19 * down ** 1.25) + zig * deep * (.014 + .07 * up + .05 * down) + (u > .94 ? .03 : 0) - inset * (1 + 2.2 * down);
        let y = y0 + zig * deep * .03 * up;
        // 가장자리는 살짝 밖으로 말린다.
        r += .07 * up ** 6; y -= .05 * up ** 6;
        if (open) { const lay = open * up ** .8; r += lay * (.55 + up * .75); y = y + (Math.max(.04 + (inset ? .07 : 0) + .05 * (zig + 1) * deep, NECK * (1 - up) * .7) - y) * smooth(0, 1, lay) + Math.sin(open * Math.PI) * .1 * up; }
        spots.setXYZ(i * (UP + 1) + j, Math.cos(angle) * r, y, Math.sin(angle) * r);
      }
    }
    spots.needsUpdate = true; shape.computeVertexNormals();
  };
  spreadTo(0);
  const skin = fibre(random, tone, dark, light), mesh = new Mesh(shape, new MeshStandardMaterial({ ...skin, emissive: '#fff', emissiveMap: skin.map, emissiveIntensity: glow, bumpScale: .8, roughness: .93, side: DoubleSide, envMapIntensity: .8 })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, spreadTo };
}

/** 가운데를 접은 잎. 앞은 +y 로 자란다. */
function leafShape() {
  const at = [], rows = [[0, .02, 0], [.16, .1, .02], [.38, .165, .03], [.62, .15, 0], [.83, .08, -.06], [1, 0, -.13]], p = (row, side) => [side * row[1], row[0], row[2] + (side ? .055 * Math.min(1, row[1] * 7) : 0)];
  for (let i = 0; i < rows.length - 1; i += 1) for (const side of [1, -1]) { const a = p(rows[i], 0), b = p(rows[i], side), c = p(rows[i + 1], side), d = p(rows[i + 1], 0); for (const q of side > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) at.push(...q); }
  const shape = new BufferGeometry(); shape.setAttribute('position', new BufferAttribute(new Float32Array(at), 3)); shape.computeVertexNormals(); return shape;
}

/** 꽃송이가 놓일 자리: 둥근 지붕 위에 해바라기 씨처럼 고르게 놓고, 모두 조금씩 보는 사람 쪽을 본다. */
export function arrange(count, random) {
  const size = Math.min(1.02, Math.max(.42, 2.2 / Math.sqrt(Math.max(count, 3)))), reach = Math.min(1, .5 + count * .06), out = [], face = new Vector3();
  for (let i = 0; i < count; i += 1) {
    const t = (i + .5) / count, polar = Math.acos(1 - t * .86) * reach, around = i * GOLDEN + Math.PI / 2, jitter = () => (random() - .5) * .07;
    const x = Math.sin(polar) * Math.cos(around), z = Math.sin(polar) * Math.sin(around), y = Math.cos(polar), at = new Vector3(x * .86 + jitter(), 2.0 + y * .66 + jitter() + size * .1, z * .74 + .05 + jitter());
    face.set(x * 1.15, y * .62 + .1, z * .9 + .62).normalize();
    out.push({ at, rest: new Quaternion().setFromUnitVectors(Z, face).multiply(new Quaternion().setFromAxisAngle(Z, random() * TAU)) });
  }
  return { size, places: out };
}

/** knots 는 유리병과 같은 끈과 이름표다. */
export function makeBouquet({ random, count, size, knots }) {
  const group = new Group(), outer = wrapping(random, { top: 1.86, wide: 1.13, pleats: 21, tone: '#dcb888', dark: '#94683a', light: '#f6e2bd', seam: 1.15, glow: .2 }), inner = wrapping(random, { top: 2.02, wide: 1.05, pleats: 23, tone: '#fdf7ea', dark: '#dccdaf', light: '#ffffff', seam: 3.6, glow: .22, inset: .035 });
  group.add(outer.mesh, inner.mesh);
  const stems = new Group(), bark = new MeshStandardMaterial({ color: '#8ba869', roughness: .8, envMapIntensity: .7 }), bark2 = bark.clone(); bark2.color.set('#a3bb80');
  for (let i = 0; i < 15; i += 1) { // 나선으로 엮은 줄기. 아래로 다시 벌어진다.
    const a = i * GOLDEN, r = .1 + .27 * Math.sqrt(i / 15), foot = r * 1.75, twist = 1.15, tube = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(Math.cos(a + twist) * foot, .012 + random() * .02, Math.sin(a + twist) * foot), new Vector3(Math.cos(a + twist * .5) * r * 1.25, .5, Math.sin(a + twist * .5) * r * 1.25), new Vector3(Math.cos(a) * r, NECK, Math.sin(a) * r), new Vector3(Math.cos(a - .5) * r * 1.7, 1.75, Math.sin(a - .5) * r * 1.7)]), 18, .032 + random() * .012, 7), i % 2 ? bark : bark2);
    tube.castShadow = tube.receiveShadow = true; stems.add(tube);
  }
  group.add(stems);
  const LEAVES = 24, leaves = new InstancedMesh(leafShape(), new MeshStandardMaterial({ roughness: .85, side: DoubleSide, flatShading: true, envMapIntensity: .9, emissive: '#5c7440', emissiveIntensity: .22 }), LEAVES), greens = ['#a3bd84', '#b9cd9e', '#8fae74', '#cbd9b4'].map(c => new Color(c)), at = new Vector3(), face = new Vector3(), turn = new Quaternion(), roll = new Quaternion(), scale = new Vector3(), matrix = new Matrix4(), Y = new Vector3(0, 1, 0);
  for (let i = 0; i < LEAVES; i += 1) {
    const rimmed = i < 17, a = rimmed ? i / 17 * TAU + random() * .25 : random() * TAU, tilt = rimmed ? .72 + random() * .3 : .2 + random() * .45, out = rimmed ? .56 : .3 * random();
    face.set(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)); turn.setFromUnitVectors(Y, face).multiply(roll.setFromAxisAngle(Y, Math.PI / 2 - a + (random() - .5) * .8)); at.set(Math.cos(a) * out, (rimmed ? 1.5 : 1.8) + random() * .1, Math.sin(a) * out);
    leaves.setMatrixAt(i, matrix.compose(at, turn, scale.setScalar(.82 + random() * .3))); leaves.setColorAt(i, greens[i % 4]);
  }
  leaves.castShadow = leaves.receiveShadow = true; leaves.frustumCulled = false; group.add(leaves);
  // 안개꽃: 꽃 사이로 삐져나온 하얀 방울.
  const DOTS = 135, half = Array.from({ length: 7 }, (_, i) => new Vector2(Math.sin(i / 6 * Math.PI) * .02, -Math.cos(i / 6 * Math.PI) * .02)), dots = new InstancedMesh(new LatheGeometry(half, 8), new MeshStandardMaterial({ color: '#fffdf6', roughness: .9, envMapIntensity: .6 }), DOTS), sprays = [];
  for (let i = 0; i < 15; i += 1) { const a = i * GOLDEN + .7, tilt = .25 + .95 * Math.sqrt((i + .5) / 15); sprays.push([Math.cos(a) * Math.sin(tilt) * 1.0, 2.05 + Math.cos(tilt) * .92, Math.sin(a) * Math.sin(tilt) * .92]); }
  for (let i = 0; i < DOTS; i += 1) { const [x, y, z] = sprays[i % 15]; dots.setMatrixAt(i, matrix.compose(at.set(x + (random() - .5) * .3, y + (random() - .5) * .22, z + (random() - .5) * .3), turn.identity(), scale.setScalar(.6 + random() * .7))); }
  dots.castShadow = true; dots.frustumCulled = false; group.add(dots);
  const twigs = new Group(), twig = new MeshStandardMaterial({ color: '#a9b98a', roughness: .9 });
  sprays.forEach(([x, y, z]) => { const line = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(x * .3, 1.6, z * .3), new Vector3(x * .75, (1.6 + y) / 2 + .12, z * .75), new Vector3(x, y, z)]), 8, .008, 5), twig); twigs.add(line); }); group.add(twigs);
  knots.group.scale.setScalar(.74); knots.group.position.y = -.84; group.add(knots.group);
  let shown = -1; const FALL = .42;
  return { group, size, count,
    /** loosen 0→1 은 매듭이 풀리는 정도, after 는 풀린 뒤 지난 시간(초). */
    pose(loosen, after) {
      const open = after > 0 ? 1 - Math.exp(-after * 1.9) * Math.cos(Math.min(after, 1.2) * 1.6) : loosen * .025, slack = after > 0 ? 1 : loosen;
      if (Math.abs(open - shown) > .0008) { shown = open; outer.spreadTo(Math.min(1.04, open)); inner.spreadTo(Math.min(1, open * .86)); }
      knots.loops.forEach(loop => { loop.scale.set(1 - .93 * slack, 1, 1 - .1 * slack); }); knots.tails.forEach((tail, i) => { tail.scale.y = 1; tail.rotation.z = (i ? -1 : 1) * .05 * slack; });
      const f = after > 0 ? clamp(after / FALL) : 0, drop = f * f, spin = after > 0 ? smooth(0, .8, after) : 0;
      knots.group.scale.setScalar(.74 * (1 + .55 * drop)); knots.group.position.y = -.84 - 2.01 * drop; knots.group.rotation.y = spin * .35;
      // 이름표는 상판에 얼굴을 위로 하고 눕는다.
      if (after > 0) { knots.tag.rotation.x = -.05 - 1.47 * drop; knots.tag.position.set(-.288, 1.668 + .86 * drop, 1.11 + .22 * drop); }
    } };
}
