import { call, setPerson, storyOrigin } from './api.mjs';
import { art, artOf, ribbonOf } from './art.mjs';
import { openLogin } from './knol-login.mjs';
import { play, setSound, soundOn } from './sound.mjs';
import { ADVICE, COLORS, FEW, GIFTS, LENGTHS, LOOKS, ORDERS, FLAGS, OCCASIONS, STATUS, STICKERS, STICKER_MAX, KINDS, SAMPLE, THEMES, asGiven, batches, concerns, concernsOf, countsFor, dayOf, dayText, fromLocalInput, label, lengthOf, lookOf, messageOf, needCare, needsLogin, phase, pickFriend, pickPrompts, themeOf, toLocalInput } from './core.mjs';

const main = document.getElementById('main'), notice = document.getElementById('notice'), account = document.getElementById('account');
let me = null, shown = null, turn = 0;
/** 받을 학생을 고를 때 쓰는 우리 반 명단. 서버가 줄 때만 받는 방식을 고를 수 있다. */
let roster = null;
/** 선생님 화면에서만 쓰는 보기 상태. 교실 TV 에 띄울 수 있어 쓴 사람은 늘 가린 채로 시작한다. */
const look = { tab: 'now', student: null, writers: false };

function h(tag, props = {}, ...children) {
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
const button = (text, onclick, kind = '') => h('button', { type: 'button', className: `btn ${kind}`, onclick }, text);
let quiet = 0;
const say = text => { clearTimeout(quiet); notice.textContent = text; if (text) quiet = setTimeout(() => { notice.textContent = ''; }, 7000); };
/** 다시 그리면 누른 단추가 사라질 수 있다. 그때는 초점을 본문으로 옮겨 키보드로 이어 갈 수 있게 한다. */
function show(...content) {
  leaveJar();
  const had = main.contains(document.activeElement);
  main.replaceChildren(...content.flat(Infinity).filter(Boolean));
  if (had) main.focus({ preventScroll: true });
}
async function busy(target, work) {
  if (target.disabled) return;
  target.disabled = true;
  try { await work(); } catch (error) { say(messageOf(error)); if (needsLogin(error)) await start(); }
  finally { target.disabled = false; }
}
const act = (text, work, kind) => button(text, event => busy(event.currentTarget, work), kind);
const login = onDone => openLogin({ story: storyOrigin(), from: 'rolling', onClose: changed => { if (changed) onDone(); } });

function dialog(title, ...content) {
  const box = h('dialog', { className: 'dialog', 'aria-label': title }, h('h2', {}, title), ...content);
  box.addEventListener('close', () => box.remove());
  document.body.append(box); box.showModal();
  return box;
}
function ask(title, text, yes, work, extra = null) {
  const error = h('p', { className: 'error', role: 'alert' });
  const box = dialog(title, h('p', {}, text), extra, error, h('div', { className: 'actions' }, button('취소', () => box.close()),
    button(yes, async event => {
      const target = event.currentTarget; target.disabled = true;
      try { await work(); box.close(); } catch (problem) { error.textContent = messageOf(problem); target.disabled = false; }
    }, 'danger')));
}

// ── 시작과 이동 ─────────────────────────────
async function start() {
  if (guestToken()) return visit();
  const mine = ++turn;
  try {
    const session = await call('/session');
    if (mine !== turn) return;
    me = session.signedIn ? session : null;
    setPerson(me?.personId ?? '');
    account.hidden = !me;
    account.textContent = me ? (me.role === 'student' ? label(me) : me.name || '선생님') : '';
    account.setAttribute('aria-label', `${account.textContent} 계정`);
    if (!me) return welcome(session.member === true);
    await route();
  } catch (error) { if (mine === turn) broken(error, start); }
}
function broken(error, again) {
  if (needsLogin(error)) { say(messageOf(error)); return start(); }
  show(h('section', { className: 'blank' }, art('crane'), h('h1', {}, '열지 못했어요'), h('p', {}, messageOf(error)), button('다시 열기', () => again(), 'primary'), h('a', { href: '#/' }, '처음으로')));
}
const guestToken = () => /^#\/g\/([A-Za-z0-9_-]{22})$/.exec(location.hash)?.[1] ?? null;
const boardId = () => /^#\/b\/([a-f0-9-]{36})$/.exec(location.hash)?.[1] ?? null;
async function route() {
  if (guestToken()) return visit();
  if (!me) return start();
  const mine = ++turn, id = boardId();
  if (shown?.board.id !== id) { shown = null; Object.assign(look, { tab: 'now', student: null, writers: false }); show(h('p', { className: 'loading' }, '여는 중이에요.')); }
  try {
    const data = await call(id ? `/boards/${id}` : '/boards');
    if (mine !== turn) return;
    if (id) drawBoard(data); else drawHome(data);
  } catch (error) { if (mine === turn) broken(error, route); }
}
/** 로그인 없이 링크로 들어온 사람. 이번에 보낸 글만 이 화면에서 기억한다. */
let sent = new Map(), sentFor = '', visitor = '';
async function visit() {
  const mine = ++turn, token = guestToken(); if (sentFor !== token) { sent = new Map(); sentFor = token; }
  try { const data = await call(`/guest/${token}`); if (mine === turn) guestBoard(data); } catch (error) { if (mine === turn) broken(error, visit); }
}
/** 반 전체가 하나인 종이는 공개되면 로그인 없이 온 사람도 같은 연출로 열어 본다. 한 사람에게 온 글은 링크로 볼 수 없다. */
function guestBoard(data, unroll = false) {
  shown = { ...data, guest: true, students: data.students.map(student => ({ ...student, note: sent.get(student.id) ?? null })) }; account.hidden = true;
  const { board, students, received } = shown, whole = label(students[0] ?? { number: 0, name: '우리 반' }), token = sentFor, has = board.open && received?.length > 0;
  const scene = again => gift({ id: token, board, title: board.title, who: whole, received, exit: null, seen: () => remember(token), after: unroll => guestBoard(data, unroll) }, again);
  if (has && !opened(token)) return scene();
  const closed = board.open ? '글쓰기가 끝났어요. 함께해 주셔서 고마워요.' : board.locked ? '지금은 쓰기를 잠시 멈췄어요. 조금 뒤에 다시 들어와 주세요.' : '';
  show(h('div', { className: 'head with-pic' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance), has && h('div', { className: 'actions' }, button(taleOf(board).again, () => scene(true)))), artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(sentFor), 'jarpic')),
    h('p', { className: 'tip' }, closed || h('b', {}, board.named ? '적은 이름이 받는 사람에게 보여요.' : '적은 이름은 선생님만 볼 수 있어요.'), !closed && ' 보낸 글은 고칠 수 없고, 선생님이 확인한 뒤 전해져요.'),
    !closed && h('ul', { className: 'friends' }, students.map(student => h('li', {}, h('button', { type: 'button', className: student.note ? `friend done c${student.note.color}` : 'friend', disabled: !!student.note, onclick: () => write(null, student, null, false) }, h('strong', {}, label(student)), student.note && h('span', { className: 'peek' }, student.note.body), h('span', { className: 'state' }, student.note ? '보냈어요' : '글 쓰기'))))),
    has && letters(whole, received, unroll, board));
}
function drawBoard(data) { shown = data; if (data.teaches) teacherBoard(data); else studentBoard(data); }
/** 바뀐 결과를 받아 그린다. 그 사이 다른 화면으로 갔으면 그리지 않는다. */
async function change(id, action, body) {
  if (shown?.guest) { const data = await call(`/guest/${guestToken()}${action}`, body); sent.set(body.to, { ...body, status: 'waiting' }); visitor = body.name; guestBoard(data); return data; }
  const data = await call(`/boards/${id}${action}`, body);
  if (boardId() === id) { turn += 1; drawBoard(data); }
  return data;
}

