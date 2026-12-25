// 로그인 없이 모든 화면을 보는 로컬 서버: npm run demo → http://localhost:8179/ (공개되는 docs 에는 들어가지 않는다)
//   /          학생: 받은 글을 여는 유리병      /write    학생: 친구에게 쓰기      /teacher  선생님
//   /flower    학생: 종이꽃 꽃다발           /write/flower  꽃으로 접히는 글쓰기
//   /tree      학생: 크리스마스 트리           /write/tree  장식으로 접히는 글쓰기
//   /star      학생: 종이별 밤하늘           /write/star    별로 접히는 글쓰기      /guest/star    로그인 없이 보는 밤하늘
//   /welcome   로그인 전 소개                 /home     학생: 목록            NOTES=30 PORT=… 로 바꿀 수 있다
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../docs/', import.meta.url)), port = Number(process.env.PORT ?? 8179), count = Number(process.env.NOTES ?? 12);
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const WORDS = ['급식 당번 바꿔 줘서 고마워!', '같이 줄넘기 연습해서 즐거웠어', '운동회 때 끝까지 뛰는 모습이 멋있었어.', '발표할 때 제일 먼저 웃어 줘서 용기가 났어.\n나도 다른 친구가 발표할 때 그렇게 해 줄게.', '너는 모르는 문제를 끝까지 설명해 주는 친구야. 네 덕분에 분수가 쉬워졌어!', '네 그림 볼 때마다 기분이 좋아져. 내년에도 많이 그려 줘.', '넘어졌을 때 보건실까지 같이 가 줘서 정말 고마웠어.', '내년에도 같이 축구하자!'];
const NAMES = ['가온', '나래', '다온', '라온', '마루', '바다', '사랑', '아라', '자람', '차오름', '하늘', '한별'];
const students = NAMES.map((name, i) => ({ id: `s${i + 1}`, number: i + 1, name }));
const OPEN = '11111111-1111-4111-8111-111111111111', WRITING = '22222222-2222-4222-8222-222222222222';
const TOGETHER = '33333333-3333-4333-8333-333333333334', BIRTHDAY = '44444444-4444-4444-8444-444444444440', CLASS = { id: 'class', number: 0, name: '우리 반' };
const FLOWER = '55555555-5555-4555-8555-555555555552', LOOK = { gift: 'crane', dates: false, look: 'wood', order: 'mixed', decorate: true, length: 500 };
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
for (const one of boards.values()) one.board.options = { ...LOOK, ...one.board.options };
const day = (n, board) => (n.showDate ?? board.options.dates) ? { date: new Date(n.updatedAt + 9 * 36e5).toISOString().slice(0, 10) } : {};
const receivers = board => board.kind === 'class' ? [CLASS] : board.kind === 'some' ? students.filter(s => board.targets.includes(s.id)) : students;
const full = ({ board, notes, blocked = [] }, teaches) => teaches ? { teaches, stickers: true, board, students, recipients: receivers(board), blocked, notes }
  : { teaches, stickers: true, board: { ...board, blocked: blocked.includes('s1') }, me: students[0], students: receivers(board).filter(s => s.id !== 's1').map(s => { const mine = notes.find(n => n.from === 's1' && n.to === s.id); return { ...s, note: mine ? { body: mine.body, color: mine.color, status: mine.status, stickers: mine.stickers } : null }; }), received: board.open ? notes.filter(n => (n.to === 's1' || n.to === 'class') && n.status === 'approved').map(n => ({ id: n.id, body: n.body, color: n.color, stickers: n.stickers, teacher: n.from === null, ...day(n, board) })) : [] };
const row = ({ board, notes }, teaches) => teaches ? { ...board, notes: notes.length, waiting: notes.filter(n => n.status === 'waiting').length } : { ...board, written: notes.filter(n => n.from === 's1').length, returned: notes.filter(n => n.from === 's1' && n.status === 'returned').length };

