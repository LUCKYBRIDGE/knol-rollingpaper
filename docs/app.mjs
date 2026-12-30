import { rememberPreview, takePreview } from './preview.mjs';
import { archiveScreen } from './archive-screen.mjs';
import { call, setPerson, storyOrigin } from './api.mjs';
import { art, artOf, ribbonOf } from './art.mjs';
import { PAPERS, PATTERN, TALES, button, calm, dress, gift, h, letters, main, paper, playing, scroll, show, signed, sticker, taleOf } from './scene.mjs';
import { openLogin } from './knol-login.mjs';
import { makeFamily, place } from './family.mjs';
import { cardOf, loadKakao, pictureOf, sendCard } from './kakao.mjs';
import { ADVICE, COLORS, ELSEWHERE, FAMILY_LOOK, FAMILY_OCCASIONS, FAMILY_THEMES, FEW, GIFTS, HANDS, LENGTHS, LOOKS, ORDERS, FLAGS, OCCASIONS, STATUS, STICKERS, STICKER_MAX, KINDS, SAMPLE, THEMES, asGiven, batches, concerns, concernsOf, countsFor, dayOf, dayText, familyThemeOf, fromLocalInput, label, lengthOf, lookOf, messageOf, needCare, needsLogin, phase, nextLetter, authoredNotes, writingRecord, writingRules, teacherWriter, accountWriter, pickFriend, pickPrompts, replacedAt, themeOf, toLocalInput } from './core.mjs';

const desk = location.pathname === '/desk.html';
const studentDesk = desk && new URLSearchParams(location.search).get('mode') === 'student';
const notice = document.getElementById('notice'), account = document.getElementById('account');
let me = null, member = null, shown = null, turn = 0;
/** 받을 학생을 고를 때 쓰는 우리 반 명단. 서버가 줄 때만 받는 방식을 고를 수 있다. */
let roster = null;
/** 선생님 화면에서만 쓰는 보기 상태. 교사에게는 작성자를 기본 표시한다. 가리기 선택은 이 탭에서 활동을 바꿔도 유지한다. */
const look = { tab: 'now', student: null, writers: true, sent: false };

/** 지금 보는 롤링페이퍼. 글씨체도 여기서 함께 바뀐다. */
function setShown(data) { shown = data; dress(data?.board); }

let quiet = 0;
const say = text => { clearTimeout(quiet); notice.textContent = text; if (text) quiet = setTimeout(() => { notice.textContent = ''; }, 7000); };
/** 누른 단추가 다시 그려져 사라지면, 같은 자리의 다음 글(없으면 같은 이름의 단추나 지금 탭)로 초점을 옮긴다. 키보드로 이어서 읽고 확인할 수 있다. */
function holdPlace(target) {
  if (document.activeElement !== target || !main.contains(target)) return () => {};
  const cards = () => [...main.querySelectorAll('.review')], at = cards().indexOf(target.closest('.review')), name = target.textContent, keyed = target.matches(':focus-visible'), here = location.hash;
  return () => {
    if (target.isConnected) { if (document.activeElement === document.body) target.focus({ preventScroll: true }); return; }
    if (location.hash !== here || ![document.body, main].includes(document.activeElement) || document.querySelector('dialog[open]')) return;
    const list = cards(), card = at < 0 ? null : list[Math.min(at, list.length - 1)], same = scope => [...scope.querySelectorAll('button')].find(one => one.textContent === name);
    const next = target.type === 'checkbox' ? card?.querySelector('[type=checkbox]') : card ? same(card) ?? card.querySelector('button') : at < 0 && same(main);
    (next || main.querySelector('.tab[aria-pressed=true]') || main).focus({ preventScroll: !keyed });
  };
}
async function busy(target, work) {
  if (target.disabled) return;
  const back = holdPlace(target); target.disabled = true; const wait = setTimeout(() => target.setAttribute('aria-busy', 'true'), 250); // 금방 끝나는 일에는 기다림을 보이지 않는다.
  try { await work(); } catch (error) { say(messageOf(error)); if (needsLogin(error)) await start(); }
  finally { clearTimeout(wait); target.removeAttribute('aria-busy'); target.disabled = false; back(); }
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
  const box = dialog(title, h('p', {}, text), extra, error, h('div', { className: 'actions' }, button('취소', () => box.close(), 'plain'),
    button(yes, async event => {
      const target = event.currentTarget; target.disabled = true;
      try { await work(); box.close(); } catch (problem) { error.textContent = messageOf(problem); target.disabled = false; }
    }, 'danger')));
}

// ── 시작과 이동 ─────────────────────────────
function applySession(session) {
  me = session.signedIn ? session : null;
  if (me?.role === 'student') void import('./quiz-invitations.js');
  member = !me && session.member === true && session.personId ? session : null;
  setPerson((me ?? member)?.personId ?? '');
  account.hidden = desk || !me && !member;
  account.textContent = me ? (me.role === 'student' ? label(me) : me.name || '선생님') : member ? member.name || '내 계정' : '';
  account.setAttribute('aria-label', `${account.textContent} 계정`);
}
async function start() {
  if (desk && location.hash && location.hash !== '#/' && !boardId()) { location.replace('#/'); return; }
  if (location.hash.startsWith('#/r/')) return scanCard();
  if (guestToken()) return visit();
  if (place() && place().kind !== 'own') return family.open();
  const mine = ++turn;
  try {
    const session = await call('/session');
    if (mine !== turn) return;
    if (desk && (!session.signedIn || session.role !== (studentDesk ? 'student' : 'teacher') || (!studentDesk && !session.className))) {
      setPerson(''); me = null; setShown(null);
      return show(h('p', { className: 'loading' }, studentDesk ? '우리 교실에서 로그인과 활동 허용 여부를 확인해 주세요.' : '놀클래스에서 교사 로그인과 학급을 확인해 주세요.'));
    }
    applySession(session);
    if (place()?.kind === 'own' && (me ?? member)) return family.open();
    if (!desk && (!location.hash || location.hash === '#/')) preview ??= takePreview();
    if (me?.role === 'student' && preview) { preview = null; say('개인 롤링페이퍼는 일반 계정이나 선생님 계정으로 만들 수 있어요.'); }
    if (member || (me?.role === 'teacher' && me.className === null)) return family.home();
    if (!me) return welcome(session.member === true, elsewhere(session));
    await route(true);
  } catch (error) { if (mine === turn) broken(error, start); }
}
function broken(error, again) {
  if (needsLogin(error)) { say(messageOf(error)); return start(); }
  show(h('section', { className: 'blank' }, art('crane'), h('h1', {}, '열지 못했어요'), h('p', {}, messageOf(error)), button('다시 열기', () => again(), 'primary'), archive.picker(), h('a', { href: '#/' }, '처음으로')));
}
const guestToken = () => /^#\/g\/([A-Za-z0-9_-]{22})$/.exec(location.hash)?.[1] ?? null;
const boardId = () => /^#\/b\/([a-f0-9-]{36})$/.exec(location.hash)?.[1] ?? null;
async function route(fromStart = false) {
  if (!fromStart) preview = null;
  if (desk && location.hash && location.hash !== '#/' && !boardId()) { location.replace('#/'); return; }
  if (location.hash.startsWith('#/r/')) return scanCard();
  if (guestToken()) return visit();
  if (place() && (place().kind !== 'own' || me || member)) return family.open();
  if (!me || (me.role === 'teacher' && me.className === null)) return start();
  const mine = ++turn, id = boardId();
  const entering = id && shown?.board?.id !== id;
  if (entering) { setShown(null); Object.assign(look, { tab: 'now', student: null }); show(h('p', { className: 'loading' }, '여는 중이에요.')); }
  try {
    // 가족 롤링페이퍼를 아직 모르는 서버에서도 우리 반 목록은 그대로 열린다.
    const [data, papers] = await Promise.all([call(id ? `/boards/${id}` : '/boards'), !desk && !id && me.role === 'teacher' ? call('/papers').catch(() => null) : null]);
    if (mine !== turn) return;
    if (id) { drawBoard(data); if (entering && !data.teaches && data.board.kind === 'each') startRound(); } else { drawHome(data, papers); if (data.teaches) continuePreview(papers); }
  } catch (error) { if (mine === turn) broken(error, route); }
}
// 개인 QR은 주소의 # 뒤에서 한 번만 읽는다. 학생 번호만으로는 편지를 요청하지 않는다.
async function scanCard() {
  const qr = location.hash.slice(4), mine = ++turn;
  history.replaceState(null, '', location.pathname + location.search);
  setShown(null); account.hidden = true;
  show(h('p', { className: 'loading' }, '내 편지를 찾고 있어요.'));
  try {
    if (!/^[A-Za-z0-9_-]{27}$/.test(qr)) throw Object.assign(new Error(), { code: 'CARD_INVALID' });
    const result = await call('/read-card', { qr });
    if (mine === turn) privateLetters(result);
  } catch (problem) {
    if (mine === turn) show(h('section', { className: 'blank' }, art('crane'), h('h1', {}, '개인 열람 카드'),
      h('p', {}, messageOf(problem)), button('처음으로', () => location.reload())));
  }
}

function pinEntry(board, link) {
  const seat = h('select', { id: 'read-seat', required: true }, h('option', { value: '' }, '내 번호 선택'),
    Array.from({ length: board.quickSize }, (_, i) => h('option', { value: String(i + 1) }, (i + 1) + '번')));
  const pin = h('input', { id: 'read-pin', type: 'password', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6, required: true, placeholder: '숫자 6자리' });
  const error = h('p', { className: 'error', role: 'alert' }), submit = h('button', { className: 'btn primary' }, '내 편지 열기');
  return h('form', { className: 'panel pin-form', autocomplete: 'off', onsubmit: async e => {
    e.preventDefault();
    if (submit.disabled) return;
    if (!/^\d{6}$/.test(pin.value)) { error.textContent = '숫자 여섯 자리를 입력해 주세요.'; pin.focus(); return; }
    const mine = ++turn, request = { link, seat: Number(seat.value), pin: pin.value };
    pin.value = ''; submit.disabled = pin.disabled = seat.disabled = true; error.textContent = '';
    try {
      const result = await call('/read-card', request);
      if (mine === turn && link === guestToken()) privateLetters(result);
    } catch (problem) { error.textContent = messageOf(problem); }
    finally { submit.disabled = pin.disabled = seat.disabled = false; if (pin.isConnected) pin.focus(); }
  } }, h('h2', {}, '내가 받은 롤링페이퍼'), h('label', { htmlFor: seat.id }, '내 번호'), seat,
    h('label', { htmlFor: pin.id }, '카드에 적힌 열람번호'), pin, error, submit,
    h('p', { className: 'small' }, '내 카드의 QR을 찍으면 번호를 입력하지 않아도 돼요.'));
}

function privateLetters({ board, seat, received }) {
  const who = seat + '번', id = 'reader-' + seat;
  sent.clear(); visitor = ''; guestSelf = null; roundId = null;
  setShown({ board, privateRead: true }); account.hidden = true;
  const exit = () => button('편지 닫기', () => { setShown(null); show(); location.reload(); }, 'leave');
  const scene = again => gift({ id, board, title: board.title, who, received, exit, after: page }, again);
  function page(unroll) {
    show(exit(), h('div', { className: 'head' }, h('h1', {}, board.title),
      received.length > 0 && button(taleOf(board).again, () => scene(true))),
      received.length ? letters(who, received, unroll, board)
        : h('p', { className: 'tip' }, who + '에게 공개된 편지가 아직 없어요. 선생님께 물어보세요.'));
  }
  if (received.length) scene(false); else page(false);
}

