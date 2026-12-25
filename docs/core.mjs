// 화면 없이 확인할 수 있는 규칙 모음 (tests/core.test.mjs).
export const BODY_MAX = 500;
export const COLORS = ['노랑 줄공책', '분홍 하트', '하늘 구름', '연두 잎사귀', '보라 별', '살구 모눈'];
/** 스티커 이름. 순서는 art/stickers.webp 의 칸 순서이고 저장되는 번호이므로 바꾸지 않는다. 새 것은 뒤에 더한다. */
export const STICKERS = ['하트', '별', '네잎클로버', '벚꽃', '구름', '해', '무지개', '달', '종이학', '유리병', '종이비행기', '편지', '나비', '잎사귀', '축구공', '선물'];
export const STICKER_MAX = 4;
/** 글감 도우미. 빈칸을 스스로 채워야 글이 되므로 그대로 베낄 수 없다. */
export const BLANK = '____';
export const PROMPTS = [
  '네가 ____ 해 줬을 때 정말 고마웠어.', '내가 ____ 때문에 힘들었는데, 네가 옆에서 ____ 해 줘서 힘이 났어.', '지난번에 ____ 빌려줘서 고마워. 덕분에 ____ 할 수 있었어.', '너는 기억 못 할지도 모르지만, ____ 했던 거 나는 기억해.',
  '너는 ____ 을(를) 정말 잘해. 특히 ____ 할 때 놀랐어.', '네가 ____ 하는 모습을 보고 나도 따라 해 보고 싶었어.', '우리 반에서 ____ 하면 네가 제일 먼저 떠올라.', '네가 ____ 라고 말해 준 덕분에 기분이 좋아졌어.',
  '너랑 ____ 했던 날이 제일 재미있었어.', '____ 시간에 같이 ____ 했던 거 기억나? 또 하고 싶어.', '처음 만났을 때는 ____ 인 줄 알았는데, 지내 보니 ____ 해서 좋았어.', '모둠 활동 때 네가 ____ 맡아 줘서 우리가 잘 끝낼 수 있었어.',
  '너에게 배운 게 있어. 바로 ____ (이)야.', '네가 ____ 을(를) 끝까지 하는 걸 보고 대단하다고 생각했어.', '아직 말 못 했는데, ____ 때 미안했어. 앞으로는 ____ 할게.', '너랑 많이 이야기해 보지 못했지만, ____ 하는 모습이 좋아 보였어.',
  '다음에는 너랑 ____ 을(를) 같이 해 보고 싶어.', '앞으로 ____ 할 때 내가 옆에서 응원할게.', '네가 ____ 을(를) 꼭 이뤘으면 좋겠어. 왜냐하면 ____', '시간이 지나도 네가 ____ 했던 건 잊지 못할 거야.',
];
export const CLASS_PROMPTS = [
  '우리 반이 ____ 했던 날이 제일 기억에 남아.', '우리 반은 ____ 할 때 정말 멋져.', '처음에는 ____ 걱정했는데, 우리 반이라서 ____ 할 수 있었어.', '우리 반 친구들에게 고마운 게 있어. ____',
  '우리 반에서 ____ 을(를) 배웠어.', '다음에 우리 반이 다 같이 ____ 하면 좋겠어.', '____ 시간에 모두 함께 ____ 했던 게 재미있었어.', '나중에 우리 반을 떠올리면 ____ 이(가) 생각날 것 같아.',
];
/** 선생님이 고르는 모습. 값은 서버(service.ts 의 BoardOptions)와 같고, 서버가 주지 않으면 이 값을 쓴다. */
export const LOOKING = { gift: 'crane', dates: false, look: 'wood', order: 'mixed', decorate: true, length: 500 };
export const GIFTS = { crane: ['종이학 유리병', '마개를 뽑으면 종이학이 날아와 글로 펼쳐져요.'], flower: ['종이꽃 꽃다발', '끈을 풀면 종이꽃이 날아와 글로 펼쳐져요.'], star: ['종이별 밤하늘', '별을 끌어 내리면 종이별이 내려와 글로 펼쳐져요.'], tree: ['종이 장식 트리', '별을 당기면 트리 장식이 종이로 변해 글로 펼쳐져요.'] };
export const LOOKS = { wood: '나무', blossom: '벚꽃', sea: '바다', night: '밤하늘' };
export const ORDERS = { mixed: '섞어서 (쓴 차례를 알 수 없어요)', oldest: '먼저 쓴 글부터', newest: '나중에 쓴 글부터' };
export const LENGTHS = [100, 200, 300, 500];
export const lookOf = board => ({ ...LOOKING, ...board?.options });
/** 한국 날짜 'YYYY-MM-DD'. 시각은 어디에도 보이지 않는다. */
export const dayOf = at => new Date(at + 9 * 36e5).toISOString().slice(0, 10);
export const dayText = day => { const [year, month, date] = day.split('-').map(Number); return `${year}년 ${month}월 ${date}일`; };
/** 받는 학생이 볼 모습 그대로: 고른 차례로 놓고, 보이기로 한 날짜만 붙인다. */
export function asGiven(notes, board) {
  const { order, dates } = lookOf(board), byId = (a, b) => (a.id < b.id ? -1 : 1), way = order === 'newest' ? -1 : 1;
  return [...notes].sort((a, b) => (order === 'mixed' ? 0 : way * (a.updatedAt - b.updatedAt)) || byId(a, b)).map(note => (note.showDate ?? dates) && note.updatedAt ? { ...note, date: dayOf(note.updatedAt) } : note);
}
/** 누가 받는가. 서버가 저장하는 값이다. */
export const KINDS = { each: ['학생마다 하나씩', '모두가 저마다 친구들의 글을 받아요. 가장 많이 써요.'], some: ['고른 학생에게만', '생일이나 전학처럼 몇 명에게만 써요.'], class: ['반 전체가 하나', '한 장에 다 함께 쓰고, 공개하면 모두가 같이 봐요.'] };
/** 상황별 참고 문구. 글에 붙지 않고 읽어 보기만 한다. 첫 칸은 이름, 둘째는 제목과 안내에서 상황을 알아보는 말이다. */
export const THEMES = {
  birthday: ['생일', /생일/, [
    '생일 축하해! 지난번 내 생일에 네가 먼저 축하 노래를 불러 줘서 하루 종일 기분이 좋았어.', '생일 축하해. 쉬는 시간마다 네가 재미있는 이야기를 들려줘서 학교 오는 게 즐거워.', '네 생일이라서 네가 고마웠던 때를 떠올려 봤어. 준비물을 못 챙긴 날 색연필을 나눠 줬잖아.',
    '생일 축하해! 올해는 네가 연습하던 두발자전거를 꼭 타게 되면 좋겠어.', '한 살 더 먹은 걸 축하해. 작년보다 발표 목소리가 커진 네가 멋있어.', '생일에 맛있는 거 많이 먹어! 다음 주에는 나랑 운동장에서 같이 놀자.']],
  term: ['학기말·학년말', /학기|학년|한 해|올해|종업|방학/, [
    '3월에는 서로 말도 잘 못 했는데, 모둠 신문을 만들면서 너랑 친해져서 좋았어.', '이번 학기에 수학이 어려웠는데 네가 쉬는 시간에 다시 알려 줘서 포기하지 않았어.', '현장 체험 학습 때 버스에서 같이 끝말잇기 한 게 제일 기억에 남아.',
    '네가 한 해 동안 화분에 물을 꼬박꼬박 주는 걸 봤어. 덕분에 교실이 환했어.', '싸웠던 날 네가 먼저 말을 걸어 줘서 고마웠어. 나도 다음에는 먼저 사과할게.', '방학 동안 잘 지내. 다음 학기에는 너랑 같이 도서관 봉사를 해 보고 싶어.']],
  graduate: ['졸업', /졸업|중학교/, [
    '1학년 때 급식실 가는 길을 몰라 헤맸는데 네가 손잡고 데려다줬던 거, 아직도 기억해.', '졸업 축하해. 운동회 이어달리기에서 넘어지고도 끝까지 달리던 네 모습은 잊지 못할 거야.', '중학교에 가면 반이 달라지겠지만, 등굣길에 만나면 꼭 인사하자.',
    '너는 궁금한 게 있으면 끝까지 찾아보잖아. 중학교에 가서도 그 모습 그대로일 것 같아.', '졸업 사진 찍던 날 네가 웃겨 줘서 다들 눈을 감았잖아. 그 사진을 볼 때마다 웃을 거야.', '6년 동안 고마웠어. 특히 내가 아파서 결석했을 때 알림장을 챙겨 준 일이 고마워.']],
  leave: ['전학 가는 친구', /전학 가|어디에 있든|새 학교|떠나/, [
    '네가 전학 간다고 해서 많이 아쉬워. 점심시간마다 같이 하던 피구가 생각날 거야.', '새 학교에서도 금방 친구가 생길 거야. 나한테도 네가 먼저 말을 걸어 줬잖아.', '너랑 만든 과학 상자 작품이 아직 교실 뒤에 있어. 볼 때마다 네 생각이 날 것 같아.',
    '새 학교가 낯설면 우리 반에서 네가 장기 자랑 하던 날을 떠올려 봐. 정말 멋졌어.', '이사 가는 곳에 가게 되면 연락할게. 그때 네가 좋아하는 떡볶이 같이 먹자.', '전에 내가 놀려서 속상했지? 헤어지기 전에 꼭 미안하다고 말하고 싶었어.']],
  join: ['전학 온 친구', /전학 온|새로 온|환영|반가워/, [
    '우리 반에 온 걸 환영해! 급식실 가는 길이 헷갈리면 나랑 같이 가자.', '첫날 자기소개할 때 그림 그리는 걸 좋아한다고 했지? 나도 좋아해서 반가웠어.', '처음에는 떨렸을 텐데 먼저 웃으며 인사해 줘서 고마웠어.',
    '우리 반은 비 오는 날 보드게임을 해. 다음에 비가 오면 우리 모둠으로 와.', '체육 시간에 네가 공을 패스해 줘서 같이 골을 넣었잖아. 벌써 오래된 친구 같았어.', '나도 2학년 때 전학 와서 그 마음을 알아. 모르는 게 있으면 언제든지 물어봐.']],
  praise: ['칭찬', /칭찬|좋은 점을/, [
    '네가 바닥에 떨어진 쓰레기를 아무 말 없이 줍는 걸 봤어. 나도 따라 하게 됐어.', '모둠 활동 때 의견이 갈렸는데, 네가 한 명씩 말하게 해 줘서 잘 끝났어.', '리코더 시험 전에 네가 매일 연습하는 걸 봤어. 마지막 곡이 정말 좋았어.',
    '동생들이 복도에서 부딪혔을 때 네가 먼저 괜찮냐고 물어봤잖아. 다정해 보였어.', '발표하다 틀렸는데도 웃으면서 다시 말하는 네가 용감해 보였어.', '도서관에서 빌린 책을 다음 사람이 보기 좋게 정리하는 모습이 멋졌어.']],
  class: ['우리 반', null, CLASS_PROMPTS],
  any: ['언제든지', null, PROMPTS],
};
/** 롤링페이퍼의 제목을 먼저, 그다음 안내를 보고 상황을 고른다. */
export function themeOf({ kind, title = '', guidance = '' }) {
  if (kind === 'class') return 'class';
  for (const text of [title, guidance]) { const hit = Object.keys(THEMES).find(key => THEMES[key][1]?.test(text)); if (hit) return hit; }
  return 'any';
}
export const SAMPLE = '체육 시간에 내가 넘어졌을 때 네가 제일 먼저 달려와 줬잖아. 창피했는데 네가 괜찮다고 해 줘서 마음이 놓였어. 고마워!';
/** 방금 본 것을 빼고 세 문장을 고른다. */
export function pickPrompts(seen = [], random = Math.random, from = PROMPTS) {
  const left = from.filter(text => !seen.includes(text)), picked = [];
  while (picked.length < 3 && left.length) picked.push(left.splice(Math.floor(random() * left.length), 1)[0]);
  return picked;
}
/** 선생님이 새로 만들 때 고르는 안내 예시. */
export const OCCASIONS = [
  { kind: 'each', name: '학년 마무리', title: '한 해 동안 고마웠어', guidance: '올해 친구와 있었던 일 하나를 떠올리고, 그때 내 마음이 어땠는지 함께 써 주세요.' },
  { kind: 'each', name: '학기 마무리', title: '이번 학기에 고마웠어', guidance: '이번 학기에 친구와 함께한 일 하나를 떠올리고, 다음 학기에 같이 하고 싶은 일도 써 주세요.' },
  { kind: 'each', name: '졸업', title: '졸업을 앞둔 우리에게', guidance: '친구가 했던 멋진 행동과, 중학교에 가서도 응원하고 싶은 점을 써 주세요.' },
  { kind: 'some', name: '생일', title: '생일을 축하해', guidance: '축하한다는 말에 친구의 좋은 점 한 가지를 꼭 더해 주세요.' },
  { kind: 'some', name: '전학 가는 친구', title: '어디에 있든 응원할게', guidance: '함께해서 즐거웠던 일과 새 학교에서 해 주고 싶은 응원을 써 주세요.' },
  { kind: 'some', name: '전학 온 친구', title: '우리 반에 온 걸 환영해', guidance: '친구에게 알려 주고 싶은 우리 반 이야기나, 같이 해 보고 싶은 일을 써 주세요.' },
  { kind: 'each', name: '칭찬', title: '너의 좋은 점을 찾았어', guidance: '이번 달에 직접 본 친구의 행동을 칭찬해 주세요. 외모 이야기는 쓰지 않아요.' },
  { kind: 'class', name: '우리 반 추억', title: '우리 반이 함께한 날들', guidance: '우리 반이 함께해서 좋았던 날을 하나 골라, 무슨 일이 있었는지 써 주세요.' },
];
const HURT = /바보|멍청|못생|뚱뚱|돼지|꺼져|죽어|죽을래|찐따|왕따|재수\s?없|짜증\s?나|ㅅㅂ|ㅂㅅ|ㅈㄹ|시발|씨발|병신|존나|새끼|미친/;
const PLAIN = /안녕|고마워요?|고맙습니다|감사해요?|사랑해|좋아해|미안해|축하해|생일|최고야?|화이팅|파이팅|힘내|친하게|사이좋게|지내자?|잘|앞으로도?|내년에도?|우리|너는?|네가|나는?|정말|진짜|많이|항상|계속|착해|예뻐|멋져|재밌어|그냥|ㅋ+|ㅎ+|ㅠ+/g;
const bare = text => text.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
const SAMPLES = [SAMPLE, ...Object.values(THEMES).flatMap(theme => theme[2])].filter(text => !text.includes(BLANK)).map(bare);
/** 다시 볼 만한 까닭. 막지는 않고 알려 주기만 한다. others 는 같은 사람이 다른 친구에게 쓴 글이다. */
export function concerns(text, others = []) {
  const found = [], plain = bare(text);
  if (HURT.test(text)) found.push('hurt');
  if (plain && others.some(other => bare(other) === plain)) found.push('same');
  if (SAMPLES.some(text => plain.includes(text) && plain.length - text.length < 10)) found.push('copy');
  if (/([^\s.])\1{5,}/u.test(text)) found.push('repeat');
  if ([...plain].length < 10) found.push('short'); else if ([...bare(text.replace(PLAIN, ''))].length < 5) found.push('plain');
  return found;
}
/** 쓰는 학생에게 하는 말. */
export const ADVICE = {
  hurt: '친구가 읽으면 속상할 수 있는 말이 있어요. 다른 말로 바꿔 볼까요?', same: '다른 친구에게 쓴 글과 똑같아요. 이 친구와 있었던 일을 하나 더해 볼까요?', copy: '참고 문구와 똑같아요. 이 친구와 정말 있었던 일로 바꿔 볼까요?', repeat: '같은 글자가 길게 이어져요. 그 자리에 하고 싶은 말을 써 볼까요?',
  short: '조금 짧아요. 언제 있었던 일인지 한 문장만 더해 볼까요?', plain: '누구에게나 할 수 있는 말이에요. 이 친구만의 이야기를 하나 더해 볼까요?',
};
/** 선생님에게 붙이는 표시. */
export const FLAGS = { hurt: '살펴볼 말', same: '여러 명에게 똑같은 글', copy: '참고 문구 그대로', repeat: '같은 글자 반복', short: '아주 짧은 글', plain: '구체적이지 않은 글' };
export const concernsOf = (note, notes) => note.from === null ? [] : concerns(note.body, notes.filter(other => other !== note && other.from === note.from).map(other => other.body));
export const STATUS = { waiting: '선생님 확인 전', approved: '선생님 확인 완료', returned: '다시 써 주세요' };
/** 이만큼도 받지 못한 학생을 선생님에게 알린다. */
export const FEW = 3;

