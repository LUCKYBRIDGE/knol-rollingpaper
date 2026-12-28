// 글 종이를 그리고 연출로 여는 부분. 사이트와 저장한 HTML 파일(keep.mjs)이 함께 쓴다. 서버도 로그인도 모른다.
import { artOf, ribbonOf } from './art.mjs';
import { STICKERS, dayText, handOf, lookOf } from './core.mjs';
import { play, setSound, soundOn } from './sound.mjs';

export const main = document.getElementById('main');

export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== 'list' && key !== 'form') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false));
  return node;
}
export const button = (text, onclick, kind = '') => h('button', { type: 'button', className: `btn ${kind}`, onclick }, text);
/** 다시 그리면 누른 단추가 사라질 수 있다. 그때는 초점을 본문으로 옮겨 키보드로 이어 갈 수 있게 한다. */
export function show(...content) {
  leaveJar();
  const had = main.contains(document.activeElement);
  main.replaceChildren(...content.flat(Infinity).filter(Boolean));
  if (had) main.focus({ preventScroll: true });
}

/** 붙인 스티커. 글을 가리지 않게 글 아래 자리에 놓는다. */
export const sticker = kind => h('i', { className: 'st', style: `--x:${kind % 4};--y:${kind >> 2}` });
export const stuck = note => note.stickers?.length > 0 && h('span', { className: 'stuck', role: 'img', 'aria-label': `스티커: ${note.stickers.map(kind => STICKERS[kind]).join(', ')}` }, note.stickers.map(sticker));
export const paper = (note, ...extra) => h('article', { className: `note c${note.color} ${note.stickers?.length ? 'has' : ''}` }, h('p', { className: 'words' }, note.body), ...extra, stuck(note));
/** 익명 롤링페이퍼에서는 선생님 글에만 이름이 붙는다. by 는 이름을 공개할 때만 서버가 준다. */
export const signed = note => (note.teacher || note.by || note.date) && h('p', { className: 'meta' }, [(note.teacher ? '선생님이' : note.by && `${note.by} 씀`), note.date && dayText(note.date)].filter(Boolean).join(' · '));
/** 위아래가 말린 긴 종이. 소개, 받은 글, 인쇄가 같은 모양을 쓴다. */
export const scroll = (title, notes, className = '') => h('div', { className: `scroll ${className}` }, h('div', { className: 'rod' }), h('div', { className: 'sheet' }, h('div', { className: 'inside' }, h('p', { className: 'to' }, title), h('div', { className: 'notes wall' }, notes))), h('div', { className: 'rod' }));

