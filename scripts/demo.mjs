// 로그인 없이 모든 화면을 보는 로컬 서버: npm run demo → http://localhost:8179/ (공개되는 docs 에는 들어가지 않는다)
//   /          학생: 받은 글을 여는 유리병      /write    학생: 친구에게 쓰기      /teacher  선생님
//   /flower    학생: 종이꽃 꽃다발           /write/flower  꽃으로 접히는 글쓰기
//   /tree      학생: 크리스마스 트리           /write/tree  장식으로 접히는 글쓰기
//   /star      학생: 종이별 밤하늘           /write/star    별로 접히는 글쓰기      /guest/star    로그인 없이 보는 밤하늘
//   /family    가족 롤링페이퍼             /surprise 열린 깜짝 편지(/surprise/later 열리기 전)   /manage 만든 사람의 관리   /member 일반 계정의 목록   /march 3월의 선생님
//   /replaced  다른 기기에서 로그인해 로그아웃된 학생
//   /welcome   로그인 전 소개                 /home     학생: 목록            NOTES=30 PORT=… HAND=round(serif, plain) 으로 바꿀 수 있다
//   /link      로그인한 학생이 공유 링크로 들어오기     /link/guest    같은 링크로 비회원 참여
import { randomBytes, randomInt } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../docs/', import.meta.url)), port = Number(process.env.PORT ?? 8179), count = Number(process.env.NOTES ?? 12), HAND = process.env.HAND ?? 'pen';
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const WORDS = ['급식 당번 바꿔 줘서 고마워!', '같이 줄넘기 연습해서 즐거웠어', '운동회 때 끝까지 뛰는 모습이 멋있었어.', '발표할 때 제일 먼저 웃어 줘서 용기가 났어.\n나도 다른 친구가 발표할 때 그렇게 해 줄게.', '너는 모르는 문제를 끝까지 설명해 주는 친구야. 네 덕분에 분수가 쉬워졌어!', '네 그림 볼 때마다 기분이 좋아져. 내년에도 많이 그려 줘.', '넘어졌을 때 보건실까지 같이 가 줘서 정말 고마웠어.', '내년에도 같이 축구하자!'];
const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '사랑', '아라', '자람', '차오름', '하늘', '한별'];
const students = NAMES.map((name, i) => ({ id: `s${i + 1}`, number: i + 1, name }));
const OPEN = '11111111-1111-4111-8111-111111111111', WRITING = '22222222-2222-4222-8222-222222222222';
const TOGETHER = '33333333-3333-4333-8333-333333333334', BIRTHDAY = '44444444-4444-4444-8444-444444444440', CLASS = { id: 'class', number: 0, name: '우리 반' };
const FLOWER = '55555555-5555-4555-8555-555555555552', LOOK = { gift: 'crane', dates: false, look: 'wood', order: 'mixed', decorate: true, length: 500, hand: HAND };
let serial = 0;
const note = (from, to, body, color, status) => ({ id: `n${(serial += 1)}`, revision: 1, from, to, body, color, status, showDate: null, updatedAt: Date.now() - (serial % 9) * 864e5, stickers: [[0, 11], [], [8, 1, 3], [6], [], [12, 2]][serial % 6] });
const boards = new Map([
  [OPEN, { board: { id: OPEN, title: '5학년 1반, 고마웠어', guidance: '', open: true, opensAt: Date.now() - 1000 }, notes: students.flatMap((to, k) => Array.from({ length: k ? 3 : count }, (_, i) => note(i === 4 ? null : students[(k + i + 1) % 12].id, to.id, WORDS[(i + k) % 8], [1, 2, 0, 4, 3, 5][(i + k) % 6], 'approved'))) }],
  [WRITING, { board: { id: WRITING, title: '졸업을 앞둔 우리에게', guidance: '친구가 한 행동을 떠올리며 써 주세요. 외모나 별명 이야기는 쓰지 않아요.', open: false, opensAt: Date.now() + 6 * 864e5 },
    notes: [['s1', 's2', 4, 2, 'approved'], ['s1', 's3', 1, 4, 'returned'], ['s1', 's4', 5, 0, 'waiting'], ['s2', 's1', 6, 1, 'waiting'], ['s2', 's5', 5, 4, 'waiting'], ['s3', 's1', 3, 3, 'approved'], ['s3', 's2', 2, 5, 'approved'], ['s4', 's1', 0, 2, 'approved'], ['s4', 's2', 7, 0, 'waiting'], ['s5', 's3', 6, 1, 'approved'], ['s8', 's9', 2, 3, 'approved'], ['s9', 's5', 4, 4, 'approved']].map(([from, to, word, color, status]) => note(from, to, WORDS[word], color, status))
      .concat(note('s6', 's7', '안녕 잘 지내', 1, 'waiting'), note('s6', 's8', '안녕 잘 지내', 1, 'waiting'), note('s7', 's6', '너는 진짜 바보 같아 ㅋㅋㅋㅋㅋ', 3, 'waiting')) }],
]);
boards.set(TOGETHER, { board: { id: TOGETHER, kind: 'class', title: '우리 반이 함께한 날들', guidance: '', open: false, opensAt: null, link: 'demo-link-demo-link-00' }, notes: ['s2', 's3', 's4', 's5', 's9'].map((from, i) => note(from, 'class', ['운동회 줄다리기에서 다 같이 소리 지른 날이 제일 기억나.', '비 오는 날 교실에서 한 보드게임이 재미있었어.', '학예회 연습할 때 모두 끝까지 남아 준 게 고마웠어.', '우리 반은 누가 울면 다 같이 달래 줘서 좋아.', '현장 체험 학습 버스에서 노래 부른 거 잊지 못해.'][i], i, i < 3 ? 'approved' : 'waiting')) });
boards.set(BIRTHDAY, { board: { id: BIRTHDAY, kind: 'some', targets: ['s2', 's7'], title: '생일을 축하해', guidance: '축하한다는 말에 친구의 좋은 점 한 가지를 꼭 더해 주세요.', open: false, opensAt: null }, notes: [note('s3', 's2', WORDS[4], 2, 'waiting'), note('s4', 's7', WORDS[6], 1, 'approved')] });
boards.set(FLOWER, { board: { id: FLOWER, title: '졸업을 축하해', guidance: '', open: true, opensAt: Date.now() - 1000, options: { gift: 'flower', look: 'blossom', dates: true } }, notes: students.flatMap((to, k) => Array.from({ length: k ? 3 : count }, (_, i) => note(i === 4 ? null : students[(k + i + 1) % 12].id, to.id, WORDS[(i + k) % 8], [1, 2, 0, 4, 3, 5][(i + k) % 6], 'approved'))) });
boards.get(BIRTHDAY).board.options = { gift: 'flower' };
const STAR = '66666666-6666-4666-8666-666666666662', SKY = '77777777-7777-4777-8777-777777777772';
boards.set(STAR, { board: { ...boards.get(FLOWER).board, id: STAR, title: '6학년, 반짝였던 우리', options: { gift: 'star', look: 'night' } }, notes: boards.get(FLOWER).notes.map(n => ({ ...n, id: `s${n.id}` })) });
const XMAS = '99999999-9999-4999-8999-999999999992', GIFT = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
for (const [id, from, title] of [[XMAS, FLOWER, '메리 크리스마스, 우리 반'], [GIFT, BIRTHDAY, '메리 크리스마스']]) boards.set(id, { board: { ...boards.get(from).board, id, title, options: { gift: 'tree' } }, notes: id === XMAS ? boards.get(from).notes.map(n => ({ ...n, id: `x${n.id}` })) : [] });
const EVE = '88888888-8888-4888-8888-888888888882'; boards.set(EVE, { board: { ...boards.get(BIRTHDAY).board, id: EVE, options: { gift: 'star' } }, notes: [] });
boards.set(SKY, { board: { id: SKY, kind: 'class', title: '우리 반에게', guidance: '', open: true, opensAt: Date.now() - 1000, link: 'demo-link-demo-link-01', options: { gift: 'star', look: 'night' } }, notes: boards.get(TOGETHER).notes.map(n => ({ ...n, id: `k${n.id}`, status: 'approved' })) });
boards.get(WRITING).board.link = 'demo-link-demo-link-02';
for (const one of boards.values()) one.board.kind ??= 'each';
for (const one of boards.values()) one.board.options = { ...LOOK, ...one.board.options };
const day = (n, board) => (n.showDate ?? board.options.dates) ? { date: new Date(n.updatedAt + 9 * 36e5).toISOString().slice(0, 10) } : {};
const receivers = board => board.quickSize ? Array.from({length:board.quickSize}, (_,i)=>({id:'seat:'+(i+1),number:i+1,name:''})) : board.kind === 'class' ? [CLASS] : board.kind === 'some' ? students.filter(s => board.targets.includes(s.id)) : students;
const full = ({ board, notes, blocked = [] }, teaches) => teaches ? { teaches, stickers: true, board, students: board.quickSize ? receivers(board) : students, recipients: receivers(board), blocked, notes }
  : { teaches, stickers: true, board: { ...board, blocked: blocked.includes('s1') }, me: students[0], students: receivers(board).filter(s => s.id !== 's1').map(s => { const mine = notes.find(n => n.from === 's1' && n.to === s.id); return { ...s, note: mine ? { body: mine.body, color: mine.color, status: mine.status, stickers: mine.stickers } : null }; }), received: board.open ? notes.filter(n => (n.to === 's1' || n.to === 'class') && n.status === 'approved').map(n => ({ id: n.id, body: n.body, color: n.color, stickers: n.stickers, teacher: n.from === null, ...day(n, board) })) : [] };
