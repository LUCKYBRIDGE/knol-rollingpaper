// 화면에 쓰는 정지 그림(docs/art/*.webp)을 유리병 장면과 같은 코드로 다시 그린다. 사진은 쓰지 않는다.
// 먼저 npm run demo 를 켜 두고: PLAYWRIGHT=<playwright 가 설치된 폴더>/package.json node scripts/stills.mjs [이름…]
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

const { chromium } = createRequire(process.env.PLAYWRIGHT)('@playwright/test'), only = process.argv.slice(2);
const P = ['#ffeb9c', '#ffc9d6', '#b9dcfa', '#cdebb8', '#d8caff', '#ffd6b3'], notes = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ paper: P[(i + from) % 6], pattern: [1, 0, 0, 0, 0, 2][(i + from) % 6] }));
const crane = (paper, x, z, spin, size = .8) => ({ paper, at: [x, .2 * size, z], turn: [0, spin, 0], size, fold: 1, wings: .75 });
const bloom = (paper, x, z, spin, size = .72) => ({ paper, at: [x, .2, z], turn: [-1.05, 0, spin], size, fold: 1, wings: .95 });
const lucky = (paper, x, y, spin, size = .4) => ({ paper, at: [x, y, .4], turn: [0, .35, Math.PI + spin], size, fold: 1, wings: .3 });
const sheet = (paper, x, z, spin, size = .8, lift = 0, pattern = 0) => ({ paper, pattern, at: [x, .012 + lift, z], turn: [-Math.PI / 2, 0, spin], size, fold: 0 });
const card = { width: 960, height: 720 }, name = '우리 반에게', side = 0;
const STILLS = {
  sealed0: { ...card, notes: notes(12), seed: 3, set: { side } }, sealed1: { ...card, notes: notes(12, 2), seed: 21, set: { side } }, sealed2: { ...card, notes: notes(12, 4), seed: 40, set: { side } },
  ...Object.fromEntries([0, 1, 2].map(k => [`open${k}`, { ...card, notes: notes(3, k * 2), seed: 9 + k * 13, set: { side: -.05, out: [1.75, .6, .35], loose: [crane(P[(k * 2 + 1) % 6], -1.75, .75, 2.5 + k * .5, .9), sheet(P[(k * 2 + 3) % 6], -1.75, -.5, .35, .95), sheet(P[(k * 2 + 5) % 6], -1.5, -.35, -.12, .95, .05)] } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`posy${k}`, { ...card, gift: 'flower', notes: notes(12, k * 2), seed: 3 + k * 18, set: { side: 0 } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`posing${k}`, { ...card, gift: 'flower', notes: notes(4, k * 2), seed: 9 + k * 13, set: { side: -.03, loose: [bloom(P[(k * 2 + 1) % 6], -1.7, .75, k), bloom(P[(k * 2 + 4) % 6], 1.6, .95, k + 2)] } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`stars${k}`, { ...card, gift: 'star', notes: notes(12, k * 2), seed: 3 + k * 18, set: { side: 0 } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`starring${k}`, { ...card, gift: 'star', notes: notes(4, k * 2), seed: 9 + k * 13, set: { side: 0, loose: [lucky(P[(k * 2 + 1) % 6], -1.5, .2, .3, .85), lucky(P[(k * 2 + 4) % 6], 1.45, .05, -.25, .7)] } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`tree${k}`, { ...card, gift: 'tree', notes: notes(12, k * 2), seed: 3 + k * 18, set: { side: 0 } }])),
  ...Object.fromEntries([0, 1, 2].map(k => [`treeing${k}`, { ...card, gift: 'tree', notes: notes(5, k * 2), seed: 9 + k * 13, set: { side: 0, loose: [{ kind: 'ball', paper: P[(k * 2 + 5) % 6], at: [-1.75, .25, .9], turn: [.3, 0, .5], size: .6, fold: 1, wings: .05 }, { kind: 'star', paper: P[(k * 2 + 2) % 6], at: [1.7, .1, 1.25], turn: [-1.2, 0, 2.8], size: .6, fold: 1, wings: .1 }] } }])),
  // 카톡 카드에 보이는 그림. 카카오가 읽어 가므로 JPG 로 둔다.
  ...Object.fromEntries(['crane', 'flower', 'star', 'tree'].flatMap(gift => [0, 1, 2].map(k => [`card/${gift}${k}`, { ...card, gift, name: '마음을 담아', notes: notes(12, k * 2), seed: 3 + k * 18, set: { side } }]))),
  empty: { ...card, notes: [], seed: 5, set: { side: -.04, out: [1.7, .6, .4], loose: [] } },
  sheets: { ...card, notes: [], set: { jar: false, side, far: .66, eye: 4.4, aim: .1, loose: [sheet(P[2], -.75, .1, .28, 1.5, .03), sheet(P[1], .65, -.2, -.2, 1.5, .08), sheet(P[0], .1, .75, .06, 1.5, .14, 1)] } },
  crane: { ...card, notes: [], set: { jar: false, side, far: .62, eye: 2.2, aim: .62, loose: [{ ...crane(P[1], .1, .3, -.5, 1.75), at: [.1, .37, .3] }, crane(P[2], -1.5, -.9, 2.2, 1.1), crane(P[0], 1.65, -1.1, .4, 1.1)] } },
  hero: { width: 2000, height: 1060, notes: notes(14), seed: 12, set: { side: .2, loose: [crane(P[1], 2.05, 1.05, 2.6, .95), crane(P[2], -1.75, .95, .4, .95), crane(P[0], -2.6, -.4, -.5, .85)] } },
  wall: { width: 1600, height: 1000, fine: .97, notes: [], set: { jar: false, lift: 1 } },
};
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all(Object.entries(STILLS).filter(([key]) => !only.length || only.includes(key)).map(async ([key, { width, height, set, ...rest }]) => {
  const page = await browser.newPage({ viewport: { width, height } }); page.on('pageerror', error => console.error(key, error.message));
  await page.goto('http://localhost:8179/mark.svg'); await page.goto('http://localhost:8179/index.html');
  const data = await page.evaluate(async ({ set, rest, name, photo }) => {
    const view = document.createElement('canvas'); view.style.cssText = 'position:fixed;inset:0;width:100%;height:100%'; document.body.replaceChildren(view);
    const scene = await (await import('/jar.mjs')).createJar(view, { name, still: true, seed: 1, ...rest, set }); scene.peek(2);
    const flat = document.createElement('canvas'); flat.width = view.width; flat.height = view.height; flat.getContext('2d').drawImage(view, 0, 0); return flat.toDataURL(photo ? 'image/jpeg' : 'image/webp', rest.fine ?? .86);
  }, { set, rest, name, photo: key.startsWith('card/') });
  await writeFile(new URL(`../docs/art/${key}.${key.startsWith('card/') ? 'jpg' : 'webp'}`, import.meta.url), Buffer.from(data.split(',')[1], 'base64')); await page.close();
}));
await browser.close();