const SAMPLES = [['내가 넘어졌을 때 보건실까지 같이 가 줘서 고마워.', 1, [0, 12]], ['너는 모르는 걸 끝까지 설명해 주는 친구야!', 0], ['같이 줄넘기 연습해서 즐거웠어', 3, [2, 14]], ['네 그림 볼 때마다 기분이 좋아져.', 4], ['내년에도 같이 축구하자!', 2], ['발표할 때 웃어 줘서 용기가 났어.', 5, [8]]];
const STEPS = [['sheets', '종이에 써요', '친구가 한 일을 떠올리며 써요. 친구에게는 누가 썼는지 보이지 않아요.'], ['crane', '종이학, 종이꽃, 종이별이 돼요', '선생님이 확인한 글은 유리병과 꽃다발에 담기거나, 밤하늘의 별이나 트리 장식이 돼요.'], ['sealed', '약속한 날 열어요', '접힌 종이가 날아와 한 장의 롤링페이퍼로 펼쳐져요.']];
function welcome(member) {
  show(h('section', { className: 'hero' }, h('div', { className: 'pitch' }, h('h1', {}, '우리 반이 함께 쓰는', h('br'), '마음 한 장'),
    h('p', { className: 'lead' }, '고마웠던 일, 친구가 잘하는 것. 직접 말하기 쑥스러웠던 말을 종이에 모아 한꺼번에 전해요.'),
    member && h('p', { className: 'tip' }, '지금은 일반 계정이에요. 롤링페이퍼는 선생님과 학급 학생만 쓸 수 있어요.'),
    button(member ? '선생님 등록하기' : '놀퀴즈 아이디로 로그인', () => login(start), 'dark big'),
    h('p', { className: 'small' }, '학생은 선생님이 알려 준 학급 코드, 번호, 비밀번호로 들어와요.'))),
  h('ol', { className: 'steps' }, STEPS.map(([picture, title, text]) => h('li', {}, art(picture), h('h2', {}, title), h('p', {}, text)))),
  h('section', { className: 'demo' }, h('h2', {}, '이렇게 모여요'), scroll('하늘이에게', SAMPLES.map(([body, color, stickers]) => paper({ body, color, stickers })))));
}