/** 유리병 연출. 화면이 바뀌면 멈춘다. 3D를 못 쓰거나 움직임을 줄인 기기에서는 병 없이 바로 펼친다. */
let jar = null;
export const PAPERS = ['#ffeb9c', '#ffc9d6', '#b9dcfa', '#cdebb8', '#d8caff', '#ffd6b3'], PATTERN = [1, 0, 0, 0, 0, 2], RIBBON = ['#e0525c', '#3f86c4', '#4f9a45', '#7d62c4', '#e07a2f'];
/** style.css 의 --c0…--c5 와 같다. 그림으로 저장할 때 쓴다. */
export const SHEETS = ['#fff4bd', '#ffe1e8', '#d8edfd', '#e2f4d6', '#eae2ff', '#ffe8d3'];
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export function leaveJar() { const old = jar; jar = null; old?.leave(); }
/** 이 종이에 고른 글씨체를 화면 전체(글쓰기 창과 인쇄까지)에 쓴다. 종이가 없으면 손글씨로 돌아간다. */
export const dress = board => { document.body.dataset.hand = lookOf(board).hand; };
export const letters = (who, received, unroll, board, extra = () => null) => scroll(who ? `${who}에게` : board.title, received.map(note => paper(note, signed(note), extra(note))), `look-${lookOf(board).look} ${unroll ? 'unroll' : ''}`);
/** 글 종이가 화면에 놓인 자리(px)와 기울기. */
export const placeOf = node => { const box = node.getBoundingClientRect(), angle = parseFloat(new DOMMatrix(getComputedStyle(node).transform).b) || 0; return { x: box.left + box.width / 2, y: box.top + box.height / 2, w: node.offsetWidth, h: node.offsetHeight, turn: angle }; };
/** 연출마다 다른 말. */
export const TALES = {
  crane: { full: count => `글 ${count}개가 종이학으로 접혀 있어요.`, hint: ' 마개를 위로 끌어 뽑아 보세요.', open: '병 열어 보기', again: '병 다시 보기', preview: '병 여는 장면 보기', each: '학생이 저마다 병을 열어 볼 수 있어요.', tip: ' 쓴 글은 종이학으로 접혀 병에 담겨요.', saved: '종이학으로 접어 병에 담았어요.', wait: '공개되는 날 여기에 병이 나타나요.' },
  flower: { full: count => `글 ${count}개가 종이꽃으로 접혀 꽃다발이 됐어요.`, hint: ' 끈을 아래로 당겨 풀어 보세요.', open: '꽃다발 풀기', again: '꽃다발 다시 보기', preview: '꽃다발 푸는 장면 보기', each: '학생이 저마다 꽃다발을 풀어 볼 수 있어요.', tip: ' 쓴 글은 종이꽃으로 접혀 꽃다발이 돼요.', saved: '종이꽃으로 접어 꽃다발에 꽂았어요.', wait: '공개되는 날 여기에 꽃다발이 나타나요.' },
  star: { full: count => `편지 ${count}장이 밤하늘의 종이별로 접혀 있어요.`, hint: ' 가장 밝은 별을 아래로 끌어 보세요.', open: '별 내려 보기', again: '별 다시 보기', preview: '별 내려오는 장면 보기', each: '학생이 저마다 별을 내려 볼 수 있어요.', tip: ' 쓴 글은 종이별로 접혀 밤하늘에 떠요.', saved: '종이별로 접어 밤하늘에 띄웠어요.', wait: '공개되는 날 여기에 별이 떠요.' },
  tree: { full: count => `편지 ${count}장이 트리 장식으로 접혀 있어요.`, hint: ' 꼭대기 별을 아래로 당겨 보세요.', open: '장식 펼쳐 보기', again: '트리 다시 보기', preview: '트리 장식 펼치는 장면 보기', each: '학생이 저마다 트리 장식을 펼쳐 볼 수 있어요.', tip: ' 쓴 글은 종이 장식으로 접혀 트리에 걸려요.', saved: '종이 장식으로 접어 트리에 걸었어요.', wait: '공개되는 날 여기에 트리가 나타나요.' },
};
export const taleOf = board => TALES[lookOf(board).gift] ?? TALES.crane;
/** 꼬리표에 들어갈 만큼만. */
const short = text => [...text].length > 12 ? `${[...text].slice(0, 11).join('')}…` : text;
/** 연출이 화면에 떠 있는가. */
export const playing = () => jar !== null;
/**
 * who 가 없으면 받는 이 대신 제목을 쓴다(가족 롤링페이퍼). exit() 는 위쪽의 돌아가기, after(펼치기) 는 병을 연 뒤의 화면을 그린다.
 * again 이면 펼쳐진 글이 화면에 있는 채로 시작한다. 종이가 하나씩 꽃(별)으로 접혀 꽃다발(별자리)이 된 뒤에 닫힌 화면이 된다.
 */