// 공통 링크도 세션을 먼저 확인한다. 계정 변경이나 통신 실패 때 비회원 화면으로 자동 전환하지 않는다.
let sent = new Map(), sentFor = '', visitor = '', guestSelf = null, roundId = null;
function resetVisit(token) {
  sent.clear(); sentFor = token; visitor = ''; guestSelf = null; roundId = null;
}
async function visit() {
  const mine = ++turn, token = guestToken();
  if (sentFor !== token) {
    resetVisit(token); setShown(null); account.hidden = true;
    show(h('p', { className: 'loading' }, '로그인 상태를 확인하고 있어요.'));
  }
  try {
    const session = await call('/session');
    if (mine !== turn || guestToken() !== token) return;
    const student = session.signedIn && session.role === 'student';
    const before = me?.personId ?? member?.personId;
    if (before !== session.personId) {
      resetVisit(token); setShown(null);
      show(h('p', { className: 'loading' }, '학급을 확인하고 있어요.'));
    }
    applySession(session);
    const data = await call('/guest/' + token + (student ? '/student' : ''));
    if (mine !== turn || guestToken() !== token) return;
    if (!student || !data.me) return guestBoard(data);
    const entering = shown?.board?.id !== data.board.id || before !== me.personId;
    resetVisit(token);
    if (!data.linkedStudent) history.replaceState(null, '', '#/b/' + data.board.id);
    drawBoard(data);
    if (entering && !data.teaches && data.board.kind === 'each') startRound();
  } catch (error) {
    if (mine !== turn || guestToken() !== token) return;
    if (!needsLogin(error)) return broken(error, visit);
    setShown(null); account.hidden = true;
    show(h('section', { className: 'blank' }, h('p', {}, messageOf(error)), button('로그인 상태 다시 확인', visit, 'primary')));
  }
}
/** 반 전체가 하나인 종이는 공개되면 로그인 없이 온 사람도 같은 연출로 열어 본다. 한 사람에게 온 글은 링크로 볼 수 없다. */
function guestBoard(data, unroll = false) {
  setShown({ ...data, guest: true, students: data.students.map(student => ({ ...student, note: sent.get(student.id) ?? null })) }); account.hidden = true;
  const { board, received } = shown, students = shown.students.filter(s => s.id !== guestSelf?.id), whole = label(students[0] ?? { number: 0, name: '우리 반' }), token = sentFor, has = board.open && received?.length > 0;
  const scene = again => gift({ id: token, board, title: board.title, who: whole, received, exit: null, seen: () => remember(token), after: unroll => guestBoard(data, unroll) }, again);
  if (has && !opened(token)) return scene();
  const closed = board.open ? (board.cardsReady ? '글쓰기가 끝났어요. 선생님께 받은 카드로 내 편지를 열어 보세요.' : '글쓰기가 끝났어요. 함께해 주셔서 고마워요.') : board.locked ? '지금은 쓰기를 잠시 멈췄어요. 조금 뒤에 다시 들어와 주세요.' : '';
  show(h('div', { className: 'head with-pic' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance), has && h('div', { className: 'actions' }, button(taleOf(board).again, () => scene(true)))), artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(sentFor), 'jarpic')),
    h('p', { className: 'tip' }, closed || h('b', {}, board.named ? '적은 이름이나 번호가 받는 사람에게 보여요.' : '적은 이름이나 번호는 선생님만 볼 수 있어요.'), !closed && ' 보낸 글은 고칠 수 없고, 선생님이 확인한 뒤 전해져요.'),
    !closed && me?.role === 'student' && h('p', { className: 'tip' }, '다른 학급의 활동이에요. 아래에서 작성하면 로그인한 학생 계정과 연결되지 않고 직접 입력한 정보로 전송돼요.'),
    !closed && h('div', { className: 'actions start' },
      button(me || member ? '학생 계정으로 바꾸기' : '학생 계정으로 로그인', () => login(() => {
        if (guestToken() === token) void visit();
      }), 'plain')),
    board.open && board.cardsReady && pinEntry(board, token),
    !closed && board.kind === 'each' && students.length > 0 && guestRound(data, students),
    !closed && writingRules(board).free && (!board.quickSize || guestSelf) && h('ul', { className: 'friends' }, students.map(student => h('li', {}, h('button', { type: 'button', className: student.note ? `friend done c${student.note.color}` : 'friend', disabled: !!student.note, onclick: () => write(null, student, null, false) }, h('strong', {}, label(student)), student.note && h('span', { className: 'peek' }, student.note.body), h('span', { className: 'state' }, student.note ? '보냈어요' : '글 쓰기'))))),
    has && letters(whole, received, unroll, board));
}
// 번호 선택은 쓰는 순서만 정한다. 읽기 권한이나 학생 계정을 부여하지 않는다.
function guestRound(data, students) {
  const rules = writingRules(data.board), written = students.filter(s => s.note).length;
  if (guestSelf) return h('div', { className: 'bar' },
    h('h2', {}, guestSelf.number + '번' + (rules.progress ? ' · ' + written + ' / ' + students.length + '명에게 보냈어요' : '')),
    h('div', { className: 'actions' }, rules.round && written < students.length && button('순서대로 쓰기', startRound, 'primary'),
      button('번호 바꾸기', () => {
        if (sent.size && !confirm('이 화면의 작성 표시를 지울까요? 이미 보낸 글은 남아요.')) return;
        sent.clear(); visitor = ''; guestSelf = null; roundId = null; guestBoard(data);
      })), h('p', { className: 'small' }, written === students.length ? '모두에게 보냈어요!' : rules.free ? '아래에서 친구를 고르세요. 링크를 다시 열면 작성 표시가 사라져요.' : '순서대로 쓰기를 눌러 이어 쓰세요. 링크를 다시 열면 처음부터 시작해요.'));
  const choice = h('select', { 'aria-label': '내 번호' }, h('option', { value: '' }, '내 번호 선택'),
    students.map(s => h('option', { value: s.id }, label(s))));
  function begin(auto) {
    const self = students.find(s => s.id === choice.value);
    if (!self) { choice.focus(); say('먼저 내 번호를 골라 주세요.'); return; }
    if (sent.size && !confirm('이미 보낸 글은 남고, 작성 표시가 초기화돼요. 내 번호로 시작할까요?')) return;
    sent.clear(); roundId = crypto.randomUUID(); guestSelf = self; visitor = self.number + '번'; guestBoard(data);
    if (auto) startRound();
  }
  return h('section', { className: 'panel' }, h('h2', {}, '내 번호는 몇 번인가요?'),
    h('p', { className: 'small' }, '고른 번호가 쓴 사람으로 기록돼요. ' + (!rules.free ? '내 다음 번호부터 한 바퀴 돌아요.' : rules.round ? '내 다음 번호부터 쓰거나 직접 고를 수 있어요.' : '직접 친구를 고르세요.')),
    h('div', { className: 'actions' }, choice, rules.round && button('순서대로 쓰기', () => begin(true), 'primary'), rules.free && button('자유 쓰기', () => begin(false), rules.round ? '' : 'primary')), rules.free && !data.board.quickSize && h('p', {className:'small'}, '학급 번호가 없는 분은 아래에서 바로 받는 사람을 고르세요.'));
}

function startRound() {
  const { board, students, guest, me: self } = shown;
  const writer = guest ? guestSelf : self;
  if (!writer || !writingRules(board).round || board.open || board.blocked || board.locked || document.querySelector('dialog[open]')) return;
  const next = nextLetter(students, writer);
  if (!next) { if (students.length) say('모두에게 썼어요!'); return; }
  write(guest ? null : board.id, next, next.note, false, true);
}

function drawBoard(data) { setShown(data); if (data.teaches) teacherBoard(data); else studentBoard(data); }
/** 바뀐 결과를 받아 그린다. 그 사이 다른 화면으로 갔으면 그리지 않는다. */
async function change(id, action, body, to) {
  if (shown?.family) return family.change(shown.token, to.slot, action, body);
  if (shown?.linkedStudent) {
    const token = guestToken(), source = shown;
    if (!token || sentFor !== token) throw Object.assign(new Error(), { code: 'LINK_CLOSED' });
    const data = await call('/guest/' + token + '/student' + action, body);
    if (guestToken() === token && shown === source) { turn += 1; drawBoard(data); }
    return data;
  }
  if (shown?.guest) {
    const token = sentFor, data = await call(`/guest/${token}${action}`, body);
    if (guestToken() !== token || sentFor !== token) return data;
    sent.set(body.to, { ...body, status: 'waiting' }); visitor = body.name; guestBoard(data); return data;
  }
  const data = await call(`/boards/${id}${action}`, body);
  if (boardId() === id) { turn += 1; drawBoard(data); }
  return data;
}

