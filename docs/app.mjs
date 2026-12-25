import { call, setPerson, storyOrigin } from './api.mjs';
import { openLogin } from './knol-login.mjs';
import { BODY_MAX, COLORS, STARTERS, STATUS, batches, countsFor, fromLocalInput, label, lengthOf, messageOf, needCare, needsLogin, phase, pickFriend, toLocalInput } from './core.mjs';

const main = document.getElementById('main'), notice = document.getElementById('notice'), account = document.getElementById('account');
let me = null, shown = null, turn = 0;
/** 선생님 화면에서만 쓰는 보기 상태. 교실 TV 에 띄울 수 있어 쓴 사람은 늘 가린 채로 시작한다. */
const look = { tab: 'check', student: null, writers: false };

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
function ask(title, text, yes, work) {
  const error = h('p', { className: 'error', role: 'alert' });
  const box = dialog(title, h('p', {}, text), error, h('div', { className: 'actions' }, button('취소', () => box.close()),
    button(yes, async event => {
      const target = event.currentTarget; target.disabled = true;
      try { await work(); box.close(); } catch (problem) { error.textContent = messageOf(problem); target.disabled = false; }
    }, 'danger')));
}

// ── 시작과 이동 ─────────────────────────────
async function start() {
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
  show(h('section', { className: 'card center' }, h('h1', {}, '열지 못했어요'), h('p', {}, messageOf(error)), button('다시 열기', () => again(), 'primary'), h('a', { href: '#/' }, '처음으로')));
}
const boardId = () => /^#\/b\/([a-f0-9-]{36})$/.exec(location.hash)?.[1] ?? null;
async function route() {
  if (!me) return start();
  const mine = ++turn, id = boardId();
  if (shown?.board.id !== id) { shown = null; Object.assign(look, { tab: 'check', student: null, writers: false }); show(h('p', { className: 'loading' }, '여는 중이에요.')); }
  try {
    const data = await call(id ? `/boards/${id}` : '/boards');
    if (mine !== turn) return;
    if (id) drawBoard(data); else drawHome(data);
  } catch (error) { if (mine === turn) broken(error, route); }
}
function drawBoard(data) { shown = data; if (data.teaches) teacherBoard(data); else studentBoard(data); }
/** 바뀐 결과를 받아 그린다. 그 사이 다른 화면으로 갔으면 그리지 않는다. */
async function change(id, action, body) {
  const data = await call(`/boards/${id}${action}`, body);
  if (boardId() === id) { turn += 1; drawBoard(data); }
  return data;
}

function welcome(member) {
  show(h('section', { className: 'welcome' }, h('div', {}, h('h1', {}, '우리 반이 함께 쓰는', h('br'), '마음 한 장'),
    h('p', { className: 'lead' }, '친구마다 한 장씩, 고마웠던 일을 적어 주세요. 선생님이 확인한 글이 약속한 날에 열려요.'),
    member && h('p', { className: 'tip' }, '지금은 일반 계정이에요. 롤링페이퍼는 선생님과 학급 학생만 쓸 수 있어요.'),
    button(member ? '선생님 등록하기' : '놀퀴즈 아이디로 로그인', () => login(start), 'primary big'),
    h('p', { className: 'small' }, '학생은 선생님이 알려 준 학급 코드, 번호, 비밀번호로 들어와요.')),
  h('div', { className: 'sample', 'aria-hidden': 'true' }, [['내가 넘어졌을 때 보건실까지 같이 가 줘서 고마워.', 0], ['너는 모르는 걸 끝까지 설명해 주는 친구야.', 2], ['같이 줄넘기 연습해서 즐거웠어!', 1]].map(([text, color]) => h('div', { className: `note c${color}` }, text)))));
}