const linked = token => [...boards.values()].find(one => one.board.link === token);
function answer(path, body, role) {
  const visit = /^\/guest\/([\w-]{22})(\/note)?$/.exec(path);
  if (visit) {
    const one = linked(visit[1]); if (!one) return null;
    if (visit[2]) one.notes.push({ ...note(null, body.to, body.body, body.color, 'waiting'), guest: body.name, stickers: body.stickers ?? [] });
    const { board, notes } = one, { id, link: _, targets, ...open } = board;
    return { stickers: true, board: open, students: receivers(board), received: board.open && board.kind === 'class' ? notes.filter(n => n.status === 'approved').map(n => ({ id: n.id, body: n.body, color: n.color, stickers: n.stickers, teacher: n.from === null && !n.guest })) : null };
  }
  const teaches = role === 'teacher';
  if (path === '/session') return role === 'guest' ? { signedIn: false } : { signedIn: true, role: teaches ? 'teacher' : 'student', personId: `demo-${role}`, ...(teaches ? { name: '하늘 선생님' } : { number: 1, name: '가온' }) };
  if (path === '/boards' && body) { boards.set(body.id, { board: { id: body.id, title: body.title, guidance: body.guidance, open: false, opensAt: body.opensAt, kind: body.kind ?? 'each', targets: body.targets ?? [], auto: body.auto, named: body.named, link: body.guest ? 'demo-link-demo-link-00' : null, options: { ...LOOK, ...body.options } }, notes: [] }); return {}; }
  if (path === '/boards') return { boards: [...boards.values()].reverse().map(one => row(one, teaches)), teaches, className: '5학년 1반', ...(teaches ? { students } : {}) };
  const [, , id, action] = path.split('/'), one = boards.get(id); if (!one) return null;
  if (action === 'update') { const { guest, options, ...rest } = body; Object.assign(one.board.options, options); Object.assign(one.board, rest, { open: false }); if (guest !== undefined) one.board.link = guest ? one.board.link ?? 'demo-link-demo-link-00' : null; }
  if (action === 'lock') one.board.locked = body.locked;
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
  return { ...full(one, teaches), skipped };
}
const DOORS = { '/': ['student', `#/b/${OPEN}`], '/write': ['student', `#/b/${WRITING}`], '/flower': ['student', `#/b/${FLOWER}`], '/tree': ['student', `#/b/${XMAS}`], '/write/tree': ['student', `#/b/${GIFT}`], '/write/star': ['student', `#/b/${EVE}`], '/star': ['student', `#/b/${STAR}`], '/guest/star': ['guest', '#/g/demo-link-demo-link-01'], '/write/flower': ['student', `#/b/${BIRTHDAY}`], '/home': ['student', '#/'], '/teacher': ['teacher', '#/'], '/teacher/board': ['teacher', `#/b/${WRITING}`], '/teacher/class': ['teacher', `#/b/${TOGETHER}`], '/write/class': ['student', `#/b/${TOGETHER}`], '/guest': ['guest', '#/g/demo-link-demo-link-00'], '/welcome': ['guest', '#/'] };
createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname), role = /demo=(\w+)/.exec(request.headers.cookie ?? '')?.[1] ?? 'student';
  try {
    if (path.startsWith('/api/')) {
      let text = ''; for await (const part of request) text += part;
      const data = answer(path.replace('/api/v1/rolling', ''), text ? JSON.parse(text) : null, role);
      response.writeHead(data ? 200 : 404, { 'Content-Type': 'application/json' }); return response.end(JSON.stringify(data ? { success: true, data } : { success: false, error: { code: 'BOARD_NOT_FOUND' } }));
    }
    if (DOORS[path]) { const [who, hash] = DOORS[path]; response.writeHead(200, { 'Content-Type': TYPES['.html'], 'Set-Cookie': `demo=${who}; Path=/` }); return response.end(`<!doctype html><script>localStorage.setItem('rolling-story-origin',location.origin);sessionStorage.clear();location.replace('/index.html${hash}')</script>`); }
    const file = join(root, normalize(path)); if (!file.startsWith(root)) throw new Error('outside');
    const content = await readFile(file); response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); response.end(content);
  } catch { if (!response.headersSent) response.writeHead(404); response.end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`));