const SAMPLES = [['내가 넘어졌을 때 보건실까지 같이 가 줘서 고마워.', 1, [0, 12]], ['너는 모르는 걸 끝까지 설명해 주는 친구야!', 0], ['같이 줄넘기 연습해서 즐거웠어', 3, [2, 14]], ['네 그림 볼 때마다 기분이 좋아져.', 4], ['내년에도 같이 축구하자!', 2], ['발표할 때 웃어 줘서 용기가 났어.', 5, [8]]];
const STEPS = [['sheets', '종이에 써요', '가족·친구용은 적은 이름이 보여요. 학급용은 선생님이 이름 공개를 켠 경우에만 받는 친구에게 보여요.'], ['crane', '종이학, 종이꽃, 종이별이 돼요', '한 장씩 쓴 편지는 유리병과 꽃다발에 담기거나, 밤하늘의 별이나 트리 장식이 돼요.'], ['sealed', '약속한 날 열어요', '접힌 종이가 날아와 한 장의 롤링페이퍼로 펼쳐져요.']];
/** 다른 기기에서 로그인해 로그아웃됐다는 안내. 닫으면 같은 일로는 다시 보이지 않는다. */
const SEEN = 'rolling-signed-out-seen';
let closedAt = 0;
function elsewhere(session) {
  try { closedAt = Math.max(closedAt, Number(localStorage.getItem(SEEN)) || 0); } catch { /* 이번에만 기억한다. */ }
  const at = replacedAt(session, closedAt); if (!at) return null;
  say('');
  const bar = h('section', { className: 'elsewhere', role: 'status' }, h('p', {}, h('b', {}, ELSEWHERE), ' 내가 로그인한 게 아니면 선생님께 알려 주세요.'),
    h('div', { className: 'actions' }, button('다시 로그인', () => login(start), 'dark'), h('button', { type: 'button', className: 'btn', 'aria-label': '로그아웃 안내 닫기', onclick: () => {
      closedAt = at; try { localStorage.setItem(SEEN, String(at)); } catch { /* 이번에만 기억한다. */ }
      bar.remove(); main.focus({ preventScroll: true });
    } }, '닫기')));
  return bar;
}
let preview = null;
function continuePreview(data) {
  if (!preview || !data) return;
  if (data.held >= data.limit) { preview = null; say('보관함이 가득 차서 새 롤링페이퍼를 만들 수 없어요.'); return; }
  family.create(data, preview);
  preview = null;
}
function previewLogin() {
  if (!rememberPreview(preview)) say('이 탭에서 임시 저장을 할 수 없어요. 로그인 후 제목을 다시 입력해야 할 수 있어요.');
  openLogin({ story: storyOrigin(), from: 'rolling', onClose: changed => {
    takePreview();
    if (changed) void start();
  } });
}
function tryFamily(draft) {
  const title = h('input', { id: 'try-title', maxLength: 40, required: true, value: draft?.title ?? '', placeholder: '예: 지우야, 생일 축하해!' });
  const gifts = giftPicker(draft?.gift ?? FAMILY_LOOK.gift);
  const form = h('form', { onsubmit: event => {
    event.preventDefault();
    if (!title.value.trim()) { title.setCustomValidity('제목을 써 주세요.'); title.reportValidity(); return; }
    box.close();
    showPreview({ title: title.value.trim(), gift: gifts.value });
  } }, h('p', { className: 'small' }, '예시 편지로 먼저 살펴보세요. 로그인 전에는 서버에 저장되지 않아요.'),
  h('label', { htmlFor: title.id }, '제목'), title, gifts.row,
  h('div', { className: 'actions' }, button('취소', () => box.close(), 'plain'), h('button', { className: 'btn primary' }, '미리 보기')));
  title.oninput = () => title.setCustomValidity('');
  const box = dialog('가족·친구용 만들기', form);
  title.focus();
}
function showPreview(draft) {
  preview = draft;
  const board = { id: crypto.randomUUID(), title: draft.title, options: { ...FAMILY_LOOK, gift: draft.gift }, open: true };
  const notes = SAMPLES.map(([body, color, stickers], i) => ({ body, color, stickers, by: ['하늘', '봄', '바다', '유리', '별', '나래'][i] }));
  setShown({ archive: true, board });
  const play = () => gift({ id: board.id, board, title: board.title, who: '', received: notes,
    exit: () => button('← 미리 보기', () => render(), 'plain'), after: render }, true);
  function render(unroll = false) {
    show(button('← 처음으로', () => { preview = null; void start(); }, 'plain'),
      h('section', { className: 'next' }, artOf(draft.gift, 'sealed', ribbonOf(board.id)), h('div', {},
        h('span', { className: 'badge' }, GIFTS[draft.gift][0] + ' · 미리 보기'), h('h1', {}, board.title),
        h('p', { className: 'small' }, '제목과 연출만 이어져요. 아래 예시 편지는 새 종이에 들어가지 않아요.'),
        h('div', { className: 'actions start' }, button('연출로 보기', play), button('다시 꾸미기', () => tryFamily(draft))),
        button('로그인하고 만들기', previewLogin, 'primary'))), letters('', notes, unroll, board));
    scrollTo(0, 0);
  }
  render();
}
function welcome(member, notice = null) {
  setShown(null);
  account.hidden = false;
  account.textContent = '로그인';
  account.setAttribute('aria-label', '로그인');
  if (preview) return showPreview(preview);
  const personal = () => tryFamily();
  const classroom = () => login(start);
  const choose = () => {
    const box = dialog('누구와 함께할까요?',
      h('h3', {}, '가족·친구와 함께'), h('p', {}, '로그인 없이 제목과 선물 모양을 정하고 미리 볼 수 있어요.'),
      button('가족·친구용 만들기', () => { box.close(); personal(); }, 'primary'),
      h('h3', {}, '우리 반과 함께'), h('p', {}, '선생님 계정으로 로그인하세요. 교사 등록에는 카카오 연결과 교사 가입 코드가 필요해요.'),
      button('학급용 만들기', () => { box.close(); classroom(); }), button('닫기', () => box.close(), 'plain'));
  };
  show(notice, h('section', { className: 'hero' }, h('div', { className: 'pitch' }, h('h1', {}, '함께 쓰는', h('br'), '마음 한 장'),
    h('p', { className: 'lead' }, '가족과 친구, 우리 반의 마음을 모아 특별한 선물로 전해 보세요.'),
    member && h('p', { className: 'tip' }, '다시 로그인해 주세요.'),
    h('div', { className: 'actions start' }, button('롤링페이퍼 만들기', choose, 'primary big'), button('선물 체험하기', archive.demo)),
    h('p', { className: 'small' }, '만들어 공유할 때 로그인해요. 초대 링크를 받은 사람은 로그인 없이 편지를 쓸 수 있어요.'),
    archive.picker())),
  h('h2', {}, '누구와 함께할까요?'),
  h('section', { className: 'next' }, artOf('flower', 'sealed', 1), h('div', {}, h('h2', {}, '가족·친구와 함께'),
    h('p', {}, '생일이나 기념일에 링크 하나로 마음을 모아요. 링크를 아는 누구나 이름과 편지를 볼 수 있어요.'),
    h('p', { className: 'small' }, '일반 계정은 2개까지 만들 수 있고, 14일 뒤 자동 삭제돼요.'),
    button('가족·친구용 만들기', personal))),
  h('section', { className: 'next' }, artOf('crane', 'sealed', 1), h('div', {}, h('h2', {}, '우리 반과 함께'),
    h('p', {}, '학생별로 편지를 모으고 선생님이 확인한 뒤 공개해요. 학생은 위 로그인에서 학급 코드, 번호, 비밀번호를 입력하세요.'),
    h('p', { className: 'small' }, '교사 등록에는 카카오 연결과 교사 가입 코드가 필요해요.'),
    family.teacherGuide(), button('학급용 만들기', classroom))),
  family.local(),
  h('ol', { className: 'steps' }, STEPS.map(([picture, title, text]) => h('li', {}, art(picture), h('h2', {}, title), h('p', {}, text)))),
  h('section', { className: 'demo' }, h('h2', {}, '이렇게 모여요'), scroll('하늘이에게', SAMPLES.map(([body, color, stickers]) => paper({ body, color, stickers })))));
}

// ── 목록 ─────────────────────────────
function drawHome({ boards, teaches, className, students }, papers = null) {
  setShown(null); roster = students ?? null;
  const detail = board => {
    if (teaches) return board.waiting ? h('span', { className: 'todo' }, `확인할 글 ${board.waiting}개`) : h('span', { className: 'small' }, `모인 글 ${board.notes}개`);
    if (board.open) return h('span', { className: 'todo' }, '펼쳐 보기');
    if (!writingRules(board).progress) return null;
    return board.returned ? h('span', { className: 'todo' }, `다시 쓸 글 ${board.returned}개`) : h('span', { className: 'small' }, `내가 쓴 글 ${board.written}개`);
  };
  // 할 일이 있는 것부터: 쓰는 중인 것과 공개된 것을 나누고, 다시 쓸 글과 확인할 글이 있는 종이를 앞에 둔다.
  const todo = board => (teaches ? board.waiting : board.returned) ? 0 : 1, writing = boards.filter(board => !board.open).sort((a, b) => todo(a) - todo(b)), done = boards.filter(board => board.open), groups = writing.length && done.length ? [[teaches ? '함께 쓰는 중' : '글을 써 주세요', writing], [teaches ? '공개한 롤링페이퍼' : '열어 볼 수 있어요', done]] : [['', boards]];
  const canCreate = teaches && (!papers || (papers.limit === 30 && papers.held < papers.limit));
  show(!desk && teaches && family.leaving(boards, papers?.papers ?? []), h('div', { className: 'head' }, h('div', {}, h('p', { className: 'small' }, className), h('h1', {}, '우리 반 롤링페이퍼')), canCreate && boards.length > 0 && button('새 롤링페이퍼', () => settings(null), 'primary')),
    !desk && h('div', { className: 'actions' }, h('a', { className: 'plain', target: '_blank', rel: 'noopener noreferrer', href: storyOrigin() + '/class-desk?from=rolling' }, teaches ? '교사 페이지 · 학생 관리 · 접속 QR' : '학생 페이지 · 내 과제'), h('a', {className:'btn plain', target:'_blank',rel:'noopener noreferrer',href:'https://profile.knolquiz.com/'}, '내 프로필 꾸미기 ↗')),
    boards.length ? groups.map(([name, list]) => h('section', { className: 'group' }, name && h('h2', {}, name, h('span', {}, `${list.length}개`)), h('ul', { className: 'boards' }, list.map(board => h('li', {}, h('a', { href: `#/b/${board.id}` },
      artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(board.id)), h('span', { className: 'info' }, h('span', { className: 'badges' }, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), board.kind && board.kind !== 'each' && h('span', { className: 'badge kind' }, KINDS[board.kind][0])), h('strong', {}, board.title), detail(board), teaches && board.expiresAt && h('span', { className: 'small' }, family.ending(board)))))))))
      : h('section', { className: 'blank' }, art('empty'), h('h2', {}, '아직 롤링페이퍼가 없어요'), h('p', {}, teaches ? '하나를 만들면 우리 반 학생 모두의 종이가 한 번에 생겨요.' : '선생님이 만들면 여기에 나타나요.'), canCreate && button('새 롤링페이퍼', () => settings(null), 'primary big')), desk ? null : papers ? family.shelf(papers, true) : archive.picker());
}
/** kin 이 있으면 가족 롤링페이퍼의 설정이다: 창 이름과, 저장하는 일(알림 글을 돌려준다). */
function settings(board, kin = null) {
  const title = h('input', { id: 'f-title', maxLength: 40, required: true, value: board?.title ?? kin?.draft?.title ?? '', placeholder: kin ? '예: 할머니, 생신 축하해요' : '예: 5학년 1반, 고마웠어' });
  const guidance = h('textarea', { id: 'f-guide', maxLength: 200, rows: 3, value: board?.guidance ?? '', placeholder: kin ? '예: 함께한 일을 하나씩 떠올려 써 주세요.' : '예: 친구가 한 행동을 떠올리며 써 주세요.' });
  const opens = h('input', { id: 'f-open', type: 'datetime-local', value: toLocalInput(board?.opensAt ?? null) });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, board ? '저장' : '만들기'), choose = !kin && !board && Array.isArray(roster);
  let kind = 'each'; const targets = new Set(), id = board?.id ?? crypto.randomUUID();
  const able = kin ? true : board ? shown.stickers === true : choose, begun = !kin && board && shown.notes.some(note => note.from !== null || note.guest);
  const toggle = (name, text, on, off = false) => { const input = h('input', { type: 'checkbox', role: 'switch', checked: on, disabled: off }); return { input, row: h('label', {}, h('b', {}, name), input, h('span', { className: 'small' }, text)) }; };
  const auto = toggle('자동 승인', '학생이 쓴 글을 바로 통과시켜요. 거친 말이 보이는 글과 로그인 없이 쓴 글은 그래도 선생님이 확인해요.', board?.auto === true);
  const named = toggle('받는 학생에게 쓴 사람 이름 보여 주기', begun && !board.named ? '이름을 숨긴다고 알고 쓴 글이 있어 이제 켤 수 없어요.' : '끄면 친구에게는 익명이에요. 선생님은 언제나 볼 수 있어요. 켜면 쓰기 전에 학생에게 알려요.', board?.named === true, begun && !board.named);
  const guest = toggle('로그인 없이도 쓰기', '같은 반 학생은 로그인한 계정으로 써요. 링크가 있으면 비회원도 쓰고 받는 학생의 번호와 이름을 볼 수 있어요. 반 전체가 하나인 종이는 공개되면 읽을 수도 있어요. 끄면 링크가 바로 닫혀요.', !!board?.link);
  const style = lookOf(board ?? (kin && { options: FAMILY_LOOK })), gifts = giftPicker(kin?.draft?.gift ?? style.gift), dates = toggle('쓴 날짜 보여 주기', '날짜만 보이고 시각은 보이지 않아요. 글마다 따로 바꿀 수도 있어요.', style.dates), decorate = toggle('스티커 쓰기', '끄면 글만 쓸 수 있어요.', style.decorate);
  const select = (id, name, list, value) => { const box = h('select', { id }, list.map(([key, text]) => h('option', { value: key, selected: key === value }, text))); return { box, row: h('div', {}, h('label', { htmlFor: id }, name), box) }; };
  const order = select('f-order', '글을 놓는 차례', Object.entries(ORDERS), style.order), length = select('f-length', '한 글의 길이', LENGTHS.map(size => [size, `${size}자까지`]), style.length);
  let rod = style.look; const looks = h('fieldset', { className: 'looks pick' }, h('legend', {}, '글을 붙이는 족자'), Object.entries(LOOKS).map(([key, name]) => h('label', { className: `look-${key}` }, h('input', { type: 'radio', name: 'look', value: key, checked: key === rod, onchange: () => { rod = key; } }), h('i', { 'aria-hidden': 'true' }), h('span', {}, name))));
  let hand = style.hand; const hands = h('fieldset', { className: 'looks hands pick' }, h('legend', {}, '글씨체'), Object.entries(HANDS).map(([key, { name }]) => h('label', { 'data-hand': key }, h('input', { type: 'radio', name: 'hand', value: key, checked: key === hand, onchange: () => { hand = key; } }), h('b', { 'aria-hidden': 'true' }, '고마워'), h('span', {}, name))));
  const who = h('fieldset', { className: 'who', hidden: true }, h('legend', {}, '누가 받나요?'), (roster ?? []).map(student => h('label', {}, h('input', { type: 'checkbox', onchange: event => { if (event.target.checked) targets.add(student.id); else targets.delete(student.id); } }), h('span', {}, label(student)))));
  const kinds = h('fieldset', { className: 'kinds pick' }, h('legend', {}, '어떻게 쓸까요?'), Object.entries(KINDS).map(([key, [name, text]]) => h('label', {}, h('input', { type: 'radio', name: 'kind', value: key, checked: key === kind, onchange: () => pickKind(key) }), h('b', {}, name), h('span', { className: 'small' }, text))));
  const mode = select('f-mode', '친구에게 쓰는 방식', [['both', '순서대로 쓰기 + 자유 쓰기'], ['round', '순서대로 쓰기만 허용'], ['free', '자유 쓰기만 허용']], style.mode ?? 'both');
  mode.row.append(h('p', { className: 'small' }, '순서대로 쓰면 내 다음 번호부터 한 바퀴 돌아요. 자유 쓰기는 친구를 직접 골라요. 둘 다 잠시 막으려면 활동 화면에서 쓰기 멈추기를 누르세요.'));
  const progress = toggle('내 작성 현황 보여 주기', '학생에게 진행률과 본인이 쓴 번호 요약을 보여 줘요. 선생님은 항상 조회할 수 있어요.', style.showProgress !== false);
  const hints = toggle('글쓰기 도움 보여 주기', '참고 문구와 편지 쓰는 법을 보여 줘요.', style.showHints !== false);
  const edit = toggle('제출한 글 수정 허용', '학생 계정으로 쓴 글에 적용돼요. 꺼 두어도 선생님이 돌려보낸 글은 다시 쓸 수 있어요.', style.allowEdit !== false);
  const erase = toggle('제출한 글 삭제 허용', '학생 계정으로 쓴 본인 글에만 적용돼요.', style.allowErase !== false);
  const permissions = () => ({ mode: mode.box.value, showProgress: progress.input.checked, showHints: hints.input.checked, allowEdit: edit.input.checked, allowErase: erase.input.checked });
  const useNumbers = h('input', { type: 'checkbox', checked: !!board?.quickSize || (choose && !roster.length), disabled: choose && !roster.length });
  const size = h('input', { id: 'f-size', type: 'number', min: 2, max: 40, required: true, value: 22 });
  const simple = () => !!board?.quickSize || (choose && kind === 'each' && useNumbers.checked);
  const countRow = h('div', {}, h('label', { htmlFor: 'f-size' }, '학생 수 (2~40명)'), size,
    h('p', { className: 'small' }, '1번부터 차례로 만들어요. 같은 반 학생은 로그인한 번호로, 비회원은 직접 고른 번호로 써요. 읽을 때는 개인 열람 카드가 필요해요.'));
  const numbers = h('div', {}, h('label', { className: 'check' }, useNumbers, '간편 모드 · 학생 계정 없이 번호로 쓰기'), countRow);
  const openLabel = h('label', { htmlFor: 'f-open' });
  const openHelp = h('p', { className: 'small' }, '정하면 그때까지 가족에게 글이 보이지 않고, 그날 연출과 함께 열려요. 비워 두면 쓰는 대로 모두에게 보여요.');
  function updateMode() {
    mode.row.hidden = (board?.kind ?? kind) !== 'each';
    numbers.hidden = kind !== 'each';
    size.disabled = countRow.hidden = !simple() || !!board;
    auto.row.hidden = simple();
    guest.row.hidden = simple() && !board;
    openLabel.textContent = kin ? '깜짝 편지로 열 날과 시각 (선택)' : simple() ? '편지를 공개할 날과 시각 (선택)' : '공개할 날과 시각 (선택)';
    if (!kin) openHelp.textContent = simple() ? '공개하면 학생이 개인 열람 카드로 자기 편지를 볼 수 있어요.' : '그때까지 학생은 받은 글을 볼 수 없어요. 비워 두면 선생님이 직접 열어요.';
  }
  useNumbers.addEventListener('change', updateMode);
  if (choose && !roster.length) {
    kinds.querySelector('[value=some]').disabled = true;
    kinds.querySelector('[value=class]').disabled = true;
  }
  updateMode();
  function pickKind(key) { if (!roster.length && key !== 'each') return; kind = key; kinds.querySelector(`[value=${key}]`).checked = true; who.hidden = key !== 'some'; updateMode(); }
  const form = h('form', { onsubmit: async event => {
    event.preventDefault(); if (save.disabled) return;
    if (!title.value.trim()) { error.textContent = '제목을 써 주세요.'; title.focus(); return; }
    if (choose && kind === 'some' && !targets.size) { error.textContent = '받을 학생을 한 명 이상 골라 주세요.'; return; }
    save.disabled = true; error.textContent = '';
    const input = { title: title.value, guidance: guidance.value, opensAt: fromLocalInput(opens.value), ...(able ? { ...(kin ? {} : { auto: !simple() && auto.input.checked, named: named.input.checked, guest: (choose && simple()) || guest.input.checked }), options: { ...(!kin && permissions()), gift: gifts.value, dates: dates.input.checked, look: rod, hand, order: order.box.value, decorate: decorate.input.checked, length: Number(length.box.value) } } : {}) };
    try {
      if (kin) { const done = await kin.save(id, input); box.close(); say(done); return; }
      if (board) await change(id, '/update', input); else { await call('/boards', { id, ...input, ...(choose ? { kind, ...(simple() ? { quickSize: Number(size.value) } : {}), targets: kind === 'some' ? [...targets] : [] } : {}) }); location.hash = `#/b/${id}`; }
      box.close(); say(board ? '저장했어요.' : simple() ? '만들었어요. 참여 링크를 복사해 주세요.' : '만들었어요. 학생이 로그인하면 바로 보여요.');
    } catch (problem) { error.textContent = messageOf(problem); save.disabled = false; }
  } }, h('div', { className: 'starters', role: 'group', 'aria-label': '어떤 날인가요' }, h('p', {}, '어떤 날인가요? 고르면 제목과 안내를 채워 드려요.'), (kin ? FAMILY_OCCASIONS : OCCASIONS.filter(day => (choose && roster.length) || day.kind === 'each')).map(day => h('button', { type: 'button', onclick: () => { title.value = day.title; guidance.value = day.guidance; if (choose) pickKind(day.kind); } }, day.name))),
  !board && h('p', { className: 'tip' }, kin?.policy ?? '학년도가 끝난 뒤 4월 1일에 서버에서 자동 삭제돼요.'),
  choose && kinds, choose && numbers, choose && who, h('label', { htmlFor: 'f-title' }, '제목'), title, h('label', { htmlFor: 'f-guide' }, kin ? '함께 쓰는 사람에게 보일 안내 (선택)' : '학생에게 보일 안내 (선택)'), guidance,
  openLabel, opens, openHelp,
  able && !kin && h('fieldset', {}, h('legend', {}, '학생 화면과 쓰기 권한'), mode.row,
    h('div', { className: 'switches' }, progress.row, hints.row, edit.row, erase.row)),
  able && gifts.row, able && hands, able && h('div', { className: 'switches' }, kin ? dates.row : [auto.row, named.row, dates.row, guest.row]),
  able && h('details', { className: 'how more' }, h('summary', {}, '더 꾸미기: 족자, 차례, 길이, 스티커'), looks, order.row, length.row, h('div', { className: 'switches' }, decorate.row)),
  error, h('div', { className: 'actions' }, button('취소', () => box.close(), 'plain'), save));
  const box = dialog(kin ? kin.name : board ? '롤링페이퍼 설정' : '새 롤링페이퍼', form); title.focus();
}