// ── 목록 ─────────────────────────────
function drawHome({ boards, teaches, className }) {
  shown = null;
  show(h('div', { className: 'head' }, h('div', {}, h('p', { className: 'small' }, className), h('h1', {}, '우리 반 롤링페이퍼')), teaches && button('새 롤링페이퍼', () => settings(null), 'primary')),
    boards.length ? h('ul', { className: 'boards' }, boards.map(board => h('li', {}, h('a', { className: 'card', href: `#/b/${board.id}` },
      h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('strong', {}, board.title),
      h('span', { className: 'small' }, teaches ? `글 ${board.notes}개${board.waiting ? ` · 확인할 글 ${board.waiting}개` : ''}` : board.open ? '받은 글 보기' : `내가 쓴 글 ${board.written}개${board.returned ? ` · 다시 쓸 글 ${board.returned}개` : ''}`)))))
      : h('section', { className: 'card center' }, h('h2', {}, '아직 롤링페이퍼가 없어요'), h('p', {}, teaches ? '하나를 만들면 우리 반 학생 모두의 종이가 한 번에 생겨요.' : '선생님이 만들면 여기에 나타나요.')));
}
function settings(board) {
  const title = h('input', { id: 'f-title', maxLength: 40, required: true, value: board?.title ?? '', placeholder: '예: 5학년 1반, 고마웠어' });
  const guidance = h('textarea', { id: 'f-guide', maxLength: 200, rows: 3, value: board?.guidance ?? '', placeholder: '예: 친구가 한 행동을 떠올리며 써 주세요.' });
  const opens = h('input', { id: 'f-open', type: 'datetime-local', value: toLocalInput(board?.opensAt ?? null) });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, board ? '저장' : '만들기'), id = board?.id ?? crypto.randomUUID();
  const form = h('form', { onsubmit: async event => {
    event.preventDefault(); if (save.disabled) return;
    if (!title.value.trim()) { error.textContent = '제목을 써 주세요.'; title.focus(); return; }
    save.disabled = true; error.textContent = '';
    const input = { title: title.value, guidance: guidance.value, opensAt: fromLocalInput(opens.value) };
    try {
      if (board) await change(id, '/update', input); else { await call('/boards', { id, ...input }); location.hash = `#/b/${id}`; }
      box.close(); say(board ? '저장했어요.' : '만들었어요. 학생이 로그인하면 바로 보여요.');
    } catch (problem) { error.textContent = messageOf(problem); save.disabled = false; }
  } }, h('label', { htmlFor: 'f-title' }, '제목'), title, h('label', { htmlFor: 'f-guide' }, '학생에게 보일 안내 (선택)'), guidance,
  h('label', { htmlFor: 'f-open' }, '공개할 날과 시각 (선택)'), opens, h('p', { className: 'small' }, '그때까지 학생은 받은 글을 볼 수 없어요. 비워 두면 선생님이 직접 열어요.'),
  error, h('div', { className: 'actions' }, button('취소', () => box.close()), save));
  const box = dialog(board ? '롤링페이퍼 설정' : '새 롤링페이퍼', form); title.focus();
}

const back = () => h('a', { className: 'back', href: '#/' }, '← 목록');
const paper = (note, ...extra) => h('article', { className: `note c${note.color}` }, h('p', { className: 'words' }, note.body), ...extra);

