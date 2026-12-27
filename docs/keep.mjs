// 롤링페이퍼를 기기에 간직하기: 그림으로, 또는 연출까지 든 HTML 파일 하나로. 모두 이 기기 안에서 만들고 어디에도 보내지 않는다.
import { forOfflineView } from './archive.mjs';
import { artOf, ribbonOf } from './art.mjs';
import { HANDS, dayText, fileName, fontOf, handOf, lookOf, wrapWords } from './core.mjs';
import { SHEETS, letters } from './scene.mjs';

export const WIDE = 1080, INK = '#1c2a36', SANS = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const TALL = 2300;
export const RODS = { wood: ['#a9743f', '#fffaee'], blossom: ['#c98a94', '#ffeef0'], sea: ['#5f8fa8', '#e6f5f9'], night: ['#3d4a72', '#33426d'] };
/** 스티커를 붙이지 않은 종이의 구석 그림. style.css 의 종이 여섯 가지와 같다. */
const CORNER = [null, 0, 4, 13, 1, null];
const signature = note => [note.teacher ? '선생님이' : note.by && `${note.by} 씀`, note.date && dayText(note.date)].filter(Boolean).join(' · ');
export const load = src => new Promise((resolve, reject) => { const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src; });

/** 화면과 같은 종이 결과 나무 축. ready 가 불러 둔다. */
let grain = null, wood = null, knob = null;
/** 칠해 둔 네모에 종이 결을 곱해 얹는다. */
export function texture(pen, x, y, w, h) { if (!grain) return; pen.save(); pen.globalCompositeOperation = 'multiply'; pen.fillStyle = pen.createPattern(grain, 'repeat'); pen.fillRect(x, y, w, h); pen.restore(); }
/** 글 하나가 차지할 크기와 줄. 줄은 화면처럼 낱말에서 나누고, 너무 긴 낱말만 자른다. */
export function measure(pen, note, width, hand) {
  const left = note.color === 0 ? 58 : 32; pen.font = fontOf(hand, 44);
  const lines = wrapWords(note.body.trim().replace(/\n{3,}/g, '\n\n'), width - left - 30, text => pen.measureText(text).width), sign = signature(note), stickers = note.stickers ?? [], corner = !stickers.length && CORNER[note.color] !== null;
  return { note, hand, left, lines, sign, stickers, corner, width, height: 30 + lines.length * 52 + (sign ? 46 : 0) + (stickers.length ? 104 : corner ? 84 : 0) + 24 };
}
export function drawNote(pen, sheet, x, y, card, index) {
  const { note, hand, left, lines, sign, stickers, corner, width, height } = card;
  const stamp = (kind, sx, sy, size) => { const cell = sheet.width / 4; pen.drawImage(sheet, (kind % 4) * cell, (kind >> 2) * cell, cell, cell, sx, sy, size, size); };
  pen.save(); pen.translate(x + width / 2, y + height / 2); pen.rotate([-.012, .009, .004][index % 3]); pen.translate(-width / 2, -height / 2);
  pen.save(); pen.shadowColor = '#5a3c1c59'; pen.shadowBlur = 22; pen.shadowOffsetY = 9; pen.fillStyle = SHEETS[note.color]; pen.fillRect(0, 0, width, height); pen.restore(); texture(pen, 0, 0, width, height);
  const sun = pen.createLinearGradient(0, 0, width, height * .6); sun.addColorStop(0, '#ffffff80'); sun.addColorStop(.45, '#ffffff00'); sun.addColorStop(1, '#5a3c1c14'); pen.fillStyle = sun; pen.fillRect(0, 0, width, height);
  if (note.color === 0) { pen.fillStyle = '#e3cf80'; for (let at = 26 + 52; at < height; at += 52) pen.fillRect(0, at, width, 2); pen.fillStyle = '#f2a3a3'; pen.fillRect(36, 0, 2, height); }
  if (note.color === 5) { pen.fillStyle = '#f3cba8'; for (let at = 26; at < height; at += 26) pen.fillRect(0, at, width, 1.5); for (let at = 13; at < width; at += 26) pen.fillRect(at, 0, 1.5, height); }
  pen.fillStyle = index % 4 === 3 ? '#a9d3f2b8' : '#f3d488c4'; pen.fillRect(width / 2 - 54, -17, 108, 34);
  pen.fillStyle = INK; pen.font = fontOf(hand, 44); pen.textAlign = 'left'; pen.textBaseline = 'middle'; lines.forEach((line, at) => pen.fillText(line, left, 30 + at * 52 + 26));
  if (sign) { pen.font = `600 25px ${SANS}`; pen.fillStyle = '#3f4a52'; pen.fillText(sign, left, 30 + lines.length * 52 + 24, width - left - 20); }
  if (stickers.length) stickers.forEach((kind, at) => stamp(kind, width - 16 - (stickers.length - at) * 98, height - 112, 96)); else if (corner) stamp(CORNER[note.color], width - 102, height - 100, 92);
  pen.restore();
}
export function drawRod(pen, y, tone) {
  if (wood && knob) { // 화면의 축과 같은 그림. 고른 색은 결을 살린 채 물들인다.
    const bar = Object.assign(document.createElement('canvas'), { width: WIDE - 84, height: 46 }), brush = bar.getContext('2d'); for (let x = 0; x < bar.width; x += 580) brush.drawImage(wood, x, 0, 580, 46);
    if (tone !== RODS.wood[0]) { brush.globalCompositeOperation = 'color'; brush.globalAlpha = .62; brush.fillStyle = tone; brush.fillRect(0, 0, bar.width, 46); }
    pen.save(); pen.shadowColor = '#5a3c1c80'; pen.shadowBlur = 18; pen.shadowOffsetX = 4; pen.shadowOffsetY = 12; pen.drawImage(bar, 42, y); pen.drawImage(knob, WIDE - 48, y - 12, 42, 70); pen.translate(48, 0); pen.scale(-1, 1); pen.drawImage(knob, 0, y - 12, 42, 70); pen.restore(); return;
  }
  pen.save(); pen.shadowColor = '#5a3c1c73'; pen.shadowBlur = 20; pen.shadowOffsetY = 12;
  for (const [x, top, w, h] of [[34, y, WIDE - 68, 46], [18, y - 8, 32, 62], [WIDE - 50, y - 8, 32, 62]]) {
    pen.fillStyle = tone; pen.beginPath(); pen.roundRect(x, top, w, h, 9); pen.fill();
    const shine = pen.createLinearGradient(0, top, 0, top + h); shine.addColorStop(0, '#ffffff59'); shine.addColorStop(.35, '#ffffff00'); shine.addColorStop(.5, '#00000000'); shine.addColorStop(1, '#0000006b');
    pen.shadowColor = 'transparent'; pen.fillStyle = shine; pen.fill(); pen.shadowColor = '#5a3c1c73';
  }
  pen.restore();
}
/** 그림에 쓸 글꼴을 모두 불러온다. */
export const ready = (heading, received, hand) => Promise.all([Promise.all(['paper', 'rod', 'knob'].map(name => load(`art/${name}.webp`))).then(all => { [grain, wood, knob] = all; }, () => {}), document.fonts.load(fontOf(hand, 44), heading + received.map(note => note.body).join('')), document.fonts.load(`600 25px ${SANS}`, '선생님이 씀 · 0123456789년월일' + received.map(note => note.by ?? '').join(''))]);
/** 휴대폰에서 읽기 좋은 폭의 그림 여러 장. 글이 많으면 장을 나눈다. */
export async function toImages({ board, who, received }) {
  const heading = who ? `${who}에게` : board.title, look = lookOf(board).look, hand = handOf(board), [rod, ground] = RODS[look] ?? RODS.wood;
  await ready(heading, received, hand);
  const sheet = await load('art/stickers.webp'), scratch = document.createElement('canvas').getContext('2d'), columns = received.length > 1 ? 2 : 1, gap = 32, room = WIDE - 180, width = columns === 2 ? (room - gap) / 2 : 640;
  scratch.font = fontOf(hand, 84); const titles = wrapWords(heading, room, text => scratch.measureText(text).width).slice(0, 3), top = 150 + titles.length * 92;
  const pages = []; let page = null;
  const open = () => { page = { cards: [], ends: Array(columns).fill(top) }; pages.push(page); };
  open();
  for (const note of received) {
    const card = measure(scratch, note, width, hand); let column = page.ends.indexOf(Math.min(...page.ends));
    if (page.cards.length && page.ends[column] + card.height > TALL) { open(); column = 0; }
    page.cards.push({ card, x: columns === 1 ? (WIDE - width) / 2 : 90 + column * (width + gap), y: page.ends[column] }); page.ends[column] += card.height + 40;
  }
  let serial = 0; const files = [];
  for (const [at, { cards, ends }] of pages.entries()) {
    const canvas = document.createElement('canvas'), height = Math.max(...ends) + 120; canvas.width = WIDE; canvas.height = height; const pen = canvas.getContext('2d');
    pen.fillStyle = '#eadfce'; pen.fillRect(0, 0, WIDE, height);
    pen.save(); pen.shadowColor = '#5a3c1c59'; pen.shadowBlur = 34; pen.shadowOffsetY = 18; pen.fillStyle = ground; pen.fillRect(60, 60, WIDE - 120, height - 120); pen.restore(); texture(pen, 60, 60, WIDE - 120, height - 120);
    const shade = pen.createLinearGradient(0, 80, 0, 130); shade.addColorStop(0, '#5a3c1c40'); shade.addColorStop(1, '#5a3c1c00'); pen.fillStyle = shade; pen.fillRect(60, 80, WIDE - 120, 50);
    pen.fillStyle = look === 'night' ? '#fff6d8' : INK; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.font = fontOf(hand, 84); titles.forEach((line, row) => pen.fillText(line, WIDE / 2, 168 + row * 92));
    for (const { card, x, y } of cards) drawNote(pen, sheet, x, y, card, serial++);
    if (pages.length > 1) { pen.font = `600 25px ${SANS}`; pen.fillStyle = look === 'night' ? '#fff6d8' : '#545d63'; pen.textAlign = 'center'; pen.fillText(`${at + 1} / ${pages.length}`, WIDE / 2, height - 92); }
    drawRod(pen, 42, rod); drawRod(pen, height - 74, rod);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png')); canvas.width = canvas.height = 0;
    if (!blob) throw new Error('no picture');
    files.push(new File([blob], fileName(board.title, who, pages.length > 1 ? ` ${at + 1}` : '', 'png'), { type: 'image/png' }));
  }
  return files;
}