// ── 목록 ─────────────────────────────
function drawHome({ boards, teaches, className, students }) {
  shown = null; roster = students ?? null;
  const detail = board => {
    if (teaches) return board.waiting ? h('span', { className: 'todo' }, `확인할 글 ${board.waiting}개`) : h('span', { className: 'small' }, `모인 글 ${board.notes}개`);
    if (board.open) return h('span', { className: 'todo' }, '펼쳐 보기');
    return board.returned ? h('span', { className: 'todo' }, `다시 쓸 글 ${board.returned}개`) : h('span', { className: 'small' }, `내가 쓴 글 ${board.written}개`);
  };
  show(h('div', { className: 'head' }, h('div', {}, h('p', { className: 'small' }, className), h('h1', {}, '우리 반 롤링페이퍼')), teaches && boards.length > 0 && button('새 롤링페이퍼', () => settings(null), 'primary')),
    boards.length ? h('ul', { className: 'boards' }, boards.map(board => h('li', {}, h('a', { href: `#/b/${board.id}` },
      artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(board.id)), h('span', { className: 'info' }, h('span', { className: 'badges' }, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), board.kind && board.kind !== 'each' && h('span', { className: 'badge kind' }, KINDS[board.kind][0])), h('strong', {}, board.title), detail(board))))))
      : h('section', { className: 'blank' }, art('empty'), h('h2', {}, '아직 롤링페이퍼가 없어요'), h('p', {}, teaches ? '하나를 만들면 우리 반 학생 모두의 종이가 한 번에 생겨요.' : '선생님이 만들면 여기에 나타나요.'), teaches && button('새 롤링페이퍼', () => settings(null), 'primary big')));
}
function settings(board) {
  const title = h('input', { id: 'f-title', maxLength: 40, required: true, value: board?.title ?? '', placeholder: '예: 5학년 1반, 고마웠어' });
  const guidance = h('textarea', { id: 'f-guide', maxLength: 200, rows: 3, value: board?.guidance ?? '', placeholder: '예: 친구가 한 행동을 떠올리며 써 주세요.' });
  const opens = h('input', { id: 'f-open', type: 'datetime-local', value: toLocalInput(board?.opensAt ?? null) });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, board ? '저장' : '만들기'), choose = !board && roster?.length > 0;
  let kind = 'each'; const targets = new Set(), id = board?.id ?? crypto.randomUUID();
  const able = board ? shown.stickers === true : choose, begun = board && shown.notes.some(note => note.from !== null);
  const toggle = (name, text, on, off = false) => { const input = h('input', { type: 'checkbox', role: 'switch', checked: on, disabled: off }); return { input, row: h('label', {}, h('b', {}, name), input, h('span', { className: 'small' }, text)) }; };
  const auto = toggle('자동 승인', '학생이 쓴 글을 바로 통과시켜요. 거친 말이 보이는 글과 로그인 없이 쓴 글은 그래도 선생님이 확인해요.', board?.auto === true);
  const named = toggle('쓴 사람 이름 보여 주기', begun && !board.named ? '이름을 숨긴다고 알고 쓴 글이 있어 이제 켤 수 없어요.' : '끄면 친구에게는 익명이에요. 선생님은 언제나 볼 수 있어요. 켜면 쓰기 전에 학생에게 알려요.', board?.named === true, begun && !board.named);
  const guest = toggle('로그인 없이도 쓰기', '링크를 아는 사람은 누구나 쓸 수 있고, 받는 학생의 번호와 이름을 볼 수 있어요. 반 전체가 하나인 종이는 공개되면 읽을 수도 있어요. 끄면 링크가 바로 닫혀요.', !!board?.link);
  const style = lookOf(board), gifts = giftPicker(style.gift), dates = toggle('쓴 날짜 보여 주기', '날짜만 보이고 시각은 보이지 않아요. 글마다 따로 바꿀 수도 있어요.', style.dates), decorate = toggle('스티커 쓰기', '끄면 글만 쓸 수 있어요.', style.decorate);
  const select = (id, name, list, value) => { const box = h('select', { id }, list.map(([key, text]) => h('option', { value: key, selected: key === value }, text))); return { box, row: h('div', {}, h('label', { htmlFor: id }, name), box) }; };
  const order = select('f-order', '글을 놓는 차례', Object.entries(ORDERS), style.order), length = select('f-length', '한 글의 길이', LENGTHS.map(size => [size, `${size}자까지`]), style.length);
  let rod = style.look; const looks = h('fieldset', { className: 'looks' }, h('legend', {}, '글을 붙이는 족자'), Object.entries(LOOKS).map(([key, name]) => h('label', { className: `look-${key}` }, h('input', { type: 'radio', name: 'look', value: key, checked: key === rod, onchange: () => { rod = key; } }), h('i', { 'aria-hidden': 'true' }), h('span', {}, name))));
  const who = h('fieldset', { className: 'who', hidden: true }, h('legend', {}, '누가 받나요?'), (roster ?? []).map(student => h('label', {}, h('input', { type: 'checkbox', onchange: event => { if (event.target.checked) targets.add(student.id); else targets.delete(student.id); } }), h('span', {}, label(student)))));
  const kinds = h('fieldset', { className: 'kinds' }, h('legend', {}, '어떻게 쓸까요?'), Object.entries(KINDS).map(([key, [name, text]]) => h('label', {}, h('input', { type: 'radio', name: 'kind', value: key, checked: key === kind, onchange: () => pickKind(key) }), h('b', {}, name), h('span', { className: 'small' }, text))));
  function pickKind(key) { kind = key; kinds.querySelector(`[value=${key}]`).checked = true; who.hidden = key !== 'some'; }
  const form = h('form', { onsubmit: async event => {
    event.preventDefault(); if (save.disabled) return;
    if (!title.value.trim()) { error.textContent = '제목을 써 주세요.'; title.focus(); return; }
    if (choose && kind === 'some' && !targets.size) { error.textContent = '받을 학생을 한 명 이상 골라 주세요.'; return; }
    save.disabled = true; error.textContent = '';
    const input = { title: title.value, guidance: guidance.value, opensAt: fromLocalInput(opens.value), ...(able ? { auto: auto.input.checked, named: named.input.checked, guest: guest.input.checked, options: { gift: gifts.value, dates: dates.input.checked, look: rod, order: order.box.value, decorate: decorate.input.checked, length: Number(length.box.value) } } : {}) };
    try {
      if (board) await change(id, '/update', input); else { await call('/boards', { id, ...input, ...(choose ? { kind, targets: kind === 'some' ? [...targets] : [] } : {}) }); location.hash = `#/b/${id}`; }
      box.close(); say(board ? '저장했어요.' : '만들었어요. 학생이 로그인하면 바로 보여요.');
    } catch (problem) { error.textContent = messageOf(problem); save.disabled = false; }
  } }, h('div', { className: 'starters', role: 'group', 'aria-label': '어떤 날인가요' }, h('p', {}, '어떤 날인가요? 고르면 제목과 안내를 채워 드려요.'), OCCASIONS.filter(day => choose || day.kind === 'each').map(day => h('button', { type: 'button', onclick: () => { title.value = day.title; guidance.value = day.guidance; if (choose) pickKind(day.kind); } }, day.name))),
  choose && kinds, choose && who, h('label', { htmlFor: 'f-title' }, '제목'), title, h('label', { htmlFor: 'f-guide' }, '학생에게 보일 안내 (선택)'), guidance,
  h('label', { htmlFor: 'f-open' }, '공개할 날과 시각 (선택)'), opens, h('p', { className: 'small' }, '그때까지 학생은 받은 글을 볼 수 없어요. 비워 두면 선생님이 직접 열어요.'),
  able && gifts.row, able && h('div', { className: 'switches' }, auto.row, named.row, dates.row, guest.row),
  able && h('details', { className: 'how more' }, h('summary', {}, '더 꾸미기: 족자, 차례, 길이, 스티커'), looks, order.row, length.row, h('div', { className: 'switches' }, decorate.row)),
  error, h('div', { className: 'actions' }, button('취소', () => box.close()), save));
  const box = dialog(board ? '롤링페이퍼 설정' : '새 롤링페이퍼', form); title.focus();
}

const back = () => h('a', { className: 'back', href: '#/' }, '← 목록');
/** 붙인 스티커. 글을 가리지 않게 글 아래 자리에 놓는다. */
const sticker = kind => h('i', { className: 'st', style: `--x:${kind % 4};--y:${kind >> 2}` });
const stuck = note => note.stickers?.length > 0 && h('span', { className: 'stuck', role: 'img', 'aria-label': `스티커: ${note.stickers.map(kind => STICKERS[kind]).join(', ')}` }, note.stickers.map(sticker));
const paper = (note, ...extra) => h('article', { className: `note c${note.color} ${note.stickers?.length ? 'has' : ''}` }, h('p', { className: 'words' }, note.body), ...extra, stuck(note));
/** 익명 롤링페이퍼에서는 선생님 글에만 이름이 붙는다. by 는 이름을 공개할 때만 서버가 준다. */
const signed = note => (note.teacher || note.by || note.date) && h('p', { className: 'meta' }, [(note.teacher ? '선생님이' : note.by && `${note.by} 씀`), note.date && dayText(note.date)].filter(Boolean).join(' · '));
/** 위아래가 말린 긴 종이. 소개, 받은 글, 인쇄가 같은 모양을 쓴다. */
const scroll = (title, notes, className = '') => h('div', { className: `scroll ${className}` }, h('div', { className: 'rod' }), h('div', { className: 'sheet' }, h('div', { className: 'inside' }, h('p', { className: 'to' }, title), h('div', { className: 'notes wall' }, notes))), h('div', { className: 'rod' }));