const back = () => h('a', { className: 'back', href: '#/' }, '← 목록');
// ── 선생님 ─────────────────────────────
function teacherBoard(data) {
  // people 은 받는 이(학생마다, 고른 학생, 또는 우리 반 하나), students 는 쓰는 이다.
  const { board, students, notes } = data, people = data.recipients ?? students, shared = board.kind === 'class', id = board.id, waiting = notes.filter(note => note.status === 'waiting'), counts = countsFor([...new Map([...students, ...people].map(one => [one.id, one])).values()], notes), given = counts.filter(one => people.some(to => to.id === one.id)), writing = counts.filter(one => students.some(from => from.id === one.id));
  if (board.quickSize) {
    for (const writer of writing) {
      const record = writingRecord(board, people, writer, notes);
      writer.written = people.length - 1 - record.missing.length;
    }
  }
  const flagged = new Map(notes.filter(note => note.status !== 'returned').map(note => [note, concernsOf(note, notes)]).filter(([, found]) => found.length));
  const nameOf = new Map(counts.map(one => [one.id, label(one)])), redraw = () => teacherBoard(shown);
  const review = async (status, list) => {
    let skipped = 0;
    for (const part of batches(list)) skipped += (await change(id, '/review', { status, notes: part.map(({ id, revision }) => ({ id, revision })) })).skipped;
    say(skipped ? `그 사이 학생이 고친 글 ${skipped}개는 그대로 두었어요. 다시 읽어 주세요.` : status === 'approved' ? '확인했어요.' : '학생에게 돌려보냈어요.');
  };
  const stateOf = note => note.status === 'approved' ? '확인 완료' : note.status === 'returned' ? '돌려보냄' : '확인 대기';
  function byline(note) {
    if (!look.writers) return null;
    const from = accountWriter(note, nameOf);
    const name = from ? [nameOf.get(from), note.writerName].filter(Boolean).join(' ') : note.guest || teacherWriter(note, nameOf);
    const source = from ? '학생 계정' : note.guest ? '링크 · 직접 입력' : '';
    const content = [h('span', {}, '쓴 사람'), h('strong', {}, name), source && h('small', {}, source)];
    if (!from || shared || look.sent) return h('div', { className: 'author-line' }, content);
    return h('button', { type: 'button', className: 'author-line', 'aria-label': name + ' 쓴 편지 모아 보기',
      onclick: () => { look.student = from; look.tab = 'people'; look.sent = true; redraw(); main.querySelector('.student-picker')?.focus(); } },
      content, h('span', { 'aria-hidden': 'true' }, '›'));
  }
  const card = note => h('article', { className: 'review' }, byline(note), paper(note), h('footer', {}, flagged.has(note) && h('p', { className: 'flags' }, flagged.get(note).map(key => h('span', { className: key }, FLAGS[key]))), h('p', { className: 'meta' }, `${nameOf.get(note.to)}에게`, note.updatedAt && ` · ${dayText(dayOf(note.updatedAt))}`, look.tab !== 'check' && ` · ${stateOf(note)}`),
    board.options && h('label', { className: 'check date' }, h('input', { type: 'checkbox', checked: note.showDate ?? board.options.dates, onchange: async event => { const box = event.target, on = box.checked, back = holdPlace(box); box.disabled = true; try { await change(id, '/date', { note: note.id, shown: on === board.options.dates ? null : on }); say(on ? '이 글의 쓴 날짜를 보여 줘요.' : '이 글의 쓴 날짜를 숨겨요.'); } catch (problem) { box.checked = !on; box.disabled = false; say(messageOf(problem)); } back(); } }), '날짜 보이기'),
    (note.from !== null || note.guest) && h('div', { className: 'actions' }, note.status !== 'returned' && act(board.open ? '숨기기' : '돌려보내기', () => review('returned', [note]), 'plain'), note.status !== 'approved' && act('확인', () => review('approved', [note]), 'soft'))));
  const tab = (key, text) => h('button', { type: 'button', className: 'tab', 'aria-pressed': String(look.tab === key), onclick: () => { look.tab = key; look.student = null; look.sent = false; redraw(); main.querySelector('.tab[aria-pressed=true]').focus({ preventScroll: true }); } }, text);
  const writers = h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: look.writers, onchange: event => { look.writers = event.target.checked; look.sent = false; if (!look.writers && !people.some(s => s.id === look.student)) look.student = null; redraw(); main.querySelector('.tabs [type=checkbox]').focus({ preventScroll: true }); } }), '교사 화면에 쓴 사람 표시');
  const chosen = look.tab !== 'progress' && counts.find(student => student.id === (shared ? 'class' : look.student));
  const odd = waiting.filter(note => flagged.has(note)), fine = waiting.filter(note => !flagged.has(note)), care = shared ? [] : needCare(given, students.length), silent = writing.filter(student => !student.written);
  const invite = link => { const url = `${location.origin}${desk ? '/' : location.pathname}#/g/${link}`, box = h('input', { readOnly: true, value: url, 'aria-label': '초대 링크', onfocus: event => event.target.select() });
    return h('section', { className: 'panel' }, h('h2', {}, board.quickSize ? '간편 모드 참여 링크' : '로그인 없이 쓰는 링크'), h('p', { className: 'small' }, board.quickSize && board.open ? '먼저 개인 열람 카드를 나눠 주세요. 공통 링크에서는 내 번호와 열람번호로, 개인 QR로는 바로 열어요.' : '같은 반 학생이 로그인하면 학생 계정으로 연결돼요. 로그인 없이 쓴 글은 항상 선생님 확인을 거쳐요.'), h('div', { className: 'share' }, box, button('복사', async () => { try { await navigator.clipboard.writeText(url); say('링크를 복사했어요.'); } catch { box.select(); say('링크를 골라 두었어요. 복사해 주세요.'); } }))); };
  const go = (tab, student = null) => { Object.assign(look, { tab, student, sent: false }); redraw(); scrollTo(0, 0); };
  let body;
  if (look.tab === 'progress' && !look.writers) {
    body = [h('p', { className: 'tip' }, '작성자를 가렸어요. 학생별 작성 현황을 보려면 ‘교사 화면에 쓴 사람 표시’를 켜 주세요.')];
  } else if (look.tab === 'progress') {
    const details = h('div', { 'aria-live': 'polite' });
    const choose = h('select', { 'aria-label': '쓴 학생 선택', onchange: showWriter },
      h('option', { value: '' }, '쓴 학생 선택'), students.map(s => h('option', { value: s.id, selected: s.id === look.student }, label(s))));
    function showWriter() {
      const student = students.find(s => s.id === choose.value);
      look.student = student?.id ?? null;
      if (!student) { details.replaceChildren(); return; }
      const rows = writingRecord(board, people, student, notes);
      const group = (name, list) => h('div', {}, h('h3', {}, name + ' · ' + list.length + '명'),
        h('p', {}, list.length ? list.map(s => s.number + '번').join(', ') : '없음'));
      details.replaceChildren(h('h2', {}, label(student) + ' · ' + (rows.approved.length + rows.waiting.length) + '명에게 제출'),
        button('쓴 편지 모아 보기', () => { look.tab = 'people'; look.sent = true; redraw(); main.querySelector('.student-picker')?.scrollIntoView({ block: 'nearest' }); }),
        group('아직 안 씀', rows.missing), group('다시 쓰기', rows.returned), group('확인 대기', rows.waiting), group('확인 완료', rows.approved));
    }
    showWriter();
    body = [h('section', { className: 'panel' }, h('h2', {}, '누구에게 썼나요?'),
      h('p', { className: 'small' }, board.quickSize ? '학생 계정으로 쓴 글과 직접 고른 번호로 쓴 글을 함께 집계해요. 쓴 편지에서 구분할 수 있어요.' : '학생 계정으로 작성한 글만 보여요. 로그인 없이 보낸 글은 포함하지 않아요.'),
      choose, details)];
  } else if (look.tab === 'now') {
    const next = board.open ? ['공개했어요', board.quickSize ? '개인 열람 카드를 나눠 주면 학생이 자기 편지를 열 수 있어요.' : `${taleOf(board).each} 인쇄해 두면 오래 간직할 수 있어요.`, board.quickSize ? null : button('모두 인쇄', () => printPapers(data, people), 'primary')]
      : waiting.length ? [`읽을 글이 ${waiting.length}개 있어요`, odd.length ? `그중 ${odd.length}개는 먼저 살펴보면 좋아요.` : '읽고 확인한 글만 학생에게 전해져요.', button('글 읽으러 가기', () => go('check'), 'primary')]
      : board.quickSize ? ['간편 모드 · ' + board.quickSize + '명', '공통 링크를 학급에만 공유하세요. 같은 반 학생은 로그인한 계정으로, 비회원은 직접 고른 번호로 써요. 공개 전에 열람 카드를 인쇄해 두세요.', null]
      : !notes.length ? ['학생이 쓰기를 기다리고 있어요', '학생이 놀퀴즈 아이디로 로그인하면 바로 쓸 수 있어요. 아래 수업 안내를 참고해 주세요.', null]
      : care.length ? [`글이 적은 학생이 ${care.length}명 있어요`, '공개하기 전에 선생님이 한마디 써 주거나, 친구들에게 써 달라고 말해 주세요.', button('학생별로 보기', () => go('people'), 'primary')]
      : ['공개할 준비가 됐어요', '모두가 글을 받았고 확인도 마쳤어요.', null];
    const names = (list, empty) => list.length ? h('ul', { className: 'names' }, list.map(student => h('li', {}, people.some(to => to.id === student.id) ? h('button', { type: 'button', onclick: () => go('people', student.id) }, label(student)) : h('span', {}, label(student))))) : h('p', { className: 'small' }, empty);
    const tile = (count, text, tab) => h('li', {}, h('button', { type: 'button', onclick: () => go(tab) }, h('b', {}, String(count)), h('span', {}, text)));
    body = [h('section', { className: 'next' }, notes.length || board.open ? artOf(lookOf(board).gift, board.open ? 'sealed' : 'open', ribbonOf(id)) : art('empty'), h('div', {}, h('p', { className: 'small' }, '다음 할 일'), h('h2', {}, next[0]), h('p', {}, next[1]), next[2])),
      h('ul', { className: 'tiles' }, tile(notes.length, '모인 글', 'people'), tile(waiting.length, '확인할 글', 'check'), tile(odd.length, '먼저 살펴볼 글', 'check'), tile(students.length - silent.length, `쓴 학생 (모두 ${students.length}명)`, 'people')),
      h('div', { className: 'two' }, h('section', { className: 'panel' }, h('h2', {}, `아직 안 쓴 학생 ${silent.length}명`), names(silent, '모두 한 번 이상 썼어요.')),
        !shared && h('section', { className: 'panel' }, h('h2', {}, `글이 적은 학생 ${care.length}명`), h('p', { className: 'small' }, `받은 글이 ${FEW}개보다 적어요. 선생님에게만 보여요.`), names(care, '모두 넉넉히 받았어요.'))),
      notes.some(n => n.status === 'approved') && h('section', { className: 'panel' }, h('h2', {}, '우리 반 편지 간직하기'), h('p', { className: 'small' }, '승인한 글만 받는 사람별로 모아요. 학생 이름이 든 파일이니 선생님 기기에만 보관해 주세요.'),
        button('우리 반 파일 저장', () => archive.download(board, people.map(student => ({ who: label(student), notes: asReceived(student, notes.filter(n => n.to === student.id && n.status === 'approved')) })).filter(sheet => sheet.notes.length), 'class'))),
      board.link && (!board.open || board.quickSize) && invite(board.link), board.expiresAt && family.keepPanel(board, keep => change(id, '/keep', { keep })),
      h('details', { className: 'panel' }, h('summary', {}, '수업에서 이렇게 해 보세요 (약 30분)'), h('ol', { className: 'lesson' }, h('li', {}, h('b', {}, '떠올리기 5분'), ' 짝과 함께 올해 고마웠던 일을 하나씩 말해 보게 해 주세요.'), h('li', {}, h('b', {}, '본보기 보기 5분'), ' “고마워, 잘 지내”와 “줄넘기 연습할 때 숫자를 세 줘서 고마웠어”를 견주어 보게 해 주세요.'), h('li', {}, h('b', {}, '쓰기 15분'), ' ‘순서대로 쓰기’는 내 다음 번호부터 한 바퀴 돌아요. ‘자유 쓰기’로 원하는 친구를 직접 고를 수도 있어요.'), h('li', {}, h('b', {}, '살펴보기 5분'), ' 글이 적은 학생에게 선생님이 먼저 한마디 써 주세요.')))];
  } else if (look.tab === 'check') body = waiting.length ? [h('div', { className: 'bar' }, h('p', {}, '읽고 확인한 글만 공개돼요.', odd.length > 0 && ' 먼저 살펴볼 글을 위에 모았어요.'), fine.length > 0 && act(odd.length ? `나머지 ${fine.length}개 모두 확인` : `${fine.length}개 모두 확인`, () => review('approved', fine), 'primary')),
      odd.length > 0 && h('section', { className: 'care' }, h('h2', {}, `먼저 살펴볼 글 ${odd.length}개`), h('p', { className: 'small' }, '자동으로 찾은 것이라 틀릴 수 있어요. 괜찮으면 그대로 확인해 주세요.'), h('div', { className: 'notes' }, odd.map(card))), h('div', { className: 'notes' }, fine.map(card))].filter(Boolean)
    : [h('div', { className: 'blank' }, notes.length ? artOf(lookOf(board).gift, 'open', ribbonOf(id)) : art('empty'), h('p', {}, notes.length ? '확인할 글을 모두 읽었어요.' : '아직 학생이 쓴 글이 없어요. 학생이 로그인하면 바로 쓸 수 있어요.'))];
  else if (chosen) {
    const got = notes.filter(note => note.to === chosen.id), own = got.find(note => note.from === null && !note.guest), ready = got.filter(note => note.status === 'approved');
    const canReceive = people.some(s => s.id === chosen.id);
    const sentByStudent = !shared && look.writers ? authoredNotes(board, chosen, notes) : [];
    const outgoing = !shared && look.writers && (look.sent || !canReceive);
    const switchView = (text, sent) => h('button', { type: 'button', className: 'tab', 'aria-pressed': String(outgoing === sent),
      onclick: () => { look.sent = sent; redraw(); } }, text);
    const selected = outgoing ? sentByStudent : got;
    const studentPicker = !shared && h('select', { className: 'student-picker', 'aria-label': '편지를 볼 학생', onchange: event => {
      look.student = event.target.value;
      look.sent = outgoing;
      redraw(); main.querySelector('.student-picker')?.focus({ preventScroll: true });
    } }, (look.writers ? students : people).map(s => h('option', { value: s.id, selected: s.id === chosen.id }, label(s))));
    body = [h('div', { className: 'bar' }, studentPicker || h('h2', {}, label(chosen)),
      h('div', { className: 'actions' }, !shared && button('학생 목록', () => go('people')), !board.quickSize && data.stickers && !shared && students.some(one => one.id === chosen.id) && !board.open && act(data.blocked?.includes(chosen.id) ? '쓰기 제한 풀기' : '쓰기 제한', async () => { const on = !data.blocked?.includes(chosen.id); await change(id, '/block', { to: chosen.id, blocked: on }); say(on ? `${label(chosen)}의 쓰기를 제한했어요.` : '다시 쓸 수 있어요.'); }))),
      !shared && h('div', { className: 'tabs', role: 'group', 'aria-label': '학생별 편지' },
        canReceive && switchView('받은 편지 ' + got.length, false), look.writers && switchView('쓴 편지 ' + sentByStudent.length, true)),
      outgoing && h('p', { className: 'small' }, board.quickSize ? '각 편지에 학생 계정과 직접 입력을 구분해 표시해요. 직접 입력한 번호는 본인 인증을 거치지 않았어요.' : '이 학생 계정으로 쓴 편지예요. 비회원 글은 포함하지 않아요.'),
      !outgoing && canReceive && h('div', { className: 'actions' },
        got.length > 0 && button('교사용 전체 편지 보기', () => teacherSheet(chosen, got), 'soft'),
        ready.length > 0 && button('학생 화면 미리 보기', () => preview(chosen, ready)),
        ready.length > 0 && button('이 종이 파일 저장', () => archive.download(board, [{ who: label(chosen), notes: asReceived(chosen, ready) }], 'class')), ready.length > 0 && button('저장하고 보내기', () => save({ board, who: label(chosen), received: asReceived(chosen, ready) })), button('이 종이 인쇄', () => printPapers(data, [chosen])), !board.quickSize && button(own ? '내 글 고치기' : '선생님도 쓰기', () => write(id, chosen, own ?? null, true), 'primary')),
      selected.length ? h('div', { className: 'notes' }, selected.map(card))
        : h('p', { className: 'tip' }, outgoing ? '아직 쓴 편지가 없어요.' : canReceive ? '아직 받은 편지가 없어요.' : '이 학생은 받는 명단에 없어요.')];
  } else {
    const rest = given.filter(student => !care.includes(student));
    const person = student => h('li', {}, h('button', { type: 'button', className: 'person', onclick: () => { look.student = student.id; look.sent = false; redraw(); main.querySelector('.student-picker')?.scrollIntoView({ block: 'nearest' }); } }, h('strong', {}, label(student), data.blocked?.includes(student.id) && ' · 쓰기 제한'),
      h('span', { className: 'chips', 'aria-hidden': 'true' }, notes.filter(note => note.to === student.id && note.status !== 'returned').slice(0, 24).map(note => h('i', { className: `c${note.color}` }))),
      h('span', { className: 'small' }, shared ? `모인 글 ${student.received}` : !people.some(s => s.id === student.id) ? `쓴 글 ${student.written}` : `받은 글 ${student.received}` + (look.writers ? ` · 쓴 글 ${student.written}` : ''))));
    const writersOnly = writing.filter(s => !people.some(person => person.id === s.id));
    body = [look.writers && writersOnly.length > 0 && h('section', {}, h('h2', {}, '편지만 쓰는 학생'), h('ul', { className: 'people' }, writersOnly.map(person))),
      care.length > 0 && h('section', { className: 'care' }, h('h2', {}, `글이 적은 학생 ${care.length}명`), h('p', { className: 'small' }, `받은 글이 ${FEW}개보다 적어요. 이 안내는 선생님에게만 보여요.`), h('ul', { className: 'people' }, care.map(person))),
      rest.length > 0 && h('section', {}, care.length > 0 && h('h2', {}, '다른 학생'), h('ul', { className: 'people' }, rest.map(person)))];
  }
  // 교사가 펼쳐 보는 원본과 학생에게 전달하는 내용은 별개다. 인쇄와 내보내기에는 이 화면을 쓰지 않는다.
  function teacherSheet(student, list) {
    const display = () => show(button('← 학생별로 돌아가기', redraw, 'leave'),
      h('div', { className: 'head' }, h('div', {}, h('b', { className: 'badge' }, '교사용 · 전체 편지'), h('h1', {}, board.title)),
        h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: look.writers,
          onchange: e => { look.writers = e.target.checked; display(); main.querySelector('.head input')?.focus({ preventScroll: true }); } }),
          '교사 화면에 쓴 사람 표시')),
      h('p', { className: 'tip' }, '확인 대기와 돌려보낸 글까지 보여요. 학생에게는 확인 완료된 편지만 전달돼요.'),
      letters(label(student), asGiven(list, board), false, board, note =>
        h('div', { className: 'teacher-sign' }, byline(note), h('span', { className: 'small' }, stateOf(note)))));
    display(); scrollTo(0, 0);
  }
  /** 받는 학생에게 주는 것만 남긴다. 쓴 사람은 이름을 공개할 때만 들어간다. */
  function asReceived(student, list) { return asGiven(list, board).map(note => ({ id: note.id, body: note.body, color: note.color, stickers: note.stickers, date: note.date, teacher: note.from === null && !note.guest, by: board.named ? note.guest ?? nameOf.get(note.from) : null })); }
  /** 학생이 볼 장면을 선생님도 그대로 본다. */
  const preview = (student, list) => {
    const received = asReceived(student, list), exit = () => button('← 선생님 화면으로', redraw, 'leave');
    const scene = again => gift({ id, board, title: board.title, who: label(student), received, exit, after: unroll => show(exit(), h('div', { className: 'head' }, h('h1', {}, board.title), h('div', { className: 'actions' }, button(taleOf(board).again, () => scene(true)))), letters(label(student), received, unroll, board)) }, again);
    scene();
  };
  // 읽을 글이나 채울 글이 남아 있으면 그 일이 먼저다. 노란 단추가 한 화면에 둘이 되지 않게 한다.
  const ready = notes.length > 0 && !waiting.length && !care.length && !chosen;
  show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badges' }, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), board.kind && board.kind !== 'each' && h('span', { className: 'badge kind' }, board.kind === 'some' ? `${people.map(label).join(', ')}에게` : KINDS.class[0])), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance)),
    h('div', { className: 'actions' }, act('새로 고침', () => route(), 'plain'), button('설정', () => settings(board)), board.quickSize && act('개인 열람 카드 인쇄', async () => {
        const active = () => shown === data && boardId() === id;
        const { showCards } = await import('./reading-cards.mjs');
        if (!active()) return;
        const { cards } = await call('/boards/' + id + '/cards', {});
        if (active()) showCards(board, cards, { h, dialog, button, call, messageOf, active });
      }, board.open ? 'primary' : 'soft'), button(board.quickSize ? '편지 모두 인쇄' : '모두 인쇄', () => printPapers(data, people)),
      data.stickers && !board.open && act(board.locked ? '쓰기 다시 열기' : '쓰기 멈추기', async () => { await change(id, '/lock', { locked: !board.locked }); say(board.locked ? '다시 쓸 수 있어요.' : '학생은 이제 읽기만 할 수 있어요.'); }),
      board.open ? act('공개 멈추기', () => change(id, '/update', { title: board.title, guidance: board.guidance, opensAt: null }))
        : button('지금 공개', () => { const pick = board.options && giftPicker(board.options.gift); ask('지금 공개할까요?', waiting.length ? `아직 확인하지 않은 글 ${waiting.length}개는 보이지 않아요. 공개하면 학생은 더 쓸 수 없어요.` : '학생이 자기가 받은 글을 볼 수 있어요. 공개하면 더 쓸 수 없어요.', '공개', () => change(id, '/open', pick ? { options: { gift: pick.value } } : {}), pick?.row); }, ready ? 'primary' : ''))),
    students.length ? null : h('p', { className: 'tip' }, '학급 명단이 비어 있어요. 계정 없이 쓰려면 새 롤링페이퍼에서 간편 모드를 선택하세요. ', desk ? '관리창을 닫고 학생 메뉴를 선택하세요.' : h('a', { href: `${storyOrigin()}/teacher?tab=students` }, '학생 만들러 가기')),
    h('div', { className: 'bar tabs' }, h('div', { role: 'group', 'aria-label': '보기' }, tab('now', '한눈에'), tab('check', `확인할 글 ${waiting.length}`), tab('people', shared ? '우리 반 종이' : `학생별 ${look.writers ? students.length : people.length}`), !shared && tab('progress', '작성 현황')), writers), ...body,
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
  const area = h('div', { id: 'print' }, sheets.map(sheet => h('section', { className: `page ${sheet.notes.length <= 8 ? 'few' : ''}` }, h('header', {}, sheet.who && h('p', { className: 'to' }, `${sheet.who}에게`), h('h1', {}, sheet.title)),
    h('div', { className: 'notes' }, sheet.notes.map(note => paper(note, signed(note)))))));
  document.body.append(area);
  addEventListener('afterprint', () => area.remove(), { once: true });
  window.print();
}