/** PostgreSQL 과 같이 글자(코드 포인트) 수로 센다. */
export const lengthOf = text => [...text.trim()].length;
/** 반 전체가 함께 쓰는 종이의 받는 이. 번호가 0 이다. */
export const label = ({ number, name }) => (number === 0 ? name : name ? `${number}번 ${name}` : `${number}번`);

export function when(at) {
  return new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
}
export function phase(board) {
  if (board.open) return { key: 'open', text: '공개됨' };
  if (board.locked) return { key: 'locked', text: '쓰기 멈춤' };
  return board.opensAt === null ? { key: 'writing', text: '쓰는 중' } : { key: 'writing', text: `쓰는 중 · ${when(board.opensAt)} 공개` };
}
/** datetime-local 칸의 값과 시각을 이 기기의 시간대로 바꾼다. */
export function toLocalInput(at) {
  if (at === null) return '';
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export function fromLocalInput(value) {
  if (!value) return null;
  const at = new Date(value).getTime();
  return Number.isFinite(at) ? at : null;
}
/** 돌려보낸 글은 아직 받은 글이 아니다. */
export function countsFor(students, notes) {
  const counts = new Map(students.map(student => [student.id, { ...student, received: 0, written: 0 }]));
  for (const note of notes) {
    if (note.status !== 'returned' && counts.has(note.to)) counts.get(note.to).received += 1;
    if (note.from && counts.has(note.from)) counts.get(note.from).written += 1;
  }
  return [...counts.values()];
}
/** writers 는 쓸 수 있는 사람 수다. 혼자 쓰는 반이면 알리지 않는다. */
export const needCare = (counts, writers = counts.length) => counts.filter(student => student.received < Math.min(FEW, writers - 1)).sort((a, b) => a.received - b.received || a.number - b.number);
export function batches(items, size = 100) {
  const parts = [];
  for (let at = 0; at < items.length; at += size) parts.push(items.slice(at, at + size));
  return parts;
}
/** 아직 쓰지 않은 친구 가운데 한 명. */
export function pickFriend(students, random = Math.random) {
  const left = students.filter(student => !student.note);
  return left.length ? left[Math.floor(random() * left.length)] : null;
}
const MESSAGES = {
  OFFLINE: '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', SERVER_BUSY: '지금 쓰는 사람이 많아요. 잠시 뒤 다시 눌러 주세요.',
  RATE_LIMITED: '너무 빨리 여러 번 눌렀어요. 잠시 뒤 다시 눌러 주세요.', SESSION_REQUIRED: '로그인이 끝났어요. 다시 로그인하면 이어서 할 수 있어요.',
  PERSON_CHANGED: '다른 사람이 로그인했어요. 다시 로그인해 주세요.', BOARD_OPEN: '이미 공개되어 이제 쓰거나 고칠 수 없어요.',
  BOARD_NOT_FOUND: '없어진 롤링페이퍼예요.', BOARD_LOCKED: '선생님이 지금은 쓰기를 멈췄어요. 쓰던 글은 그대로 두었다가 나중에 저장해 주세요.', WRITER_BLOCKED: '지금은 글을 쓸 수 없어요. 선생님께 여쭤보세요.', NAMES_FIXED: '이미 쓴 글이 있어서 이름을 공개하도록 바꿀 수 없어요.', TOO_MANY_NOTES: '글이 너무 많이 모였어요. 선생님께 알려 주세요.', NOTE_TOO_LONG: '선생님이 정한 글자 수보다 길어요. 조금 줄여 주세요.', NOTE_NOT_FOUND: '그 사이 지워진 글이에요. 새로 고쳐 주세요.', LINK_CLOSED: '이 링크는 닫혔어요. 선생님께 새 링크를 받아 주세요.', STUDENT_NOT_FOUND: '이 친구를 찾지 못했어요. 화면을 새로 고쳐 주세요.',
  TOO_MANY_BOARDS: '롤링페이퍼는 한 반에 30개까지예요. 쓰지 않는 것을 지워 주세요.', NO_CLASSROOM: '놀스토리에서 학급을 먼저 만들어 주세요.',
  ROLLING_OFF: '롤링페이퍼를 준비하고 있어요. 조금 뒤에 다시 와 주세요.',
};
export const messageOf = error => MESSAGES[error?.code] ?? '하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
export const needsLogin = error => error?.code === 'SESSION_REQUIRED' || error?.code === 'PERSON_CHANGED';