const row = ({ board, notes }, teaches) => teaches ? { ...board, notes: notes.length, waiting: notes.filter(n => n.status === 'waiting').length } : { ...board, written: notes.filter(n => n.from === 's1').length, returned: notes.filter(n => n.from === 's1' && n.status === 'returned').length };

// 가족 롤링페이퍼. 서버(server/rolling/papers.ts)와 같은 모양으로 답한다.
const DAY = 864e5, FAMILY = { gift: 'flower', dates: true, look: 'blossom', order: 'oldest', decorate: true, length: 500, hand: HAND };
const HOME = [['큰딸', '엄마, 도시락 뚜껑에 써 주던 짧은 편지 덕분에 점심시간이 기다려졌어요. 생신 축하드려요!', 1], ['민준', '할머니랑 만든 만두가 세상에서 제일 맛있어요. 다음 방학에도 같이 만들어요!', 0], ['막내아들', '무뚝뚝해서 말은 못 했지만 늘 고맙습니다.\n올해는 가고 싶다던 바다에 꼭 같이 가요. 제가 운전할게요.', 2], ['며느리', '처음 인사드린 날 손을 꼭 잡아 주셔서 마음이 놓였어요. 오래오래 건강하세요.', 4], ['서연', '할머니 사랑해요', 3], ['이모', '언니, 시장에서 같이 호떡 사 먹던 때가 엊그제 같네. 생일 축하해!', 5]];
const papers = new Map();
const paperOf = (serial, title, more, notes = HOME) => { const id = `cccccccc-cccc-4ccc-8ccc-00000000000${serial}`; papers.set(id, { id, manage: 'demo-manage-key-demo-0', link: `demo-family-demo-link${serial}`, title, guidance: '함께한 일 가운데 기억에 남는 일을 하나씩 써 주세요.', opensAt: null, locked: false, options: { ...FAMILY }, createdAt: Date.now(), expiresAt: Date.now() + 100 * DAY, owned: false, keep: null, ...more, notes: notes.map(([by, body, color], i) => ({ id: `dddddddd-dddd-4ddd-8ddd-0000000000${serial}${i}`, by, body, color, stickers: [[11], [], [5, 12], [3], [0, 0, 0], []][i % 6], at: Date.now() - (6 - i) * DAY })) }); };
paperOf(1, '할머니, 생신 축하드려요', {}); paperOf(2, '엄마 아빠, 고마워요', { opensAt: Date.now() - 1000, options: { ...FAMILY, gift: 'star', look: 'night' } }); paperOf(3, '두 사람의 시작을 축하해', { opensAt: Date.now() + 3 * DAY });
paperOf(4, '올해 우리 가족', { owned: true, expiresAt: Date.now() + 3 * DAY, options: { ...FAMILY, gift: 'tree', look: 'wood' } }); paperOf(5, '아버지, 응원할게요', { owned: true, march: true, options: { ...FAMILY, gift: 'crane' } });
const APRIL = Date.parse('2027-04-01T00:00:00+09:00');
const paperFace = one => ({ title: one.title, guidance: one.guidance, opensAt: one.opensAt, hidden: one.opensAt > Date.now(), locked: one.locked, options: one.options, createdAt: one.createdAt, expiresAt: one.expiresAt });
const paperNotes = one => one.notes.map(({ id, by, body, color, stickers, at }) => ({ id, by, body, color, stickers, ...(one.options.dates ? { date: new Date(at + 9 * 36e5).toISOString().slice(0, 10) } : {}) }));
const face = one => ({ paper: paperFace(one), count: one.notes.length, most: 100, notes: one.opensAt > Date.now() ? null : paperNotes(one) });
const deskOf = one => ({ paper: { id: one.id, ...paperFace(one), link: one.link, owned: one.owned, keep: one.keep }, most: 100, notes: paperNotes(one) });
function family(path, body, role) {
  const visit = /^\/family\/([\w-]{22})(?:\/(note|erase))?$/.exec(path);
  if (visit) {
    const one = [...papers.values()].find(p => p.link === visit[1]); if (!one) return null;
    const old = one.notes.find(n => n.id === body?.id);
    if (visit[2] === 'erase') one.notes = one.notes.filter(n => n !== old);
    else if (visit[2]) { const { name: by, body: text, color, stickers } = body; if (old) Object.assign(old, { by, body: text, color, stickers }); else one.notes.push({ id: body.id, by, body: text, color, stickers, at: Date.now() }); }
    return face(one);
  }
  const teaches = role !== 'member', mine = () => [...papers.values()].filter(one => one.owned && (role === 'march') === !!one.march);
  if (path === '/papers' && !body) return { now: Date.now(), limit: teaches ? 30 : 2, held: mine().length + (teaches ? boards.size : 0), papers: mine().map(one => ({ id: one.id, ...paperFace(one), notes: one.notes.length, keep: one.keep })) };
  if (path === '/papers') {
    const { id, manage, options, notes = [], ...rest } = body;
    if (manage || !['member', 'march', 'teacher'].includes(role)) return null;
    if (!papers.has(id)) {
      const list = family(path, null, role);
      if (list.held >= list.limit) return { failure: 'TOO_MANY_BOARDS' };
      const expiresAt = teaches ? APRIL : Date.now() + 14 * DAY;
      if (rest.opensAt >= expiresAt) return { failure: 'AFTER_DEADLINE' };
      papers.set(id, { id, link: 'new-' + id.slice(0, 18), locked: false, ...rest, options: { ...FAMILY, ...options },
        createdAt: Date.now(), expiresAt, owned: true, march: role === 'march', keep: null,
        notes: notes.map(n => ({ ...n, id: crypto.randomUUID(), at: n.date ? Date.parse(n.date) : Date.now() })) });
    }
    return deskOf(papers.get(id));
  }
  const [, , id, action] = path.split('/'), one = papers.get(id); if (!one) return null;
  const { manage: _, options, ...rest } = body;
  if (action === 'update') { Object.assign(one, rest); Object.assign(one.options, options); }
  if (action === 'lock') one.locked = body.locked;
  if (action === 'open') one.opensAt = Date.now();
  if (action === 'relink') one.link = `re-${id.slice(-12)}-${String(Date.now()).slice(-6)}`;
  if (action === 'remove') one.notes = one.notes.filter(n => n.id !== body.note);
  if (action === 'claim') Object.assign(one, { owned: true, expiresAt: teaches ? Math.max(one.expiresAt, APRIL) : Date.now() + 14 * DAY });
  if (action === 'keep') Object.assign(one, body.keep ? { expiresAt: APRIL + 366 * DAY, keep: { can: false, undo: true } } : { expiresAt: APRIL, keep: { can: true, undo: false } });
  if (action === 'delete') { papers.delete(id); return { deleted: true }; }
  return deskOf(one);
}
Object.assign(papers.get('cccccccc-cccc-4ccc-8ccc-000000000005'), { expiresAt: APRIL, keep: { can: true, undo: false } });
/** 3월의 선생님에게는 보관을 신청하지 않은 종이가 곧 지워진다. */
const season = (board, role) => ({ expiresAt: board.expiresAt ?? APRIL, keep: board.keep?.undo ? board.keep : { can: role === 'march', undo: false } });
const linked = token => [...boards.values()].find(one => one.board.link === token);
// 로컬 시연 데이터만 메모리에 보관한다. 실제 접근 확인과 시도 제한은 서버 통합 테스트에서 검사한다.
function demoCards(one, replace) {
  const used = new Set((one.cards ?? []).map(c => c.pin));
  one.cards = receivers(one.board).map(({number:seat},index) => {
    if (one.cards?.[index] && seat !== replace) return one.cards[index];
    let pin;
    do { pin = String(randomInt(1000000)).padStart(6, '0'); } while (used.has(pin));
    used.add(pin);
    return {seat, pin, qr: randomBytes(20).toString('base64url')};
  });
  one.board.cardsReady = true;
  return {cards: one.cards};
}
function demoRead(body) {
  for (const {board, notes, cards} of boards.values()) {
    const card = cards?.find(c => body.qr ? c.qr === body.qr : board.link && board.link === body.link && body.seat === c.seat && c.pin === body.pin);
    if (!card) continue;
    if (!board.open) return {failure:'CARD_NOT_OPEN'};
    const {title, options, named} = board;
    return {board:{title,options,named,open:true,kind:'each'},seat:card.seat,
      received:notes.filter(n=>n.to==='seat:'+card.seat && n.status==='approved').map(n=>({body:n.body,color:n.color,stickers:n.stickers,...day(n,board),...(named?{by:n.guest}:{})}))};
  }
  return {failure:'CARD_INVALID'};
}
function answer(path, body, role) {
  if (path === '/read-card' && body) return demoRead(body);
  if (/^\/(papers|family)/.test(path)) return family(path, body, role);
  const studentLink = /^\/guest\/([\w-]{22})\/student(?:\/(note|erase))?$/.exec(path);
  if (studentLink) {
    const one = linked(studentLink[1]);
    if (!one || role !== 'student') return null;
    if (!one.board.quickSize) return full(one, false);
    if (one.board.open) return answer('/guest/' + studentLink[1], null, 'guest');
    const me = { ...students[0], id:'seat:1' };
    if (body && studentLink[2]) {
      if (body.to === me.id) return { failure:'STUDENT_NOT_FOUND' };
      one.notes = one.notes.filter(n => n.from !== me.id || n.to !== body.to);
      if (studentLink[2] === 'note') one.notes.push({...note(me.id,body.to,body.body,body.color,'waiting'),writerName:me.name,stickers:body.stickers??[]});
    }
    return {linkedStudent:true,teaches:false,stickers:true,board:one.board,me,received:null,
      students:receivers(one.board).filter(s=>s.id!==me.id).map(s=>({...s,note:one.notes.find(n=>n.to===s.id&&n.from===me.id)??null}))};
  }
  const visit = /^\/guest\/([\w-]{22})(\/note)?$/.exec(path);
  if (visit) {
    const one = linked(visit[1]); if (!one) return null;
    if (visit[2]) one.notes.push({ ...note(null, body.to, body.body, body.color, 'waiting'), guest: body.name, stickers: body.stickers ?? [] });
    const { board, notes } = one, { id, link: _, targets, ...open } = board;
    return { stickers: true, board: open, students: board.open && board.kind !== 'class' ? [] : receivers(board), received: board.open && board.kind === 'class' ? notes.filter(n => n.status === 'approved').map(n => ({ id: n.id, body: n.body, color: n.color, stickers: n.stickers, teacher: n.from === null && !n.guest })) : null };
  }
  const teaches = role === 'teacher' || role === 'march';
  if (path === '/session') return role === 'replaced' ? { signedIn: false, replacedAt: 1 } : role === 'guest' ? { signedIn: false } : role === 'member' ? { signedIn: false, member: true, personId: 'demo-member', name: '하늘' } : { signedIn: true, role: teaches ? 'teacher' : 'student', personId: `demo-${role}`, ...(teaches ? { name: '하늘 선생님' } : { number: 1, name: '가온' }) };
  if (path === '/boards' && body) { boards.set(body.id, { board: { id: body.id, quickSize: body.quickSize, title: body.title, guidance: body.guidance, open: false, opensAt: body.opensAt, kind: body.kind ?? 'each', targets: body.targets ?? [], auto: body.auto, named: body.named, link: body.guest ? body.id.replaceAll('-', '').slice(0,22) : null, options: { ...LOOK, ...body.options } }, notes: [] }); return {}; }
  if (path === '/boards') return { boards: [...boards.values()].filter(one => teaches || !one.board.quickSize).reverse().map(one => ({ ...row(one, teaches), ...(teaches ? season(one.board, role) : {}) })), teaches, className: '5학년 1반', ...(teaches ? { students } : {}) };
  const [, , id, action] = path.split('/'), one = boards.get(id); if (!one || (!teaches && one.board.quickSize)) return null;
  if (action === 'cards' && teaches && one.board.quickSize && body) return demoCards(one, body.replace);
  if (action === 'update') { const { guest, options, ...rest } = body; Object.assign(one.board.options, options); Object.assign(one.board, rest, { open: false }); if (guest !== undefined) one.board.link = guest ? one.board.link ?? 'demo-link-demo-link-00' : null; }
  if (action === 'lock') one.board.locked = body.locked;
  if (action === 'keep') Object.assign(one.board, { expiresAt: APRIL + (body.keep ? 366 * DAY : 0), keep: { can: !body.keep, undo: body.keep } });
  if (action === 'block') one.blocked = body.blocked ? [...(one.blocked ?? []), body.to] : (one.blocked ?? []).filter(id => id !== body.to);
  if (action === 'open') { one.board.open = true; Object.assign(one.board.options, body.options); }
  if (action === 'date') one.notes.find(n => n.id === body.note).showDate = body.shown;
  if (action === 'delete') boards.delete(id);
  let skipped = 0;
  if (action === 'review') for (const { id: which, revision } of body.notes) { const n = one.notes.find(m => m.id === which); if (n?.revision === revision) n.status = body.status; else skipped += 1; }
  if (action === 'note' || action === 'erase') {
    const from = teaches ? null : 's1', old = one.notes.find(n => n.from === from && n.to === body.to);
    if (action === 'erase') one.notes = one.notes.filter(n => n !== old);
    else if (old) Object.assign(old, { body: body.body, stickers: body.stickers ?? [], color: body.color, status: teaches ? 'approved' : 'waiting', updatedAt: Date.now(), revision: old.revision + 1 });
    else one.notes.push({ ...note(from, body.to, body.body, body.color, teaches ? 'approved' : 'waiting'), stickers: body.stickers ?? [] });
  }
  const data = full(one, teaches); return { ...data, skipped, ...(teaches ? { board: { ...data.board, ...season(one.board, role) } } : {}) };
}
const DOORS = { '/link': ['student', '#/g/demo-link-demo-link-02'], '/link/guest': ['guest', '#/g/demo-link-demo-link-02'], '/family': ['guest', '#/f/demo-family-demo-link1'], '/surprise': ['guest', '#/f/demo-family-demo-link2'], '/surprise/later': ['guest', '#/f/demo-family-demo-link3'], '/manage': ['guest', '#/m/cccccccc-cccc-4ccc-8ccc-000000000001.demo-manage-key-demo-0'], '/member': ['member', '#/'], '/march': ['march', '#/'], '/': ['student', `#/b/${OPEN}`], '/write': ['student', `#/b/${WRITING}`], '/flower': ['student', `#/b/${FLOWER}`], '/tree': ['student', `#/b/${XMAS}`], '/write/tree': ['student', `#/b/${GIFT}`], '/write/star': ['student', `#/b/${EVE}`], '/star': ['student', `#/b/${STAR}`], '/guest/star': ['guest', '#/g/demo-link-demo-link-01'], '/write/flower': ['student', `#/b/${BIRTHDAY}`], '/home': ['student', '#/'], '/teacher': ['teacher', '#/'], '/teacher/board': ['teacher', `#/b/${WRITING}`], '/teacher/class': ['teacher', `#/b/${TOGETHER}`], '/write/class': ['student', `#/b/${TOGETHER}`], '/guest': ['guest', '#/g/demo-link-demo-link-00'], '/welcome': ['guest', '#/'], '/replaced': ['replaced', '#/'] };
createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname), role = /demo=(\w+)/.exec(request.headers.cookie ?? '')?.[1] ?? 'student';
  try {
    if (path.startsWith('/api/')) {
      let text = ''; for await (const part of request) text += part;
      if (role === 'replaced' && /\/rolling\/(boards|papers$)/.test(path)) { response.writeHead(401, { 'Content-Type': 'application/json' }); return response.end(JSON.stringify({ success: false, error: { code: 'SESSION_REQUIRED' } })); }
      const data = answer(path.replace('/api/v1/rolling', ''), text ? JSON.parse(text) : null, role);
      if (data?.failure) { response.writeHead(409, { 'Content-Type': 'application/json' }); return response.end(JSON.stringify({ success: false, error: { code: data.failure } })); }
      response.writeHead(data ? 200 : 404, { 'Content-Type': 'application/json' }); return response.end(JSON.stringify(data ? { success: true, data } : { success: false, error: { code: 'BOARD_NOT_FOUND' } }));
    }
    if (DOORS[path]) { const [who, hash] = DOORS[path]; response.writeHead(200, { 'Content-Type': TYPES['.html'], 'Set-Cookie': `demo=${who}; Path=/` }); return response.end(`<!doctype html><script>localStorage.setItem('rolling-story-origin',location.origin);sessionStorage.clear();location.replace('/index.html'+(location.hash.startsWith('#/r/')?location.hash:'${hash}'))</script>`); }
    const file = join(root, normalize(path)); if (!file.startsWith(root)) throw new Error('outside');
    const content = await readFile(file); response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); response.end(content);
  } catch { if (!response.headersSent) response.writeHead(404); response.end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