// ── 선생님 ─────────────────────────────
function teacherBoard(data) {
  // people 은 받는 이(학생마다, 고른 학생, 또는 우리 반 하나), students 는 쓰는 이다.
  const { board, students, notes } = data, people = data.recipients ?? students, shared = board.kind === 'class', id = board.id, waiting = notes.filter(note => note.status === 'waiting'), counts = countsFor([...new Map([...students, ...people].map(one => [one.id, one])).values()], notes), given = counts.filter(one => people.some(to => to.id === one.id)), writing = counts.filter(one => students.some(from => from.id === one.id));
  const flagged = new Map(notes.filter(note => note.status !== 'returned').map(note => [note, concernsOf(note, notes)]).filter(([, found]) => found.length));
  const nameOf = new Map(counts.map(one => [one.id, label(one)])), redraw = () => teacherBoard(shown);
  const review = async (status, list) => {
    let skipped = 0;
    for (const part of batches(list)) skipped += (await change(id, '/review', { status, notes: part.map(({ id, revision }) => ({ id, revision })) })).skipped;
    say(skipped ? `그 사이 학생이 고친 글 ${skipped}개는 그대로 두었어요. 다시 읽어 주세요.` : status === 'approved' ? '확인했어요.' : '학생에게 돌려보냈어요.');
  };
  const writer = note => note.guest ? `${note.guest} 씀 (로그인 없이)` : note.from === null ? '선생님이 씀' : look.writers ? `${nameOf.get(note.from) ?? '알 수 없음'} 씀` : null;
  const card = note => h('article', { className: 'review' }, paper(note), h('footer', {}, flagged.has(note) && h('p', { className: 'flags' }, flagged.get(note).map(key => h('span', { className: key }, FLAGS[key]))), h('p', { className: 'meta' }, `${nameOf.get(note.to)}에게`, writer(note) && ` · ${writer(note)}`, note.updatedAt && ` · ${dayText(dayOf(note.updatedAt))}`, note.status !== 'approved' && ` · ${note.status === 'returned' ? '돌려보냄' : '확인 전'}`),
    board.options && h('label', { className: 'check date' }, h('input', { type: 'checkbox', checked: note.showDate ?? board.options.dates, onchange: async event => { const box = event.target, on = box.checked; box.disabled = true; try { await change(id, '/date', { note: note.id, shown: on === board.options.dates ? null : on }); say(on ? '이 글의 쓴 날짜를 보여 줘요.' : '이 글의 쓴 날짜를 숨겨요.'); } catch (problem) { box.checked = !on; box.disabled = false; say(messageOf(problem)); } } }), '쓴 날짜 보이기'),
    (note.from !== null || note.guest) && h('div', { className: 'actions' }, note.status !== 'returned' && act(board.open ? '숨기기' : '돌려보내기', () => review('returned', [note])), note.status !== 'approved' && act('확인', () => review('approved', [note]), 'primary'))));
  const tab = (key, text) => h('button', { type: 'button', className: 'tab', 'aria-pressed': String(look.tab === key), onclick: () => { look.tab = key; look.student = null; redraw(); } }, text);
  const writers = h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: look.writers, onchange: event => { look.writers = event.target.checked; redraw(); } }), '쓴 사람 보기');
  const chosen = given.find(student => student.id === (shared ? 'class' : look.student));
  const odd = waiting.filter(note => flagged.has(note)), fine = waiting.filter(note => !flagged.has(note)), care = shared ? [] : needCare(given, students.length), silent = writing.filter(student => !student.written);
  const invite = link => { const url = `${location.origin}${location.pathname}#/g/${link}`, box = h('input', { readOnly: true, value: url, 'aria-label': '초대 링크', onfocus: event => event.target.select() });
    return h('section', { className: 'panel' }, h('h2', {}, '로그인 없이 쓰는 링크'), h('p', { className: 'small' }, '이 링크로 쓴 글은 언제나 선생님 확인을 거쳐요. 닫으려면 설정에서 꺼 주세요.'), h('div', { className: 'share' }, box, button('복사', async () => { try { await navigator.clipboard.writeText(url); say('링크를 복사했어요.'); } catch { box.select(); say('링크를 골라 두었어요. 복사해 주세요.'); } }))); };
  const go = (tab, student = null) => { Object.assign(look, { tab, student }); redraw(); scrollTo(0, 0); };
  let body;
  if (look.tab === 'now') {
    const next = board.open ? ['공개했어요', `${taleOf(board).each} 인쇄해 두면 오래 간직할 수 있어요.`, button('모두 인쇄', () => printPapers(data, people), 'primary')]
      : waiting.length ? [`읽을 글이 ${waiting.length}개 있어요`, odd.length ? `그중 ${odd.length}개는 먼저 살펴보면 좋아요.` : '읽고 확인한 글만 학생에게 전해져요.', button('글 읽으러 가기', () => go('check'), 'primary')]
      : !notes.length ? ['학생이 쓰기를 기다리고 있어요', '학생이 놀퀴즈 아이디로 로그인하면 바로 쓸 수 있어요. 아래 수업 안내를 참고해 주세요.', null]
      : care.length ? [`글이 적은 학생이 ${care.length}명 있어요`, '공개하기 전에 선생님이 한마디 써 주거나, 친구들에게 써 달라고 말해 주세요.', button('학생별로 보기', () => go('people'), 'primary')]
      : ['공개할 준비가 됐어요', '모두가 글을 받았고 확인도 마쳤어요.', null];
    const names = (list, empty) => list.length ? h('ul', { className: 'names' }, list.map(student => h('li', {}, people.some(to => to.id === student.id) ? h('button', { type: 'button', onclick: () => go('people', student.id) }, label(student)) : h('span', {}, label(student))))) : h('p', { className: 'small' }, empty);
    const tile = (count, text, tab) => h('li', {}, h('button', { type: 'button', onclick: () => go(tab) }, h('b', {}, String(count)), h('span', {}, text)));
    body = [h('section', { className: 'next' }, notes.length || board.open ? artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(id)) : art('empty'), h('div', {}, h('p', { className: 'small' }, '다음 할 일'), h('h2', {}, next[0]), h('p', {}, next[1]), next[2])),
      h('ul', { className: 'tiles' }, tile(notes.length, '모인 글', 'people'), tile(waiting.length, '확인할 글', 'check'), tile(odd.length, '먼저 살펴볼 글', 'check'), tile(students.length - silent.length, `쓴 학생 (모두 ${students.length}명)`, 'people')),
      h('div', { className: 'two' }, h('section', { className: 'panel' }, h('h2', {}, `아직 안 쓴 학생 ${silent.length}명`), names(silent, '모두 한 번 이상 썼어요.')),
        !shared && h('section', { className: 'panel' }, h('h2', {}, `글이 적은 학생 ${care.length}명`), h('p', { className: 'small' }, `받은 글이 ${FEW}개보다 적어요. 선생님에게만 보여요.`), names(care, '모두 넉넉히 받았어요.'))),
      board.link && !board.open && invite(board.link),
      h('details', { className: 'panel' }, h('summary', {}, '수업에서 이렇게 해 보세요 (약 30분)'), h('ol', { className: 'lesson' }, h('li', {}, h('b', {}, '떠올리기 5분'), ' 짝과 함께 올해 고마웠던 일을 하나씩 말해 보게 해 주세요.'), h('li', {}, h('b', {}, '본보기 보기 5분'), ' “고마워, 잘 지내”와 “줄넘기 연습할 때 숫자를 세 줘서 고마웠어”를 견주어 보게 해 주세요.'), h('li', {}, h('b', {}, '쓰기 15분'), ' 번호가 가까운 친구 세 명부터 쓰고, 그다음은 “누구에게 쓸지 골라 줘”를 쓰게 해 주세요. 받는 글이 고르게 모여요.'), h('li', {}, h('b', {}, '살펴보기 5분'), ' 글이 적은 학생에게 선생님이 먼저 한마디 써 주세요.')))];
  } else if (look.tab === 'check') body = waiting.length ? [h('div', { className: 'bar' }, h('p', {}, '읽고 확인한 글만 공개돼요.', odd.length > 0 && ' 먼저 살펴볼 글을 위에 모았어요.'), fine.length > 0 && act(odd.length ? `나머지 ${fine.length}개 모두 확인` : `${fine.length}개 모두 확인`, () => review('approved', fine), 'primary')),
      odd.length > 0 && h('section', { className: 'care' }, h('h2', {}, `먼저 살펴볼 글 ${odd.length}개`), h('p', { className: 'small' }, '자동으로 찾은 것이라 틀릴 수 있어요. 괜찮으면 그대로 확인해 주세요.'), h('div', { className: 'notes' }, odd.map(card))), h('div', { className: 'notes' }, fine.map(card))].filter(Boolean)
    : [h('div', { className: 'blank' }, notes.length ? artOf(lookOf(board).gift, 'open', ribbonOf(id)) : art('empty'), h('p', {}, notes.length ? '확인할 글을 모두 읽었어요.' : '아직 학생이 쓴 글이 없어요. 학생이 로그인하면 바로 쓸 수 있어요.'))];
  else if (chosen) {
    const got = notes.filter(note => note.to === chosen.id), own = got.find(note => note.from === null && !note.guest), ready = got.filter(note => note.status === 'approved');
    body = [h('div', { className: 'bar' }, h('h2', {}, `${label(chosen)}의 종이`), h('div', { className: 'actions' }, !shared && button('학생 목록', () => { look.student = null; redraw(); }), data.stickers && !shared && students.some(one => one.id === chosen.id) && !board.open && act(data.blocked?.includes(chosen.id) ? '쓰기 제한 풀기' : '쓰기 제한', async () => { const on = !data.blocked?.includes(chosen.id); await change(id, '/block', { to: chosen.id, blocked: on }); say(on ? `${label(chosen)}의 쓰기를 제한했어요.` : '다시 쓸 수 있어요.'); }), ready.length > 0 && button(taleOf(board).preview, () => preview(chosen, ready)), button('이 종이 인쇄', () => printPapers(data, [chosen])), button(own ? '내 글 고치기' : '선생님도 쓰기', () => write(id, chosen, own ?? null, true), 'primary'))),
      got.length ? h('div', { className: 'notes' }, got.map(card)) : h('div', { className: 'blank' }, art('empty'), h('p', {}, '아직 받은 글이 없어요. 선생님이 먼저 한마디 써 주세요.'))];
  } else {
    const rest = given.filter(student => !care.includes(student));
    const person = student => h('li', {}, h('button', { type: 'button', className: 'person', onclick: () => { look.student = student.id; redraw(); } }, h('strong', {}, label(student), data.blocked?.includes(student.id) && ' · 쓰기 제한'),
      h('span', { className: 'chips', 'aria-hidden': 'true' }, notes.filter(note => note.to === student.id && note.status !== 'returned').slice(0, 24).map(note => h('i', { className: `c${note.color}` }))),
      h('span', { className: 'small' }, shared ? `모인 글 ${student.received}` : `받은 글 ${student.received} · 쓴 글 ${student.written}`)));
    body = [care.length > 0 && h('section', { className: 'care' }, h('h2', {}, `글이 적은 학생 ${care.length}명`), h('p', { className: 'small' }, `받은 글이 ${FEW}개보다 적어요. 이 안내는 선생님에게만 보여요.`), h('ul', { className: 'people' }, care.map(person))),
      rest.length > 0 && h('section', {}, care.length > 0 && h('h2', {}, '다른 학생'), h('ul', { className: 'people' }, rest.map(person)))];
  }
  /** 학생이 볼 장면을 선생님도 그대로 본다. */
  const preview = (student, list) => {
    const received = asGiven(list, board).map(note => ({ ...note, teacher: note.from === null && !note.guest, by: board.named ? note.guest ?? nameOf.get(note.from) : null })), exit = () => button('← 선생님 화면으로', redraw, 'leave');
    const scene = again => gift({ id, board, title: board.title, who: label(student), received, exit, after: unroll => show(exit(), h('div', { className: 'head' }, h('h1', {}, board.title), h('div', { className: 'actions' }, button(taleOf(board).again, () => scene(true)))), letters(label(student), received, unroll, board)) }, again);
    scene();
  };
  show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badges' }, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), board.kind && board.kind !== 'each' && h('span', { className: 'badge kind' }, board.kind === 'some' ? `${people.map(label).join(', ')}에게` : KINDS.class[0])), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance)),
    h('div', { className: 'actions' }, act('새로 고침', () => route()), button('설정', () => settings(board)), button('모두 인쇄', () => printPapers(data, people)),
      data.stickers && !board.open && act(board.locked ? '쓰기 다시 열기' : '쓰기 멈추기', async () => { await change(id, '/lock', { locked: !board.locked }); say(board.locked ? '다시 쓸 수 있어요.' : '학생은 이제 읽기만 할 수 있어요.'); }),
      board.open ? act('공개 멈추기', () => change(id, '/update', { title: board.title, guidance: board.guidance, opensAt: null }))
        : button('지금 공개', () => { const pick = board.options && giftPicker(board.options.gift); ask('지금 공개할까요?', waiting.length ? `아직 확인하지 않은 글 ${waiting.length}개는 보이지 않아요. 공개하면 학생은 더 쓸 수 없어요.` : '학생이 자기가 받은 글을 볼 수 있어요. 공개하면 더 쓸 수 없어요.', '공개', () => change(id, '/open', pick ? { options: { gift: pick.value } } : {}), pick?.row); }, 'primary'))),
    students.length ? null : h('p', { className: 'tip' }, '학급에 학생이 없어요. 놀스토리의 학생 화면에서 학생을 먼저 만들어 주세요. ', h('a', { href: `${storyOrigin()}/teacher?tab=students` }, '학생 만들러 가기')),
    h('div', { className: 'bar tabs' }, h('div', { role: 'group', 'aria-label': '보기' }, tab('now', '한눈에'), tab('check', `확인할 글 ${waiting.length}`), tab('people', shared ? '우리 반 종이' : `학생별 ${people.length}`)), writers), ...body,
    h('p', { className: 'end' }, button('롤링페이퍼 지우기', () => ask('이 롤링페이퍼를 지울까요?', `글 ${notes.length}개가 함께 지워지고 되돌릴 수 없어요. 간직하려면 먼저 인쇄해 주세요.`, '지우기', async () => { await call(`/boards/${id}/delete`, {}); location.hash = '#/'; say('지웠어요.'); }), 'quiet')));
}
function printPapers(data, students) {
  const names = new Map(data.students.map(student => [student.id, label(student)]));
  const sheets = students.map(student => ({ student, notes: data.notes.filter(note => note.to === student.id && note.status === 'approved') })).filter(sheet => sheet.notes.length);
  if (!sheets.length) { say('확인한 글이 아직 없어 인쇄할 것이 없어요.'); return; }
  print(sheets.map(({ student, notes }) => ({ title: data.board.title, who: label(student), notes: asGiven(notes, data.board).map(note => ({ ...note, teacher: note.from === null && !note.guest, by: data.board.named ? note.guest ?? names.get(note.from) : null })) })));
}
/** 익명이면 쓴 사람은 인쇄물에도 없다. 화면과 같은 차례로 놓는다. 선생님이 고르지 않으면 무작위 id 순이라 순서로 짐작할 수 없다. */
function print(sheets) {
  document.getElementById('print')?.remove();
  const area = h('div', { id: 'print' }, sheets.map(sheet => h('section', { className: `page ${sheet.notes.length <= 8 ? 'few' : ''}` }, h('header', {}, h('p', { className: 'to' }, `${sheet.who}에게`), h('h1', {}, sheet.title)),
    h('div', { className: 'notes' }, sheet.notes.map(note => paper(note, signed(note)))))));
  document.body.append(area);
  addEventListener('afterprint', () => area.remove(), { once: true });
  window.print();
}