export function gift(given, again = false) {
  const { id, title, who, received, exit, after, board, seen = () => {}, picture: still = () => artOf(lookOf(board).gift, 'sealed', ribbonOf(id)) } = given, to = who ? `${who}에게 온 ` : '';
  const style = lookOf(board).gift, tale = taleOf(board), down = style !== 'crane', sky = on => document.body.classList.toggle('sky', on && (style === 'star' || style === 'tree'));
  const grips = { cork: h('div', { className: 'grip cork', 'aria-hidden': 'true' }), body: h('div', { className: 'grip', 'aria-hidden': 'true' }) };
  const view = h('canvas', { className: 'jar', 'aria-hidden': 'true' }), mine = { scene: null, playing: false, leave() { document.body.classList.remove('with-jar', 'jar-open', 'sky'); main.classList.remove('landing'); mine.skip?.remove(); grips.cork.remove(); grips.body.remove(); mine.scene?.stop(); view.remove(); } };
  const plain = () => { leaveJar(); seen(); after(true); main.focus({ preventScroll: true }); };
  const start = (pulled = false) => {
    if (!mine.scene || calm()) return plain();
    if (mine.playing) return;
    mine.playing = true; seen(); grips.cork.remove(); grips.body.remove(); document.body.classList.add('jar-open');
    mine.skip = button('건너뛰기', plain, 'skip-jar'); document.body.append(mine.skip); mine.skip.focus({ preventScroll: true });
    let papers = [];
    mine.scene.open({
      onFail: plain,
      onPage() { jar = null; after(true); jar = mine; sky(false); scrollTo(0, 0); main.classList.add('landing'); papers = [...main.querySelectorAll('.wall>.note')]; },
      targets: () => papers.map(placeOf),
      onLand: index => papers[index]?.classList.add('here'),
      onDone() { main.querySelector('.unroll')?.classList.remove('unroll'); const had = document.activeElement === mine.skip; leaveJar(); if (had) main.focus({ preventScroll: true }); },
    }, pulled);
  };
  const open = button(tale.open, () => start(), 'primary big');
  // 마개를 위로 끌면(꽃다발은 끈을, 밤하늘과 트리는 별을 아래로 당기면) 버티다 풀린다. 단추로도 똑같이 열린다.
  let from = null; const reach = event => (down ? event.clientY - from : from - event.clientY) / Math.max(60, grips.cork.offsetHeight * .9);
  grips.cork.onpointerdown = event => { from = event.clientY; grips.cork.setPointerCapture(event.pointerId); };
  grips.cork.onpointermove = event => { if (from === null || !mine.scene) return; const far = reach(event); if (far >= 1) { from = null; start(true); } else mine.scene.pull(Math.max(0, far) ** .8); };
  grips.cork.onpointerup = grips.cork.onpointercancel = () => { from = null; mine.scene?.pull(0); };
  grips.body.onclick = () => mine.scene?.nudge();
  const sound = button('', () => { setSound(!soundOn()); name(); }, 'sound'), name = () => { sound.textContent = soundOn() ? '소리 끄기' : '소리 켜기'; }; name();
  const picture = h('div', { className: 'stage' }), lead = h('p', { className: 'lead' }, `${to}${tale.full(received.length)}${tale.hint}`);
  /** 3D 대신 미리 그려 둔 병을 놓는다. 단추는 그대로 족자를 펼친다. */
  const flat = () => { if (jar !== mine) return; if (folding) return gift(given); mine.scene?.stop(); mine.scene = null; view.remove(); grips.cork.remove(); grips.body.remove(); sound.remove(); document.body.classList.remove('with-jar', 'sky'); picture.replaceChildren(still()); lead.textContent = `${to}${tale.full(received.length)}`; };
  if (calm()) { sound.remove(); lead.textContent = `${to}${tale.full(received.length)}`; }
  const closed = [exit?.(), h('section', { className: 'gift' }, h('h1', {}, title), lead, picture, h('div', { className: 'actions' }, open, !calm() && sound))].filter(Boolean), hold = () => { if (!calm()) document.body.append(grips.body, grips.cork); };
  const papers = again && down && !calm() ? [...main.querySelectorAll('.wall>.note')] : []; let folding = papers.length > 0 && papers.length === received.length, room = null;
  if (folding) { // 닫힌 화면에서 꽃다발(별자리)이 놓일 자리를 미리 재 둔다. 그래야 접히는 동안 화면이 튀지 않는다.
    const page = [...main.childNodes], top = scrollY, focused = document.activeElement; main.querySelector('.unroll')?.classList.remove('unroll'); leaveJar();
    document.body.classList.add('with-jar'); main.replaceChildren(...closed); scrollTo(0, 0); room = picture.getBoundingClientRect(); main.replaceChildren(...page); document.body.classList.remove('with-jar'); scrollTo(0, top); focused?.focus({ preventScroll: true });
  } else { show(...closed); hold(); document.body.classList.add('with-jar'); sky(true); }
  jar = mine; document.body.prepend(view);
  const fold = scene => {
    mine.skip = button('건너뛰기', () => scene.settle(), 'skip-jar'); document.body.append(mine.skip); mine.skip.focus({ preventScroll: true });
    papers.forEach(node => node.classList.add('here')); main.classList.add('landing'); document.body.classList.add('with-jar', 'jar-open');
    scene.gather({
      onFail: () => gift(given), targets: () => papers.map(placeOf),
      onFade: index => papers[index].classList.add('fold'), onLift: index => papers[index].classList.remove('here', 'fold'),
      onPage() { jar = null; show(...closed); jar = mine; sky(true); main.classList.remove('landing'); scrollTo(0, 0); },
      onDone() { folding = false; const had = document.activeElement === mine.skip; mine.skip.remove(); document.body.classList.remove('jar-open'); hold(); if (had) open.focus({ preventScroll: true }); },
    });
  };
  import('./jar.mjs').then(module => jar === mine && module.createJar(view, { gift: style, hand: handOf(board), notes: received.map(note => ({ paper: PAPERS[note.color], pattern: PATTERN[note.color] })), name: who ? `${who}에게` : short(title), ribbon: RIBBON[ribbonOf(id)], still: calm(), grips: calm() ? null : grips, onSound: play, seed: ribbonOf(id) * 97 + received.length, onSlow: flat, space: () => picture.isConnected ? picture.getBoundingClientRect() : room }))
    .then(scene => { if (!scene) return; if (jar !== mine) return scene.stop(); mine.scene = scene; if (folding) fold(scene); view.classList.add('ready'); })
    .catch(flat);
}
