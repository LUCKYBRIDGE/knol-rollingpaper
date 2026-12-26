// 화면 부품에 쓰는 종이 결과 나무 축을 코드로 그린다(docs/art/paper.webp, rod.webp, knob.webp). 사진은 쓰지 않는다.
// PLAYWRIGHT=<playwright 가 설치된 폴더>/package.json node scripts/textures.mjs
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

const { chromium } = createRequire(process.env.PLAYWRIGHT)('@playwright/test'), browser = await chromium.launch({ channel: 'chromium' }), page = await browser.newPage();
const made = await page.evaluate(() => {
  const seeded = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** 이어 붙여도 티가 나지 않는 잡음. px, py 칸마다 되풀이된다. */
  const noise = seed => { const r = seeded(seed), v = Array.from({ length: 65536 }, r); return (x, y, px, py) => { px = Math.max(1, Math.round(px)); py = Math.max(1, Math.round(py)); const xi = Math.floor(x), yi = Math.floor(y), s = t => t * t * (3 - 2 * t), fx = s(x - xi), fy = s(y - yi), at = (a, b) => v[(((b % py) + py) % py * 211 + ((a % px) + px) % px) % 65536]; return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy; }; };
  const out = {};
  { // 종이 결: 거의 흰 바탕의 섬유와 옅은 얼룩. 곱하기로 겹쳐 어느 색 종이에나 얹는다.
    const S = 256, c = canvas(S, S), g = c.getContext('2d'), r = seeded(5), n = noise(9), data = g.createImageData(S, S);
    const high = (x, y) => .55 * n(x / 5.953, y / 5.953, 43, 43) + .3 * n(x / 2.977, y / 2.977, 86, 86) + .15 * n(x / 1.497, y / 1.497, 171, 171) + .9 * n(x / 32, y / 32, 8, 8);
    for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { const i = (y * S + x) * 4, slope = high(x + 1, y + 1) - high(x - 1, y - 1), v = Math.min(255, 250 - slope * 13); data.data.set([v, v - 1, v - 3, 255], i); }
    g.putImageData(data, 0, 0); g.lineCap = 'round';
    for (let i = 0; i < 95; i += 1) { const x = r() * S, y = r() * S, a = r() * 6.28, l = 5 + r() * 20, bow = (r() - .5) * 9; g.strokeStyle = r() < .5 ? `rgba(255,255,255,${.12 + r() * .25})` : `rgba(110,76,40,${.03 + r() * .08})`; g.lineWidth = .5 + r() * .6; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .5 + bow, y + dy + Math.sin(a) * l * .5 + bow, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } }
    out.paper = c.toDataURL('image/webp', .9);
  }
  /** 둥근 나무 막대. half(x) 는 그 자리의 반지름(0…1), W 가 이어진다. */
  const turned = (W, H, half, tone, seed) => {
    const c = canvas(W, H), g = c.getContext('2d'), n = noise(seed), data = g.createImageData(W, H);
    for (let x = 0; x < W; x += 1) { const rad = half(x), lean = (half(Math.min(W - 1, x + 1)) - half(Math.max(0, x - 1))) * H / 4, turn = 1 / Math.hypot(1, lean); for (let y = 0; y < H; y += 1) {
      const v = ((y + .5) / H * 2 - 1) / rad; if (Math.abs(v) >= 1) continue; const nz = Math.sqrt(1 - v * v), around = Math.asin(v) * 34;
      // 끝으로 돌아 들어간 면(turn)은 빛을 비껴 받는다. 해는 왼쪽 위 앞. 아래에는 벽에서 되비친 빛이 살짝 돈다.
      const lit = Math.max(0, -v * .74 + nz * .60) * (.25 + .75 * turn), back = Math.max(0, v * .5 - nz * .1) * .22, shine = Math.max(0, -v * .52 + nz * .85) ** 26 * .34 * turn ** 3;
      const warp = n(x / 64, around / 26, W / 64, 99) * 9, ring = Math.sin((around * .34 + warp) * 1.5) * .5 + .5, hair = n(x / 16, around * 1.7, W / 16, 199), pore = n(x / 8, around * 1.1, W / 8, 151) > .78 ? .80 : 1, grain = (.74 + .20 * ring + .22 * hair) * pore, power = .20 + .92 * lit + back, edge = Math.min(1, (1 - Math.abs(v)) * rad * H / 2);
      data.data.set([...tone.map(t => Math.min(255, 255 * Math.min(1, t * grain * power + shine) ** .4545)), 255 * edge], (y * W + x) * 4); } }
    g.putImageData(data, 0, 0); return c.toDataURL('image/webp', .86);
  };
  out.rod = turned(768, 60, () => .985, [.47, .255, .115], 3);
  // 손잡이: 목이 가늘고 끝이 둥근 선반 가공 모양.
  out.knob = turned(56, 92, x => { const t = x / 55; return t < .16 ? .66 : t < .24 ? .66 + (t - .16) * 4 : t < .78 ? .98 : .98 * Math.sqrt(Math.max(.0001, 1 - ((t - .78) / .225) ** 2)); }, [.27, .125, .052], 8);
  return out;
});
for (const [name, data] of Object.entries(made)) { const bytes = Buffer.from(data.split(',')[1], 'base64'); await writeFile(new URL(`../docs/art/${name}.webp`, import.meta.url), bytes); console.log(name, bytes.length); }
await browser.close();