const MODULES = ['keepsake.mjs', 'scene.mjs', 'art.mjs', 'core.mjs', 'sound.mjs', 'jar.mjs', 'bouquet.mjs', 'crane.mjs', 'lens.mjs', 'tree.mjs', 'night.mjs', 'vendor/three.mjs'];
const get = async path => { const answer = await fetch(path); if (!answer.ok) throw new Error(path); return answer; };
const inline = blob => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
const picture = async path => inline(await (await get(path)).blob());
/** 파일 하나로 다 되는 HTML. 스크립트가 돌지 않는 보기 창에서도 글은 그대로 보인다. */
export async function toHtml({ board, who, received }) {
  const still = artOf(lookOf(board).gift, 'sealed', ribbonOf(board.id)).getAttribute('src');
  const { hand } = lookOf(board), { file } = handOf(board);
  const [css, sources, license, cover, ...art] = await Promise.all([get('style.css').then(answer => answer.text()), Promise.all(MODULES.map(path => get(path).then(answer => answer.text()))), file ? get(`${file}-OFL.txt`).then(answer => answer.text()) : '', picture(still), ...['art/stickers.webp', 'art/wall.webp', 'art/paper.webp', 'art/rod.webp', 'art/knob.webp', ...(file ? [`${file}.woff2`] : [])].map(picture)]);
  // data: 주소의 모듈은 서로를 상대 주소로 부를 수 없다. 이름으로 부르게 바꾸고 import map 으로 잇는다.
  const imports = Object.fromEntries(await Promise.all(sources.map(async (text, at) => [MODULES[at], await inline(new Blob([text.replace(/(from |import\()'\.\/([\w/]+\.mjs)'/g, "$1'$2'")], { type: 'text/javascript' }))])));
  const [stickers, wall, fibre, rod, knob, pen] = art, style = css.replaceAll('url(art/stickers.webp)', `url(${stickers})`).replaceAll('url(art/wall.webp)', `url(${wall})`).replaceAll('url(art/paper.webp)', `url(${fibre})`).replaceAll('url(art/rod.webp)', `url(${rod})`).replaceAll('url(art/knob.webp)', `url(${knob})`).replaceAll(`url(${file}.woff2)`, `url(${pen})`).replace(/url\((?!data:)[^)]*\)/g, 'none');
  const { title } = board, safe = value => JSON.stringify(value).replace(/</g, '\\u003c'), name = document.createElement('title'); name.textContent = title;
  const top = document.createElement('div'); top.className = 'head'; const heading = document.createElement('h1'); heading.textContent = title; top.append(heading);
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'">
${name.outerHTML}
<style>${style}</style>
<script type="application/json" id="data">${safe({ ...forOfflineView(board, received), who, picture: cover })}</script>
${file ? `<script type="text/plain" id="font-license">${license.replace(/</g, '&lt;')}</script>\n` : ''}<script type="importmap">${safe({ imports })}</script>
</head><body class="saved" data-hand="${hand in HANDS ? hand : 'pen'}">
<main id="main" tabindex="-1">${top.outerHTML}${letters(who, received, false, board).outerHTML}</main>
<script type="module">import 'keepsake.mjs';</script>
</body></html>
`;
  return [new File([html], fileName(board.title, who, '', 'html'), { type: 'text/html' })];
}
export const sharable = files => { try { return navigator.canShare?.({ files }) === true; } catch { return false; } };
export function download(files) {
  files.forEach((file, at) => setTimeout(() => {
    const url = URL.createObjectURL(file), link = document.createElement('a'); link.href = url; link.download = file.name; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }, at * 350));
}