// ── 선생님 ─────────────────────────────
function teacherBoard(data) {
  const { board, students, notes } = data, id = board.id, waiting = notes.filter(note => note.status === 'waiting'), counts = countsFor(students, notes);
  const nameOf = new Map(students.map(student => [student.id, label(student)])), redraw = () => teacherBoard(shown);
  const review = async (status, list) => {
    let skipped = 0;
    for (const part of batches(list)) skipped += (await change(id, '/review', { status, notes: part.map(({ id, revision }) => ({ id, revision })) })).skipped;
    say(skipped ? `그 사이 학생이 고친 글 ${skipped}개는 그대로 두었어요. 다시 읽어 주세요.` : status === 'approved' ? '확인했어요.' : '학생에게 돌려보냈어요.');
  };
  const writer = note => note.from === null ? '선생님이 씀' : look.writers ? `${nameOf.get(note.from) ?? '알 수 없음'} 씀` : null;
  const card = note => paper(note, h('p', { className: 'meta' }, `${nameOf.get(note.to)}에게`, writer(note) && ` · ${writer(note)}`, note.status !== 'approved' && ` · ${note.status === 'returned' ? '돌려보냄' : '확인 전'}`),
    note.from !== null && h('div', { className: 'actions' }, note.status !== 'returned' && act(board.open ? '숨기기' : '돌려보내기', () => review('returned', [note])), note.status !== 'approved' && act('확인', () => review('approved', [note]), 'primary')));
  const tab = (key, text) => h('button', { type: 'button', className: 'tab', 'aria-pressed': String(look.tab === key), onclick: () => { look.tab = key; look.student = null; redraw(); } }, text);
  const writers = h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: look.writers, onchange: event => { look.writers = event.target.checked; redraw(); } }), '쓴 사람 보기');
  const chosen = counts.find(student => student.id === look.student);
  let body;
  if (look.tab === 'check') body = waiting.length ? [h('div', { className: 'bar' }, h('p', {}, '읽고 확인한 글만 공개돼요.'), act(`${waiting.length}개 모두 확인`, () => review('approved', waiting), 'primary')), h('div', { className: 'notes' }, waiting.map(card))]
    : [h('p', { className: 'empty' }, notes.length ? '확인할 글을 모두 읽었어요.' : '아직 학생이 쓴 글이 없어요.')];
  else if (chosen) {
    const got = notes.filter(note => note.to === chosen.id), own = got.find(note => note.from === null);
    body = [h('div', { className: 'bar' }, h('h2', {}, `${label(chosen)}의 종이`), h('div', { className: 'actions' }, button('학생 목록', () => { look.student = null; redraw(); }), button('이 종이 인쇄', () => printPapers(data, [chosen])), button(own ? '내 글 고치기' : '선생님도 쓰기', () => write(id, chosen, own ?? null, true), 'primary'))),
      got.length ? h('div', { className: 'notes' }, got.map(card)) : h('p', { className: 'empty' }, '아직 받은 글이 없어요.')];
  } else {
    const care = needCare(counts);
    body = [care.length > 0 && h('p', { className: 'tip' }, h('b', {}, '글이 적은 학생'), ` ${care.map(student => `${label(student)}(${student.received})`).join(', ')}`, h('br'), '이 안내는 선생님에게만 보여요.'),
      h('ul', { className: 'people' }, counts.map(student => h('li', {}, h('button', { type: 'button', className: 'card', onclick: () => { look.student = student.id; redraw(); } }, h('strong', {}, label(student)), h('span', { className: 'small' }, `받은 글 ${student.received} · 쓴 글 ${student.written}`)))))];
  }
  show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance)),
    h('div', { className: 'actions' }, act('새로 고침', () => route()), button('설정', () => settings(board)), button('모두 인쇄', () => printPapers(data, students)),
      board.open ? act('공개 멈추기', () => change(id, '/update', { title: board.title, guidance: board.guidance, opensAt: null }))
        : button('지금 공개', () => ask('지금 공개할까요?', waiting.length ? `아직 확인하지 않은 글 ${waiting.length}개는 보이지 않아요. 공개하면 학생은 더 쓸 수 없어요.` : '학생이 자기가 받은 글을 볼 수 있어요. 공개하면 더 쓸 수 없어요.', '공개', () => change(id, '/open', {})), 'primary'))),
    students.length ? null : h('p', { className: 'tip' }, '학급에 학생이 없어요. 놀스토리의 학생 화면에서 학생을 먼저 만들어 주세요. ', h('a', { href: `${storyOrigin()}/teacher?tab=students` }, '학생 만들러 가기')),
    h('div', { className: 'bar tabs' }, h('div', { role: 'group', 'aria-label': '보기' }, tab('check', `확인할 글 ${waiting.length}`), tab('people', `학생별 ${students.length}`)), writers), ...body,
    h('p', { className: 'end' }, button('롤링페이퍼 지우기', () => ask('이 롤링페이퍼를 지울까요?', `글 ${notes.length}개가 함께 지워지고 되돌릴 수 없어요. 간직하려면 먼저 인쇄해 주세요.`, '지우기', async () => { await call(`/boards/${id}/delete`, {}); location.hash = '#/'; say('지웠어요.'); }), 'quiet')));
}
function printPapers(data, students) {
  const sheets = students.map(student => ({ student, notes: data.notes.filter(note => note.to === student.id && note.status === 'approved') })).filter(sheet => sheet.notes.length);
  if (!sheets.length) { say('확인한 글이 아직 없어 인쇄할 것이 없어요.'); return; }
  print(sheets.map(({ student, notes }) => ({ title: data.board.title, who: label(student), notes: notes.map(note => ({ ...note, teacher: note.from === null })) })));
}
/** 쓴 사람은 인쇄물에도 넣지 않는다. 순서로 짐작하지 못하게 무작위 id 순으로 놓는다. */
function print(sheets) {
  document.getElementById('print')?.remove();
  const area = h('div', { id: 'print' }, sheets.map(sheet => h('section', { className: 'sheet' }, h('h1', {}, sheet.title), h('p', { className: 'to' }, `${sheet.who}에게`),
    h('div', { className: 'notes' }, [...sheet.notes].sort((a, b) => (a.id < b.id ? -1 : 1)).map(note => paper(note, note.teacher && h('p', { className: 'meta' }, '선생님이')))))));
  document.body.append(area);
  addEventListener('afterprint', () => area.remove(), { once: true });
  window.print();
}