// ── 학생 ─────────────────────────────
const opened = id => { try { return sessionStorage.getItem(`opened-${me?.personId ?? 'guest'}-${id}`) === '1'; } catch { return false; } };
const remember = id => { try { sessionStorage.setItem(`opened-${me?.personId ?? 'guest'}-${id}`, '1'); } catch { /* 저장을 막은 브라우저에서는 매번 펼친다. */ } };
const giftPicker = chosen => { const pick = { value: chosen }; pick.row = h('fieldset', { className: 'gifts pick' }, h('legend', {}, '어떤 모습으로 전할까요?'), Object.entries(GIFTS).map(([key, [name, text]]) => h('label', {}, h('input', { type: 'radio', name: 'gift', value: key, checked: key === chosen, onchange: () => { pick.value = key; } }), artOf(key, 'sealed', 0), h('b', {}, name), h('span', { className: 'small' }, text)))); return pick; };
function studentBoard({ board, me: self, students, received }, unroll = false) {
  const jarOf = again => gift({ id: board.id, board, title: board.title, who: label(whose), received, exit: back, seen: () => remember(board.id), after: unroll => studentBoard(shown, unroll) }, again);
  const rules = writingRules(board);
  const mine = students.filter(student => student.note), written = mine.length, shared = board.kind === 'class', whose = shared ? students[0] ?? { number: 0, name: '우리 반' } : self;
  if (board.open) {
    if (received.length && !opened(board.id)) return jarOf();
    return show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badge open' }, '공개됨'), h('h1', {}, board.title)), received.length > 0 && h('div', { className: 'actions' }, button(taleOf(board).again, () => jarOf(true)), button('인쇄', () => print([{ title: board.title, who: label(whose), notes: received }])))),
      received.length ? letters(label(whose), received, unroll, board)
        : h('div', { className: 'blank' }, art('empty'), h('p', {}, board.kind === 'some' ? '고른 친구에게 전해지는 롤링페이퍼예요. 내가 쓴 글은 잘 전해졌어요.' : '아직 열린 글이 없어요. 선생님께 말씀드려 주세요.')),
      rules.progress && written > 0 && h('details', {}, h('summary', {}, `내가 쓴 글 ${written}개`), h('div', { className: 'notes' }, mine.map(student => paper(student.note, h('p', { className: 'meta' }, `${label(student)}에게`))))));
  }
  const closed = board.locked ? '선생님이 쓰기를 잠시 멈췄어요. 다시 열리면 이어서 쓸 수 있어요.' : board.blocked ? '지금은 글을 쓸 수 없어요. 선생님께 여쭤보세요.' : '';
  const returned = mine.filter(student => student.note.status === 'returned').length;
  show(back(), h('div', { className: 'head with-pic' }, h('div', {}, h('span', { className: `badge ${phase(board).key}` }, phase(board).text), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance)), artOf(lookOf(board).gift, 'open', ribbonOf(board.id), 'jarpic')),
    h('p', { className: 'tip' }, h('b', {}, board.named ? (board.quickSize ? '친구에게 내 번호가 보여요.' : '이 롤링페이퍼는 친구에게 내 이름이 보여요.') : '친구에게는 누가 썼는지 보이지 않아요.'), board.named ? '' : ' 담임 선생님은 누가 썼는지 볼 수 있어요.', lookOf(board).dates && ' 쓴 날짜도 함께 보여요.', taleOf(board).tip),
    closed && h('p', { className: 'tip stop' }, closed),
    students.length > 0 && h('div', { className: 'bar' }, rules.progress && h('div', { className: 'progress' }, h('h2', {}, shared ? (written ? '우리 반 종이에 글을 붙였어요!' : '우리 반 종이에 글을 하나 붙여 주세요') : written && written === students.length && !returned ? '모두에게 썼어요!' : `${students.length}명 중 ${written}명에게 썼어요`), h('progress', { max: students.length || 1, value: written, 'aria-label': '쓴 친구' }), returned > 0 && h('p', { className: 'error' }, `다시 써야 할 글이 ${returned}개 있어요.`)),
      !closed && h('div', {className: 'actions'},
        rules.round && (written < students.length || returned > 0) && button('순서대로 쓰기', startRound, 'primary'),
        rules.free && students.length > 1 && written < students.length && button('누구에게 쓸지 골라 줘', () => { const friend = pickFriend(students); if (friend) write(board.id, friend, null, false); }))),
    rules.progress && !shared && written > 0 && h('details', { className: 'panel' }, h('summary', {}, '내가 쓴 번호 보기'),
      ...['approved', 'waiting', 'returned', 'missing'].map(key => {
        const list = students.filter(s => (s.note?.status ?? 'missing') === key);
        return list.length > 0 && h('p', {}, h('b', {}, ({ approved: '확인 완료', waiting: '확인 대기', returned: '다시 쓰기', missing: '아직 안 씀' })[key] + ' · '), list.map(s => s.number + '번').join(', '));
      })),
    !closed && rules.free && board.kind === 'each' && students.length > 0 && h('h2', {}, '자유 쓰기 · 친구를 고르세요'),
    !rules.free && written === students.length && !returned && students.length > 0 && h('p', { className: 'tip' }, '모두에게 썼어요!'),
    students.length ? h('ul', { className: 'friends' }, students.filter(s => rules.free || s.note).map(student => h('li', {}, h('button', { type: 'button', className: student.note ? `friend done c${student.note.color}` : 'friend', disabled: !!closed || (!!student.note && student.note.status !== 'returned' && !rules.edit && !rules.erase), onclick: () => write(board.id, student, student.note, false) },
      h('strong', {}, label(student)), student.note && h('span', { className: 'peek', 'aria-hidden': 'true' }, student.note.body), h('span', { className: `state ${student.note?.status ?? ''}` }, student.note ? STATUS[student.note.status] : closed ? '아직 안 씀' : '글 쓰기')))))
      : h('div', { className: 'blank' }, art('empty'), h('p', {}, board.kind === 'some' ? `친구들이 글을 쓰고 있어요. ${taleOf(board).wait}` : '아직 글을 쓸 친구가 없어요.')));
}

