// 스티커 한 벌(docs/art/stickers.webp, 4×4)을 그린다. 색종이를 접어 오려 붙인 모습이다: 접힌 면마다 밝기가 다르고, 흰 테두리와 종이 결과 그림자가 있다.
// PLAYWRIGHT=<playwright 가 설치된 폴더>/package.json node scripts/stickers.mjs   · 순서는 docs/core.mjs 의 STICKERS 와 같다.
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';

const { chromium } = createRequire(process.env.PLAYWRIGHT)('@playwright/test');
const p = (d, fill) => `<path d="${d}" fill="${fill}"/>`, poly = (points, fill) => p(`M${points.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z`, fill);
const at = (r, a, x = 50, y = 50) => [x + r * Math.cos(a), y + r * Math.sin(a)], turn = (deg, body, x = 50, y = 50) => `<g transform="rotate(${deg} ${x} ${y})">${body}</g>`;
const shift = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`, ring = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const heart = (a, b, c) => p('M50 86 17 52C5 38 14 17 32 17 42 17 48 23 50 31Z', a) + p('M50 86 83 52C95 38 86 17 68 17 58 17 52 23 50 31Z', b) + p('M50 86 30 52 50 31 70 52Z', c);
const star = (light, dark, big = 42, small = 19) => ring(5, i => { const a = -Math.PI / 2 + i * Math.PI * .4, tip = at(big, a), l = at(small, a - Math.PI / 5), r = at(small, a + Math.PI / 5); return poly([[50, 50], l, tip], light) + poly([[50, 50], tip, r], dark); });
const leaf = (a, b) => p('M50 50C40 36 42 20 50 8Z', a) + p('M50 50C60 36 58 20 50 8Z', b);
const puff = (fill, y = 0) => p(`M22 ${74 + y}C8 ${74 + y} 6 ${55 + y} 20 ${52 + y} 20 ${36 + y} 40 ${30 + y} 48 ${41 + y} 58 ${26 + y} 80 ${34 + y} 78 ${51 + y} 95 ${52 + y} 94 ${74 + y} 79 ${74 + y}Z`, fill);
const crane = (a, b, c, d) => poly([[4, 22], [40, 58], [30, 70]], c) + poly([[40, 58], [62, 58], [50, 84], [30, 70]], b) + poly([[96, 34], [82, 26], [58, 62], [66, 70]], c) + poly([[96, 34], [82, 26], [84, 34]], d) + poly([[34, 62], [46, 12], [58, 62]], a) + poly([[46, 12], [58, 62], [68, 60]], d) + poly([[50, 84], [58, 62], [66, 70]], a);

const ART = [
  heart('#f59aa6', '#e67585', '#ee8794'),
  star('#ffd86b', '#eeb234'),
  p('M50 52C52 70 58 82 68 92L62 95C51 84 47 70 47 54Z', '#5f9a4f') + ring(4, i => turn(45 + i * 90, shift(29, 6, .42, heart('#8fce78', '#68ad57', '#7dbf69')))),
  ring(5, i => turn(i * 72, p('M50 52C32 40 32 16 45 10L50 16Z', '#ffd0dc') + p('M50 52C68 40 68 16 55 10L50 16Z', '#f8adc0'))) + ring(5, i => turn(36 + i * 72, p('M49 50 50 36 51 50Z', '#d9607c'))) + '<circle cx="50" cy="50" r="6" fill="#ffd86b"/>',
  puff('#b5d3ea', -8) + shift(4, 12, .92, puff('#f4f9fd')) + shift(4, 12, .92, p('M22 74C8 74 6 55 20 52 34 60 60 66 79 74Z', '#dcebf6')),
  ring(12, i => turn(i * 30, poly([[43, 26], [50, 6], [50, 26]], '#ffc95e') + poly([[50, 6], [57, 26], [50, 26]], '#f0a43a'))) + '<circle cx="50" cy="50" r="25" fill="#ffd976"/>' + p('M50 25A25 25 0 0 1 50 75Z', '#f8c24f'),
  ['#ee8a8a', '#f7b267', '#fbe083', '#96cf8b', '#86b9e6'].map((c, i) => p(`M${8 + i * 7} 74A${42 - i * 7} ${42 - i * 7} 0 0 1 ${92 - i * 7} 74Z`, c)).join('') + p('M43 74A7 7 0 0 1 57 74Z', '#fff') + shift(-4, 50, .4, puff('#f4f9fd')) + shift(64, 50, .4, puff('#dcebf6')),
  p('M62 10C30 12 16 36 24 60 32 84 62 94 82 78 60 78 46 62 46 44 46 28 52 16 62 10Z', '#ffe08a') + p('M24 60C32 84 62 94 82 78 60 78 46 62 46 44Z', '#eebc4c') + shift(56, 14, .4, star('#fff0b8', '#ffd86b')),
  crane('#a9d2f3', '#7fb4df', '#c7e2f7', '#6a9fcd'),
  p('M32 30H68V38C80 44 82 50 82 58V84Q82 92 74 92H26Q18 92 18 84V58C18 50 20 44 32 38Z', '#d7ecec') + p('M50 30H68V38C80 44 82 50 82 58V84Q82 92 74 92H50Z', '#c0dedf') + poly([[33, 12], [67, 12], [64, 30], [36, 30]], '#d3a673') + poly([[50, 12], [67, 12], [64, 30], [50, 30]], '#b98851') + p('M29 32H71V39H29Z', '#a67c48') + shift(22, 58, .3, crane('#f8adc0', '#ee8794', '#ffd0dc', '#e67585')) + shift(49, 56, .3, crane('#ffd86b', '#eeb234', '#ffe9a8', '#e0a02c')) + shift(36, 44, .26, crane('#b9a3ea', '#9c84d6', '#d5c8f5', '#8a70c8')),
  poly([[94, 12], [6, 46], [36, 58]], '#fdfaf2') + poly([[94, 12], [36, 58], [44, 88]], '#b9cfe0') + poly([[94, 12], [44, 88], [54, 64]], '#8fb0c9') + poly([[94, 12], [54, 64], [78, 78]], '#e8eff4'),
  p('M10 26H90V80H10Z', '#f6e3c0') + poly([[10, 80], [50, 48], [90, 80]], '#ecd2a2') + poly([[10, 26], [90, 26], [50, 60]], '#fff1d6') + poly([[50, 26], [90, 26], [50, 60]], '#f3dcb2') + shift(37, 42, .27, heart('#ee7f8e', '#d8596b', '#e56c7c')),
  ring(2, i => `<g transform="${i ? 'translate(100 0) scale(-1 1)' : ''}">` + p('M49 50C40 18 14 10 8 24 4 40 22 54 49 54Z', i ? '#a78be0' : '#c3aef0') + p('M49 50 8 24C4 40 22 54 49 54Z', i ? '#8f72cd' : '#ab92e4') + p('M49 54C28 54 18 68 24 80 34 92 48 76 50 58Z', i ? '#f1a35f' : '#ffc48b') + '</g>') + p('M47 34H53L52 78 50 82 48 78Z', '#5b4a72') + p('M49 36C46 26 42 22 37 20M51 36C54 26 58 22 63 20" stroke="#5b4a72" stroke-width="2.6" stroke-linecap="round', 'none'),
  p('M47 94C46 66 50 40 58 12L61 13C54 40 51 66 52 94Z', '#6d9a55') + [[50, 78, -62, .7], [50, 74, 58, .74], [52, 54, -56, .62], [53, 50, 56, .64], [55, 34, -46, .5], [57, 30, 50, .5], [59, 20, 8, .42]].map(([x, y, a, s]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s}) translate(-50 -50)">${leaf('#a9d596', '#7db868')}</g>`).join(''),
  '<circle cx="50" cy="50" r="41" fill="#fbfaf6"/>' + p('M50 9A41 41 0 0 1 50 91Z', '#e9e8e2') + poly(Array.from({ length: 5 }, (_, i) => at(15, -Math.PI / 2 + i * Math.PI * .4)), '#3d4d5a') + ring(5, i => { const a = -Math.PI / 2 + i * Math.PI * .4, [x, y] = at(15, a), [u, v] = at(29, a); return p(`M${x} ${y}L${u} ${v}" stroke="#3d4d5a" stroke-width="2.4`, 'none') + poly([at(28, a), at(35, a - .28), at(41, a - .24), at(41, a + .24), at(35, a + .28)], '#4b5d6b') + p(`M${at(35, a + .28).join(' ')}L${at(32, a + .63).join(' ')}L${at(35, a + .98).join(' ')}" stroke="#3d4d5a" stroke-width="2.4`, 'none'); }),
  p('M14 44H86V90H14Z', '#8ec5e8') + p('M50 44H86V90H50Z', '#6eabd4') + p('M9 32H91V48H9Z', '#a8d5f0') + p('M50 32H91V48H50Z', '#86bce0') + p('M43 32H57V90H43Z', '#ffd86b') + p('M50 32H57V90H50Z', '#eeb234') + p('M50 32C36 8 16 8 18 20 20 30 36 32 50 32Z', '#ffd86b') + p('M50 32C64 8 84 8 82 20 80 30 64 32 50 32Z', '#eeb234') + '<circle cx="50" cy="31" r="6" fill="#ffe7a3"/>',
];
const CELL = 200, cells = ART.map((body, i) => `<g transform="translate(${(i % 4) * CELL + 22} ${Math.floor(i / 4) * CELL + 20}) scale(1.56)"><g filter="url(#drop)"><g filter="url(#rim)">${body}</g></g><g filter="url(#paper)">${body}</g></g>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL * 4}" height="${CELL * 4}"><defs>
<filter id="rim" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6"/><feGaussianBlur stdDeviation="1"/><feComponentTransfer result="a"><feFuncA type="linear" slope="9" intercept="-4"/></feComponentTransfer><feFlood flood-color="#fffdf7"/><feComposite in2="a" operator="in"/></filter>
<filter id="drop" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".5" dy=".6" stdDeviation=".5" flood-color="#5a3c1c" flood-opacity=".38"/><feDropShadow dx="1.6" dy="2.6" stdDeviation="2.2" flood-color="#5a3c1c" flood-opacity=".26"/></filter>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".32 .5" numOctaves="4" seed="4" result="n"/><feDiffuseLighting in="n" surfaceScale=".75" diffuseConstant="1.12" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>${cells}</svg>`;
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: CELL * 4, height: CELL * 4 } });
await page.setContent(`<style>*{margin:0;background:none}</style>${svg}`); const png = await page.screenshot({ omitBackground: true });
const data = await page.evaluate(async url => { const image = new Image(); image.src = url; await image.decode(); const c = document.createElement('canvas'); c.width = image.width; c.height = image.height; c.getContext('2d').drawImage(image, 0, 0); return c.toDataURL('image/webp', .9); }, `data:image/png;base64,${png.toString('base64')}`);
await writeFile(new URL('../docs/art/stickers.webp', import.meta.url), Buffer.from(data.split(',')[1], 'base64')); await browser.close();