// ── 학생 ─────────────────────────────
function studentBoard({ board, me: self, students, received }) {
  const written = students.filter(student => student.note).length;
  const head = h('div', { className: 'head' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && !board.open && h('p', { className: 'guide' }, board.guidance)),
    board.open && received.length > 0 && button('인쇄', () => print([{ title: board.title, who: label(self), notes: received }]), 'primary'));
  if (board.open) return show(back(), head, h('h2', {}, `${label(self)}에게 온 글 ${received.length}개`),
    received.length ? h('div', { className: 'notes' }, received.map(note => paper(note, note.teacher && h('p', { className: 'meta' }, '선생님이')))) : h('p', { className: 'empty' }, '아직 열린 글이 없어요. 선생님께 말씀드려 주세요.'),
    written > 0 && h('details', {}, h('summary', {}, `내가 쓴 글 ${written}개`), h('div', { className: 'notes' }, students.filter(student => student.note).map(student => paper(student.note, h('p', { className: 'meta' }, `${label(student)}에게`))))));
  show(back(), head, h('p', { className: 'tip' }, h('b', {}, '친구에게는 누가 썼는지 보이지 않아요.'), ' 담임 선생님은 누가 썼는지 볼 수 있어요.'),
    h('div', { className: 'bar' }, h('h2', {}, `${students.length}명 중 ${written}명에게 썼어요`), written < students.length && button('누구에게 쓸지 골라 줘', () => { const friend = pickFriend(shown.students); if (friend) write(board.id, friend, null, false); })),
    students.length ? h('ul', { className: 'people' }, students.map(student => h('li', {}, h('button', { type: 'button', className: `card ${student.note ? `done c${student.note.color}` : ''}`, onclick: () => write(board.id, student, student.note, false) },
      h('strong', {}, label(student)), h('span', { className: `small ${student.note?.status ?? ''}` }, student.note ? STATUS[student.note.status] : '글 쓰기'))))) : h('p', { className: 'empty' }, '아직 글을 쓸 친구가 없어요.'));
}

function write(id, to, note, teaches) {
  let color = note?.color ?? 0, saved = note?.body ?? '';
  const first = color;
  const area = h('textarea', { id: 'f-body', rows: 7, value: saved, oninput: () => count() }), left = h('span', { className: 'small' });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, note ? '고쳐서 저장' : '저장');
  const count = () => { const size = lengthOf(area.value); left.textContent = `${size} / ${BODY_MAX}`; left.classList.toggle('over', size > BODY_MAX); };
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
    try { await change(id, action, body); saved = area.value; box.close(); say(text); } catch (problem) { fail(problem); } finally { target.disabled = false; }
  };
  const form = h('form', { onsubmit: event => {
    event.preventDefault();
    const size = lengthOf(area.value);
    if (!size || size > BODY_MAX) { error.textContent = size ? `${BODY_MAX}자까지 쓸 수 있어요. ${size - BODY_MAX}자를 줄여 주세요.` : '글을 써 주세요.'; area.focus(); return; }
    void send(save, '/note', { to: to.id, body: area.value, color }, teaches ? '저장했어요.' : '저장했어요. 선생님이 확인하면 전해져요.');
  } }, note?.status === 'returned' && h('p', { className: 'tip' }, '선생님이 다시 써 달라고 했어요. 친구가 읽고 기분 좋을 말로 고쳐 보세요.'),
  h('div', { className: 'starters', role: 'group', 'aria-label': '첫 문장 고르기' }, STARTERS.map(text => h('button', { type: 'button', onclick: () => { area.value += (area.value && !/\s$/.test(area.value) ? '\n' : '') + text; area.focus(); count(); } }, `${text.trim()}…`))),
  h('label', { htmlFor: 'f-body' }, '전하고 싶은 말'), area, left,
  h('fieldset', { className: 'colors' }, h('legend', {}, '종이 색'), COLORS.map((name, index) => h('label', { className: `c${index}`, title: name }, h('input', { type: 'radio', name: 'color', checked: index === color, 'aria-label': name, onchange: () => { color = index; area.className = `c${index}`; } })))),
  error, h('div', { className: 'actions' }, note && button('지우기', event => { const target = event.currentTarget; if (confirm('이 글을 지울까요?')) void send(target, '/erase', { to: to.id }, '지웠어요.'); }, 'quiet'), button('닫기', () => leave()), save));
  const leave = () => { if ((area.value.trim() === saved.trim() && color === first) || confirm('저장하지 않은 글이 있어요. 닫을까요?')) box.close(); };
  const box = dialog(`${label(to)}에게`, form);
  box.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  area.className = `c${color}`; count(); area.focus();
}

account.addEventListener('click', () => login(() => location.reload()));
addEventListener('hashchange', () => { say(''); void route(); });
// 다른 화면에 다녀오면 새 글과 공개 여부를 다시 묻는다. 쓰는 중에는 건드리지 않는다.
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !document.querySelector('dialog[open]')) void start(); });
void start();