function write(id, to, note, teaches, sequence = false) {
  const here = location.hash, source = shown, rules = writingRules(shown.board);
  const readOnly = !teaches && !shown.family && !!note && note.status !== 'returned' && !rules.edit;
  const position = sequence ? shown.students.filter(s => !shown.guest || s.id !== guestSelf?.id) : [];
  const pending = position.filter(s => !s.note || s.note.status === 'returned').length;
  const kin = shown.family === true, themes = kin ? FAMILY_THEMES : THEMES;
  let color = note?.color ?? 0, saved = note?.body ?? '';
  const first = color, style = lookOf(shown.board), most = teaches ? 500 : style.length, decorates = shown.stickers === true && style.decorate, others = teaches || kin ? [] : shown.students.filter(student => student.id !== to.id && student.note).map(student => student.note.body);
  let picked = [...note?.stickers ?? []], agreed = null; const begun = picked.join();
  const folding = teaches || calm() ? null : import('./fold.mjs').catch(() => null);
  const area = h('textarea', { id: 'f-body', readOnly, rows: 7, value: saved, placeholder: '여기에 써 주세요', oninput: () => { count(); nudge.hidden = true; } }), left = h('span', { className: 'small' });
  const error = h('p', { className: 'error', role: 'alert' }), save = h('button', { className: 'btn primary' }, sequence ? (pending > 1 ? '제출하고 다음 친구' : '제출하고 마치기') : note ? '고쳐서 저장' : '저장');
  const count = () => { const size = lengthOf(area.value); left.textContent = `${size} / ${most}`; left.classList.toggle('over', size > most); };
  const fail = problem => {
    error.replaceChildren(messageOf(problem));
    // 작은 화면에서는 안내가 창 아래에 있어, 저장을 누른 사람이 볼 수 있게 옮긴다.
    requestAnimationFrame(() => error.scrollIntoView({ block: 'center' }));
    // 쓰던 글을 둔 채 다시 로그인한다. 다른 사람이 들어오면 글을 버리고 처음부터 연다.
    if (!needsLogin(problem)) return;
    if (shown?.guest && problem.code === 'PERSON_CHANGED') {
      error.textContent = '학생 계정으로 로그인된 상태예요. 글을 복사해 두고 참여 링크를 다시 열어 주세요.'; return;
    }
    const reason = error.firstChild;
    if (problem.code === 'SESSION_REQUIRED') void call('/session').then(session => { if (replacedAt(session) && reason.isConnected) reason.data = `${ELSEWHERE} 쓰던 글은 그대로 있어요. 다시 로그인하면 이어서 저장할 수 있어요.`; }).catch(() => {});
    error.append(' ', button('다시 로그인', () => login(async () => {
      try { const session = await call('/session'); if (session.signedIn && session.personId === me?.personId) error.textContent = '다시 로그인했어요. 저장을 눌러 주세요.'; else location.reload(); } catch (again) { error.textContent = messageOf(again); }
    })));
  };
  let sending = false;
  const send = async (target, action, body, text) => {
    if (target.disabled) return;
    if (sending) return;
    sending = true; target.disabled = true; area.readOnly = true; error.textContent = '';
    try {
      if (location.hash !== here || shown !== source) { error.textContent = '열었던 활동으로 돌아가 다시 시도해 주세요.'; return; }
      const from = sheet.getBoundingClientRect();
      await change(id, action, body, to);
      const active = box.open && location.hash === here;
      saved = area.value; box.keep = () => false; box.close();
      if (!active) return;
      say(text);
      if (action === '/note') {
        const updated = shown;
        const done = () => {
          if (shown !== updated || location.hash !== here) return;
          main.querySelector('.jarpic')?.classList.add('got');
          if (sequence && updated !== source && updated?.students?.some(s => s.id === to.id && s.note)) startRound();
        };
        const animation = await folding;
        if (shown !== updated || location.hash !== here) return;
        if (animation) {
          try { animation.foldAway(from, { paper: PAPERS[color], pattern: PATTERN[color], gift: style.gift }, () => main.querySelector('.jarpic')?.getBoundingClientRect(), done); }
          catch { done(); }
        } else done();
      }
    } catch (problem) { fail(problem); } finally { target.disabled = sending = false; area.readOnly = !!readOnly; }
  };
  const strip = h('div', { className: 'stuck' }), sheet = h('div', { className: 'note' }, area, strip), nudge = h('div', { className: 'nudge', role: 'status', hidden: true });
  /** 종이 색과 붙인 스티커를 그린다. 붙인 스티커를 누르면 떼어진다. */
  function dress() {
    sheet.className = `note page-of c${color} ${picked.length ? 'has' : ''}`; error.textContent = '';
    strip.replaceChildren(...picked.map((kind, index) => readOnly ? sticker(kind) : h('button', { type: 'button', 'aria-label': `${STICKERS[kind]} 떼기`, title: '누르면 떼어져요', onclick: () => { picked.splice(index, 1); dress(); area.focus(); } }, sticker(kind))));
  }
  /** 빈칸을 골라 두어 바로 덮어 쓰게 한다. */
  function fillBlank(from) { const at = area.value.indexOf('__', from); area.focus(); if (at < 0) return; let end = at; while (area.value[end] === '_') end += 1; area.setSelectionRange(at, end); }
  const signer = (shown.guest || kin) && h('input', { id: 'f-name', readOnly: shown.guest && !!guestSelf, maxLength: 20, required: true, value: kin ? note?.by ?? family.name() : visitor, autocomplete: 'name', placeholder: kin ? '예: 할머니, 큰딸, 민준' : '예: 3번 엄마, 옆 반 친구' });
  // 참고 문구는 읽기만 한다. 누르면 글에 붙는 단추로 만들지 않는다.
  let theme = kin ? familyThemeOf(shown.board) : to.id === 'class' ? 'class' : themeOf(shown.board), offered = [];
  const examples = h('ul', { 'aria-live': 'polite' }), suggest = () => { offered = pickPrompts(offered, Math.random, themes[theme][2]); examples.replaceChildren(...offered.map(text => h('li', {}, text))); };
  const topics = theme !== 'class' && h('select', { 'aria-label': '어떤 상황의 참고 문구를 볼까요', onchange: event => { theme = event.currentTarget.value; suggest(); } }, Object.entries(themes).filter(([key]) => key !== 'class').map(([key, [name]]) => h('option', { value: key, selected: key === theme }, name)));
  const ideas = h('div', { className: 'ideas', role: 'group', 'aria-label': '참고 문구' }, h('div', { className: 'top' }, h('p', {}, '이런 이야기를 써 볼 수 있어요'), topics), examples, button('다른 문구 보기', suggest), h('p', { className: 'small' }, kin ? '읽어 보고, 우리 가족에게 정말 있었던 일을 써 주세요.' : '읽어 보고, 이 친구와 정말 있었던 일을 써 주세요.'));
  const guide = !kin && h('details', { className: 'how' }, h('summary', {}, '마음이 전해지는 글 쓰는 법'), h('ol', {}, h('li', {}, h('b', {}, '언제'), ' 있었던 일인지 떠올려요.'), h('li', {}, '친구가 ', h('b', {}, '무엇을 했는지'), ' 써요.'), h('li', {}, '그때 ', h('b', {}, '내 마음'), '이 어땠는지 더해요.')),
    h('p', {}, h('span', { className: 'small' }, '아쉬운 글'), h('br'), '고마워. 앞으로도 친하게 지내자.'), h('p', {}, h('span', { className: 'small' }, '마음이 전해지는 글'), h('br'), SAMPLE));
  const form = h('form', { onsubmit: event => {
    event.preventDefault();
    if (readOnly || sending) return;
    const size = lengthOf(area.value);
    if (!size || size > most) { error.textContent = size ? `${most}자까지 쓸 수 있어요. ${size - most}자를 줄여 주세요.` : '글을 써 주세요.'; area.focus(); return; }
    if (signer && !signer.value.trim()) { error.textContent = '이름을 적어 주세요.'; signer.focus(); return; }
    if (!kin && area.value.includes('__')) { error.textContent = '빈칸(____)을 네 이야기로 채워 주세요.'; fillBlank(0); return; }
    const found = teaches || kin ? [] : concerns(area.value, others);
    if (found.length && agreed !== area.value) {
      nudge.hidden = false; nudge.replaceChildren(h('p', {}, ADVICE[found[0]]), h('div', { className: 'actions' }, button('이대로 저장', () => { agreed = area.value; form.requestSubmit(); }), button('더 써 볼게요', () => { nudge.hidden = true; area.focus(); }, 'soft')));
      nudge.scrollIntoView({ block: 'nearest' }); nudge.querySelector('.soft').focus(); return;
    }
    void send(save, '/note', { to: to.id, ...(!kin && !teaches && rules.round && (sequence || !rules.free) ? { sequence: true } : {}), ...(shown.guest && roundId ? { roundId } : {}), body: area.value, color, ...(decorates ? { stickers: picked } : {}), ...(signer ? { name: signer.value.trim() } : {}) }, teaches ? '저장했어요.' : kin ? (shown.board.hidden ? `${TALES[style.gift].saved} 열리는 날 모두에게 보여요.` : '글을 붙였어요. 이 링크로 들어온 모두가 볼 수 있어요.') : `${TALES[style.gift].saved} 선생님이 확인하면 전해져요.`);
  } }, note?.status === 'returned' && h('p', { className: 'tip' }, '선생님이 다시 써 달라고 했어요. 친구가 읽고 기분 좋을 말로 고쳐 보세요.'),
  readOnly && h('p', { className: 'small' }, '선생님이 수정을 꺼 두셨어요. 이 글은 읽거나 삭제할 수 있어요.'),
  !kin && !teaches && !shown.guest && shown.me && h('p', { className: 'small' }, label(shown.me) + ' 계정으로 쓰고 있어요. ' + (shown.board.named ? (shown.linkedStudent ? '친구에게 내 번호가 보여요.' : '친구에게 내 이름이 보여요.') : '쓴 사람은 선생님만 볼 수 있어요.')),
  sequence && rules.progress && h('p', { className: 'small' }, '순서대로 쓰기 · ' + (position.length - pending + 1) + ' / ' + position.length + (pending === 1 ? '명 · 마지막 친구예요.' : '명 · 제출하면 다음 친구로 넘어가요.')),
  signer && h('label', { htmlFor: 'f-name' }, guestSelf && !kin ? '내 번호' : '내 이름'), signer, h('div', { className: 'desk' }, h('div', { className: 'writing' }, h('label', { htmlFor: 'f-body', className: 'hidden' }, '전하고 싶은 말'), sheet, left, nudge, !readOnly && (teaches || rules.hints) && guide),
    !readOnly && h('div', { className: 'tools' }, h('fieldset', { className: 'papers pick' }, h('legend', {}, '종이 고르기'), COLORS.map((name, index) => h('label', { className: `c${index}`, title: name }, h('input', { type: 'radio', name: 'color', checked: index === color, 'aria-label': name, onchange: () => { color = index; dress(); } })))),
      decorates && h('div', { className: 'tray', role: 'group', 'aria-label': '스티커 붙이기' }, h('p', {}, `스티커 붙이기 (${STICKER_MAX}개까지)`), STICKERS.map((name, kind) => h('button', { type: 'button', title: name, 'aria-label': `${name} 붙이기`, onclick: () => { if (picked.length < STICKER_MAX) { picked.push(kind); dress(); } else error.textContent = `스티커는 ${STICKER_MAX}개까지 붙일 수 있어요. 종이에 붙인 것을 누르면 떼어져요.`; } }, sticker(kind)))),
      (teaches || kin || rules.hints) && ideas)),
  error, h('div', { className: 'actions' }, note && (kin || teaches || rules.erase) && button('지우기', event => { const target = event.currentTarget; if (confirm('이 글을 지울까요?')) void send(target, '/erase', { to: to.id }, '지웠어요.'); }, 'quiet'), button(sequence && rules.free ? '자유 쓰기' : '닫기', () => leave(), 'plain'), !readOnly && save));
  const changed = () => area.value.trim() !== saved.trim() || color !== first || picked.join() !== begun;
  const leave = () => { if (sending) return; if (!changed() || confirm('저장하지 않은 글이 있어요. 닫을까요?')) box.close(); };
  const box = dialog(kin ? (note ? '내 글 고치기' : '글 쓰기') : `${label(to)}에게`, form);
  box.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  box.keep = changed; box.classList.add('wide'); dress(); suggest(); count(); area.focus();
}