// ── 학생 ─────────────────────────────
const opened = id => { try { return sessionStorage.getItem(`opened-${me?.personId ?? 'guest'}-${id}`) === '1'; } catch { return false; } };
const remember = id => { try { sessionStorage.setItem(`opened-${me?.personId ?? 'guest'}-${id}`, '1'); } catch { /* 저장을 막은 브라우저에서는 매번 펼친다. */ } };
/** 유리병 연출. 화면이 바뀌면 멈춘다. 3D를 못 쓰거나 움직임을 줄인 기기에서는 병 없이 바로 펼친다. */
let jar = null;
const PAPERS = ['#ffeb9c', '#ffc9d6', '#b9dcfa', '#cdebb8', '#d8caff', '#ffd6b3'], PATTERN = [1, 0, 0, 0, 0, 2], RIBBON = ['#e0525c', '#3f86c4', '#4f9a45', '#7d62c4', '#e07a2f'];
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function leaveJar() { const old = jar; jar = null; old?.leave(); }
const letters = (who, received, unroll, board) => scroll(`${who}에게`, received.map(note => paper(note, signed(note))), `look-${lookOf(board).look} ${unroll ? 'unroll' : ''}`);
/** 글 종이가 화면에 놓인 자리(px)와 기울기. */
const placeOf = node => { const box = node.getBoundingClientRect(), angle = parseFloat(new DOMMatrix(getComputedStyle(node).transform).b) || 0; return { x: box.left + box.width / 2, y: box.top + box.height / 2, w: node.offsetWidth, h: node.offsetHeight, turn: angle }; };
/** 연출마다 다른 말. */
const TALES = {
  crane: { full: count => `글 ${count}개가 종이학으로 접혀 있어요.`, hint: ' 마개를 위로 끌어 뽑아 보세요.', open: '병 열어 보기', again: '병 다시 보기', preview: '병 여는 장면 보기', each: '학생이 저마다 병을 열어 볼 수 있어요.', tip: ' 쓴 글은 종이학으로 접혀 병에 담겨요.', saved: '종이학으로 접어 병에 담았어요.', wait: '공개되는 날 여기에 병이 나타나요.' },
  flower: { full: count => `글 ${count}개가 종이꽃으로 접혀 꽃다발이 됐어요.`, hint: ' 끈을 아래로 당겨 풀어 보세요.', open: '꽃다발 풀기', again: '꽃다발 다시 보기', preview: '꽃다발 푸는 장면 보기', each: '학생이 저마다 꽃다발을 풀어 볼 수 있어요.', tip: ' 쓴 글은 종이꽃으로 접혀 꽃다발이 돼요.', saved: '종이꽃으로 접어 꽃다발에 꽂았어요.', wait: '공개되는 날 여기에 꽃다발이 나타나요.' },
  star: { full: count => `글 ${count}개가 밤하늘의 별이 됐어요.`, hint: ' 가장 밝은 별을 아래로 끌어 보세요.', open: '별 내려 보기', again: '별 다시 보기', preview: '별 내려오는 장면 보기', each: '학생이 저마다 별을 내려 볼 수 있어요.', tip: ' 쓴 글은 종이별로 접혀 밤하늘에 떠요.', saved: '종이별로 접어 밤하늘에 띄웠어요.', wait: '공개되는 날 여기에 별이 떠요.' },
  tree: { full: count => `글 ${count}개가 크리스마스 트리의 장식이 됐어요.`, hint: ' 꼭대기 별을 아래로 당겨 보세요.', open: '장식 펼쳐 보기', again: '트리 다시 보기', preview: '트리 장식 펼치는 장면 보기', each: '학생이 저마다 트리 장식을 펼쳐 볼 수 있어요.', tip: ' 쓴 글은 종이 장식으로 접혀 트리에 걸려요.', saved: '종이 장식으로 접어 트리에 걸었어요.', wait: '공개되는 날 여기에 트리가 나타나요.' },
};
const taleOf = board => TALES[lookOf(board).gift] ?? TALES.crane;
const giftPicker = chosen => { const pick = { value: chosen }; pick.row = h('fieldset', { className: 'gifts' }, h('legend', {}, '어떤 모습으로 전할까요?'), Object.entries(GIFTS).map(([key, [name, text]]) => h('label', {}, h('input', { type: 'radio', name: 'gift', value: key, checked: key === chosen, onchange: () => { pick.value = key; } }), artOf(key, 'sealed', 0), h('b', {}, name), h('span', { className: 'small' }, text)))); return pick; };
/**
 * exit() 는 위쪽의 돌아가기, after(펼치기) 는 병을 연 뒤의 화면을 그린다.
 * again 이면 펼쳐진 글이 화면에 있는 채로 시작한다. 종이가 하나씩 꽃(별)으로 접혀 꽃다발(별자리)이 된 뒤에 닫힌 화면이 된다.
 */