/**
 * 공유하기. 기본은 함께 쓰는 링크(link)이고, HTML·영상·이미지는 누르면 이 기기에서 만들어 저장하거나 보낸다. 파일을 받은 사람은 보기만 한다.
 * 우리 반 종이는 링크가 없어 파일만 나온다. received 는 받는 사람이 보는 글 그대로다.
 */
function save({ board, who = '', received = [], link = '', early = false }) {
  const error = h('p', { className: 'error', role: 'alert' }), told = h('p', { className: 'small', role: 'status' }), given = { board, who, received }, signal = { stopped: false }, urls = [];
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const kakao = /KAKAOTALK/i.test(navigator.userAgent) && h('p', { className: 'tip' }, '카톡 안에서 연 화면은 파일 보내기가 막힐 수 있어요. ', h('a', { href: `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}` }, '다른 브라우저로 열기'));
  const choices = h('div', { className: 'choices' }), show = file => { const url = URL.createObjectURL(file); urls.push(url); return url; };
  const address = link && h('input', { readOnly: true, value: link, 'aria-label': '함께 쓰는 링크', onfocus: event => event.target.select() });
  const copy = async text => { error.textContent = ''; try { await navigator.clipboard.writeText(link); told.textContent = text; } catch { address.select(); told.textContent = '링크를 골라 두었어요. 복사해 주세요.'; } };
  /** 카카오 스크립트를 부르지 못했을 때와 다른 앱으로 보낼 때. 공유 창이 없는 컴퓨터에서는 링크를 복사한다. */
  const sendLink = async () => { if (navigator.share) { try { return await navigator.share({ title: board.title, text: `‘${board.title}’ 롤링페이퍼에 한마디 남겨 주세요.`, url: link }); } catch (problem) { if (problem?.name === 'AbortError') return; } } await copy('링크를 복사했어요. 카톡 대화방에 붙여 넣어 주세요.'); };
  /** 그림 카드. 카카오를 부르지 못하면 같은 단추가 링크만 보낸다. */
  const card = link && cardOf(board, link); let talk = null;
  const sendTalk = () => { error.textContent = ''; if (!talk) return void sendLink(); try { sendCard(talk, card); told.textContent = '카카오톡에서 받을 사람을 골라 주세요.'; } catch (problem) { console.error(problem); told.textContent = '카카오톡 창을 열지 못했어요. 새 창을 허용하거나 링크를 복사해 보내 주세요.'; } };
  const other = link && navigator.share ? button('다른 앱으로 보내기', sendLink) : null;
  const talking = link && button('카톡 준비 중', sendTalk, 'primary'); if (link) { talking.disabled = true; loadKakao().then(ready => { talk = ready; }, () => { box.querySelector('.talk').remove(); other?.remove(); told.textContent = '카톡 카드를 준비하지 못해 링크만 보낼 수 있어요.'; }).finally(() => { talking.textContent = talk ? '카톡으로 보내기' : '링크 보내기'; talking.disabled = false; if (box.contains(document.activeElement) || document.activeElement === document.body) talking.focus({ preventScroll: true }); }); }
  const choice = (name, text, work, wait, hint, look = () => null) => {
    const head = h('button', { type: 'button', className: 'choice', 'aria-expanded': 'false' }, h('b', {}, name), h('span', { className: 'small' }, text)), spot = h('div', { className: 'keepers', 'aria-live': 'polite', hidden: true });
    let made = false;
    head.addEventListener('click', async () => {
      if (choices.dataset.busy) return; const open = made && !spot.hidden; error.textContent = '';
      for (const one of choices.querySelectorAll('.keepers')) one.hidden = true; for (const one of choices.querySelectorAll('.choice')) one.setAttribute('aria-expanded', 'false');
      if (open) return; spot.hidden = false; head.setAttribute('aria-expanded', 'true'); if (made) return;
      choices.dataset.busy = '1'; for (const one of choices.querySelectorAll('.choice')) one.disabled = one !== head;
      const bar = h('progress', { max: 1, 'aria-label': '만드는 중', hidden: true }); spot.replaceChildren(h('p', { className: 'small' }, wait), bar);
      try {
        const keeper = await import('./keep.mjs'), files = await work(keeper, value => { bar.hidden = false; bar.value = value; }); if (!files || signal.stopped) return;
        const can = keeper.sharable(files), note = h('p', { className: 'small', role: 'status' }, can ? '보내기를 누르면 열리는 공유 창에서 카카오톡을 골라 주세요.' : '보내기를 누르면 파일이 저장돼요. 카톡 대화방에 끌어다 놓아 주세요.');
        const keep = () => { keeper.download(files); note.textContent = '이 기기에 저장했어요.'; }, send = async () => {
          if (!can) { keeper.download(files); note.textContent = '파일을 저장했어요. 카톡 대화방에 끌어다 놓으면 보내져요.'; return; }
          try { await navigator.share({ files }); } catch (problem) { if (problem?.name !== 'AbortError') note.textContent = '보내지 못했어요. 저장하기로 저장한 다음 카톡 대화방에 넣어 주세요.'; }
        };
        spot.replaceChildren(h('p', {}, hint(files)), h('div', { className: 'actions start' }, button('저장하기', keep), button('보내기', send, link ? 'soft' : 'primary')), note, h('div', { className: 'pictures' }, look(files))); made = true;
        spot.scrollIntoView({ block: 'nearest' });
      } catch (problem) { console.error(problem); spot.hidden = true; head.setAttribute('aria-expanded', 'false'); error.textContent = problem?.code === 'NO_VIDEO' ? '이 브라우저는 영상을 만들지 못해요. 크롬이나 사파리의 새 버전으로 열거나, 이미지로 보내 주세요.' : '만들지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'; }
      finally { delete choices.dataset.busy; for (const one of choices.querySelectorAll('.choice')) one.disabled = false; }
    });
    return h('div', { className: 'option' }, head, spot);
  };
  const size = files => `${(files.reduce((sum, file) => sum + file.size, 0) / 1048576).toFixed(1)}MB`;
  choices.append(...[
    !apple && choice('열어 보는 선물 파일(HTML)', '받는 사람이 직접 선물을 열어요. 안드로이드와 컴퓨터용이라, 아이폰을 쓰는 분에게는 영상을 보내 주세요.', keeper => keeper.toHtml(given), '파일을 만드는 중이에요.', files => `다 됐어요(${size(files)}). 받은 파일은 크롬으로 열어 달라고 알려 주세요.`),
    choice('영상', '모든 기기에서 바로 재생돼요. 연출이 펼쳐지고 글이 천천히 지나가요.', async (_, onProgress) => (await import('./film.mjs')).toFilm(given, onProgress, signal), '영상을 만드는 중이에요. 이 화면을 켜 둔 채 기다려 주세요.', files => `영상이 다 됐어요(${size(files)}).`, ([file]) => h('video', { src: show(file), controls: true, playsInline: true, muted: true })),
    choice('이미지', '글만 한눈에 보여요.', keeper => keeper.toImages(given), '그림을 만드는 중이에요.', files => files.length > 1 ? `글이 많아 ${files.length}장으로 나눴어요.` : '그림이 다 됐어요.', files => files.map(file => h('img', { src: show(file), alt: file.name }))),
  ].filter(Boolean));
  const box = dialog(link ? '카톡으로 공유하기' : '저장하고 보내기',
    link && h('section', { className: 'panel first' }, h('h3', {}, '함께 쓰는 링크'), h('p', { className: 'small' }, early ? '받은 사람은 로그인 없이 글을 써요. 모인 글은 열리는 날부터 볼 수 있어요.' : '받은 사람은 로그인 없이 최신 글을 보고 바로 이어 써요.'), h('div', { className: 'talk', role: 'group', 'aria-label': '카톡에 보일 카드' }, h('img', { src: pictureOf(board), width: 960, height: 720, alt: '' }), h('div', {}, h('b', {}, card.content.title), h('span', {}, card.content.description), h('i', { 'aria-hidden': 'true' }, card.buttons[0].title))), h('div', { className: 'actions start' }, talking, button('링크 복사', () => copy('링크를 복사했어요.')), other), told, address),
    received.length > 0 && [link && h('h3', {}, '지금 모습 그대로 보내기'), h('p', { className: 'small' }, `지금까지 모인 글을 담아요.${link ? ' 보낸 뒤에도 롤링페이퍼에는 계속 쓸 수 있어요.' : ''} 한번 보낸 것은 여기서 글을 지워도 받은 사람에게 남아요.`), early && h('p', { className: 'tip' }, '아직 열리지 않은 깜짝 편지예요. 아래 것으로 보내면 받은 사람이 지금 바로 글을 읽어요.'), kakao, choices, error],
    h('div', { className: 'actions' }, received.length > 0 && button('인쇄하기', () => { box.close(); print([{ title: board.title, who, notes: received }]); }), button('닫기', () => box.close())));
  if (link) box.scrollTop = 0;
  box.addEventListener('close', () => { signal.stopped = true; urls.forEach(url => URL.revokeObjectURL(url)); });
}
const archive = archiveScreen({ act, dialog, login, start, save, say, message: messageOf, shown: setShown, turn: () => { const mine = ++turn; return () => mine === turn; } });
const family = makeFamily({ continuePreview, archive, act, ask, dialog, say, save, settings, write, login, start, broken, message: messageOf, shown: setShown, account: on => { account.hidden = !on; }, turn: () => { const mine = ++turn; return () => mine === turn; } });

// 공용 기기의 뒤로 가기 캐시에 개인 편지와 인쇄용 카드가 남지 않게 한다.
addEventListener('pagehide', () => {
  document.querySelector('.ticket-dialog')?.close();
  if (shown?.privateRead) { setShown(null); show(); }
});
addEventListener('pageshow', event => { if (event.persisted && !main.childElementCount) void start(); });
account.addEventListener('click', () => preview && !me && !member ? previewLogin() : login(() => location.reload()));
// 뒤로 가면 대화상자도 닫는다. 저장하지 않은 글이 있을 때만 남겨 둔다.
addEventListener('hashchange', () => { for (const box of document.querySelectorAll('dialog[open].dialog')) if (!box.keep?.()) box.close(); say(''); void route(); });
// 다른 화면에 다녀오면 새 글과 공개 여부를 다시 묻는다. 쓰는 중에는 건드리지 않는다.
document.addEventListener('visibilitychange', () => { if (shown?.privateRead || shown?.archive || archive.choosing() || document.hidden || document.querySelector('dialog[open]')) return; if (place()) family.refresh(); else if (me || member || (guestToken() && !shown?.board?.open)) void start(); });
void start();