function gift(given, again = false) {
  const { id, title, who, received, exit, after, board, seen = () => {} } = given;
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
  const picture = h('div', { className: 'stage' }), lead = h('p', { className: 'lead' }, `${who}에게 온 ${tale.full(received.length)}${tale.hint}`);
  /** 3D 대신 미리 그려 둔 병을 놓는다. 단추는 그대로 족자를 펼친다. */
  const flat = () => { if (jar !== mine) return; if (folding) return gift(given); mine.scene?.stop(); mine.scene = null; view.remove(); grips.cork.remove(); grips.body.remove(); sound.remove(); document.body.classList.remove('with-jar', 'sky'); picture.replaceChildren(artOf(style, 'sealed', ribbonOf(id))); lead.textContent = `${who}에게 온 ${tale.full(received.length)}`; };
  if (calm()) { sound.remove(); lead.textContent = `${who}에게 온 ${tale.full(received.length)}`; }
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
  import('./jar.mjs').then(module => jar === mine && module.createJar(view, { gift: style, notes: received.map(note => ({ paper: PAPERS[note.color], pattern: PATTERN[note.color] })), name: `${who}에게`, ribbon: RIBBON[ribbonOf(id)], still: calm(), grips: calm() ? null : grips, onSound: play, seed: ribbonOf(id) * 97 + received.length, onSlow: flat, space: () => picture.isConnected ? picture.getBoundingClientRect() : room }))
    .then(scene => { if (!scene) return; if (jar !== mine) return scene.stop(); mine.scene = scene; if (folding) fold(scene); view.classList.add('ready'); })
    .catch(flat);
}
function studentBoard({ board, me: self, students, received }, unroll = false) {
  const jarOf = again => gift({ id: board.id, board, title: board.title, who: label(whose), received, exit: back, seen: () => remember(board.id), after: unroll => studentBoard(shown, unroll) }, again);
  const mine = students.filter(student => student.note), written = mine.length, shared = board.kind === 'class', whose = shared ? students[0] ?? { number: 0, name: '우리 반' } : self;
  if (board.open) {
    if (received.length && !opened(board.id)) return jarOf();
    return show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badge open' }, '공개됨'), h('h1', {}, board.title)), received.length > 0 && h('div', { className: 'actions' }, button(taleOf(board).again, () => jarOf(true)), button('인쇄', () => print([{ title: board.title, who: label(whose), notes: received }])))),
      received.length ? letters(label(whose), received, unroll, board)
        : h('div', { className: 'blank' }, art('empty'), h('p', {}, board.kind === 'some' ? '고른 친구에게 전해지는 롤링페이퍼예요. 내가 쓴 글은 잘 전해졌어요.' : '아직 열린 글이 없어요. 선생님께 말씀드려 주세요.')),
      written > 0 && h('details', {}, h('summary', {}, `내가 쓴 글 ${written}개`), h('div', { className: 'notes' }, mine.map(student => paper(student.note, h('p', { className: 'meta' }, `${label(student)}에게`))))));
  }
  const closed = board.locked ? '선생님이 쓰기를 잠시 멈췄어요. 다시 열리면 이어서 쓸 수 있어요.' : board.blocked ? '지금은 글을 쓸 수 없어요. 선생님께 여쭤보세요.' : '';
  const returned = mine.filter(student => student.note.status === 'returned').length;
  show(back(), h('div', { className: 'head with-pic' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance)), artOf(lookOf(board).gift, 'open', ribbonOf(board.id), 'jarpic')),
    h('p', { className: 'tip' }, h('b', {}, board.named ? '이 롤링페이퍼는 친구에게 내 이름이 보여요.' : '친구에게는 누가 썼는지 보이지 않아요.'), board.named ? '' : ' 담임 선생님은 누가 썼는지 볼 수 있어요.', lookOf(board).dates && ' 쓴 날짜도 함께 보여요.', taleOf(board).tip),
    closed && h('p', { className: 'tip stop' }, closed),
    students.length > 0 && h('div', { className: 'bar' }, h('div', { className: 'progress' }, h('h2', {}, shared ? (written ? '우리 반 종이에 글을 붙였어요!' : '우리 반 종이에 글을 하나 붙여 주세요') : written && written === students.length ? '모두에게 썼어요!' : `${students.length}명 중 ${written}명에게 썼어요`), h('progress', { max: students.length || 1, value: written, 'aria-label': '쓴 친구' }), returned > 0 && h('p', { className: 'error' }, `다시 써야 할 글이 ${returned}개 있어요.`)),
      !closed && students.length > 1 && written < students.length && button('누구에게 쓸지 골라 줘', () => { const friend = pickFriend(shown.students); if (friend) write(board.id, friend, null, false); })),
    students.length ? h('ul', { className: 'friends' }, students.map(student => h('li', {}, h('button', { type: 'button', className: student.note ? `friend done c${student.note.color}` : 'friend', disabled: !!closed, onclick: () => write(board.id, student, student.note, false) },
      h('strong', {}, label(student)), student.note && h('span', { className: 'peek', 'aria-hidden': 'true' }, student.note.body), h('span', { className: `state ${student.note?.status ?? ''}` }, student.note ? STATUS[student.note.status] : closed ? '아직 안 씀' : '글 쓰기')))))
      : h('div', { className: 'blank' }, art('empty'), h('p', {}, board.kind === 'some' ? `친구들이 글을 쓰고 있어요. ${taleOf(board).wait}` : '아직 글을 쓸 친구가 없어요.')));
}

function write(id, to, note, teaches) {
  let color = note?.color ?? 0, saved = note?.body ?? '';
  const first = color, style = lookOf(shown.board), most = teaches ? 500 : style.length, decorates = shown.stickers === true && style.decorate, others = teaches ? [] : shown.students.filter(student => student.id !== to.id && student.note).map(student => student.note.body);
  let picked = [...note?.stickers ?? []], agreed = null; const begun = picked.join();
  const folding = teaches || calm() ? null : import('./fold.mjs').catch(() => null);
  const area = h('textarea', { id: 'f-body', rows: 7, value: saved, placeholder: '여기에 써 주세요', oninput: () => { count(); nudge.hidden = true; } }), left = h('span', { className: 'small' });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, note ? '고쳐서 저장' : '저장');
  const count = () => { const size = lengthOf(area.value); left.textContent = `${size} / ${most}`; left.classList.toggle('over', size > most); };
  const fail = problem => {
    error.replaceChildren(messageOf(problem));
    // 쓰던 글을 둔 채 다시 로그인한다. 다른 사람이 들어오면 글을 버리고 처음부터 연다.
    if (needsLogin(problem)) error.append(' ', button('다시 로그인', () => login(async () => {
      try { const session = await call('/session'); if (session.signedIn && session.personId === me.personId) error.textContent = '다시 로그인했어요. 저장을 눌러 주세요.'; else location.reload(); } catch (again) { error.textContent = messageOf(again); }
    })));
  };
  const send = async (target, action, body, text) => {
    if (target.disabled) return;
    target.disabled = true; error.textContent = '';
    try {
      const from = sheet.getBoundingClientRect(); await change(id, action, body); saved = area.value; box.keep = () => false; box.close(); say(text);
      if (action === '/note') (await folding)?.foldAway(from, { paper: PAPERS[color], pattern: PATTERN[color], gift: style.gift }, () => main.querySelector('.jarpic')?.getBoundingClientRect(), () => main.querySelector('.jarpic')?.classList.add('got'));
    } catch (problem) { fail(problem); } finally { target.disabled = false; }
  };
  const strip = h('div', { className: 'stuck' }), sheet = h('div', { className: 'note' }, area, strip), nudge = h('div', { className: 'nudge', role: 'status', hidden: true });
  /** 종이 색과 붙인 스티커를 그린다. 붙인 스티커를 누르면 떼어진다. */
  function dress() {
    sheet.className = `note page-of c${color} ${picked.length ? 'has' : ''}`; error.textContent = '';
    strip.replaceChildren(...picked.map((kind, index) => h('button', { type: 'button', 'aria-label': `${STICKERS[kind]} 떼기`, title: '누르면 떼어져요', onclick: () => { picked.splice(index, 1); dress(); area.focus(); } }, sticker(kind))));
  }
  /** 빈칸을 골라 두어 바로 덮어 쓰게 한다. */
  function fillBlank(from) { const at = area.value.indexOf('__', from); area.focus(); if (at < 0) return; let end = at; while (area.value[end] === '_') end += 1; area.setSelectionRange(at, end); }
  const signer = shown.guest && h('input', { id: 'f-name', maxLength: 20, required: true, value: visitor, autocomplete: 'name', placeholder: '예: 3번 엄마, 옆 반 친구' });
  // 참고 문구는 읽기만 한다. 누르면 글에 붙는 단추로 만들지 않는다.
  let theme = to.id === 'class' ? 'class' : themeOf(shown.board), offered = [];
  const examples = h('ul', { 'aria-live': 'polite' }), suggest = () => { offered = pickPrompts(offered, Math.random, THEMES[theme][2]); examples.replaceChildren(...offered.map(text => h('li', {}, text))); };
  const topics = theme !== 'class' && h('select', { 'aria-label': '어떤 상황의 참고 문구를 볼까요', onchange: event => { theme = event.currentTarget.value; suggest(); } }, Object.entries(THEMES).filter(([key]) => key !== 'class').map(([key, [name]]) => h('option', { value: key, selected: key === theme }, name)));
  const ideas = h('div', { className: 'ideas', role: 'group', 'aria-label': '참고 문구' }, h('div', { className: 'top' }, h('p', {}, '이런 이야기를 써 볼 수 있어요'), topics), examples, button('다른 문구 보기', suggest), h('p', { className: 'small' }, '읽어 보고, 이 친구와 정말 있었던 일을 써 주세요.'));
  const guide = h('details', { className: 'how' }, h('summary', {}, '마음이 전해지는 글 쓰는 법'), h('ol', {}, h('li', {}, h('b', {}, '언제'), ' 있었던 일인지 떠올려요.'), h('li', {}, '친구가 ', h('b', {}, '무엇을 했는지'), ' 써요.'), h('li', {}, '그때 ', h('b', {}, '내 마음'), '이 어땠는지 더해요.')),
    h('p', {}, h('span', { className: 'small' }, '아쉬운 글'), h('br'), '고마워. 앞으로도 친하게 지내자.'), h('p', {}, h('span', { className: 'small' }, '마음이 전해지는 글'), h('br'), SAMPLE));
  const form = h('form', { onsubmit: event => {
    event.preventDefault();
    const size = lengthOf(area.value);
    if (!size || size > most) { error.textContent = size ? `${most}자까지 쓸 수 있어요. ${size - most}자를 줄여 주세요.` : '글을 써 주세요.'; area.focus(); return; }
    if (signer && !signer.value.trim()) { error.textContent = '이름을 적어 주세요.'; signer.focus(); return; }
    if (area.value.includes('__')) { error.textContent = '빈칸(____)을 네 이야기로 채워 주세요.'; fillBlank(0); return; }
    const found = teaches ? [] : concerns(area.value, others);
    if (found.length && agreed !== area.value) {
      nudge.hidden = false; nudge.replaceChildren(h('p', {}, ADVICE[found[0]]), h('div', { className: 'actions' }, button('이대로 저장', () => { agreed = area.value; form.requestSubmit(); }), button('더 써 볼게요', () => { nudge.hidden = true; area.focus(); }, 'primary')));
      nudge.scrollIntoView({ block: 'nearest' }); nudge.querySelector('.primary').focus(); return;
    }
    void send(save, '/note', { to: to.id, body: area.value, color, ...(decorates ? { stickers: picked } : {}), ...(signer ? { name: signer.value.trim() } : {}) }, teaches ? '저장했어요.' : `${TALES[style.gift].saved} 선생님이 확인하면 전해져요.`);
  } }, note?.status === 'returned' && h('p', { className: 'tip' }, '선생님이 다시 써 달라고 했어요. 친구가 읽고 기분 좋을 말로 고쳐 보세요.'),
  signer && h('label', { htmlFor: 'f-name' }, '내 이름'), signer, h('div', { className: 'desk' }, h('div', { className: 'writing' }, h('label', { htmlFor: 'f-body', className: 'hidden' }, '전하고 싶은 말'), sheet, left, nudge, guide),
    h('div', { className: 'tools' }, h('fieldset', { className: 'papers' }, h('legend', {}, '종이 고르기'), COLORS.map((name, index) => h('label', { className: `c${index}`, title: name }, h('input', { type: 'radio', name: 'color', checked: index === color, 'aria-label': name, onchange: () => { color = index; dress(); } })))),
      decorates && h('div', { className: 'tray', role: 'group', 'aria-label': '스티커 붙이기' }, h('p', {}, `스티커 붙이기 (${STICKER_MAX}개까지)`), STICKERS.map((name, kind) => h('button', { type: 'button', title: name, 'aria-label': `${name} 붙이기`, onclick: () => { if (picked.length < STICKER_MAX) { picked.push(kind); dress(); } else error.textContent = `스티커는 ${STICKER_MAX}개까지 붙일 수 있어요. 종이에 붙인 것을 누르면 떼어져요.`; } }, sticker(kind)))),
      ideas)),
  error, h('div', { className: 'actions' }, note && button('지우기', event => { const target = event.currentTarget; if (confirm('이 글을 지울까요?')) void send(target, '/erase', { to: to.id }, '지웠어요.'); }, 'quiet'), button('닫기', () => leave()), save));
  const changed = () => area.value.trim() !== saved.trim() || color !== first || picked.join() !== begun;
  const leave = () => { if (!changed() || confirm('저장하지 않은 글이 있어요. 닫을까요?')) box.close(); };
  const box = dialog(`${label(to)}에게`, form);
  box.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  box.keep = changed; box.classList.add('wide'); dress(); suggest(); count(); area.focus();
}

account.addEventListener('click', () => login(() => location.reload()));
// 뒤로 가면 대화상자도 닫는다. 저장하지 않은 글이 있을 때만 남겨 둔다.
addEventListener('hashchange', () => { for (const box of document.querySelectorAll('dialog[open].dialog')) if (!box.keep?.()) box.close(); say(''); void route(); });
// 다른 화면에 다녀오면 새 글과 공개 여부를 다시 묻는다. 쓰는 중에는 건드리지 않는다.
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !document.querySelector('dialog[open]')) void start(); });
void start();
