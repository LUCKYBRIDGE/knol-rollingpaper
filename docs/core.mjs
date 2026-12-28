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
export const LOOKING = { gift: 'crane', dates: false, look: 'wood', order: 'mixed', decorate: true, length: 500, hand: 'pen' };
export const GIFTS = { crane: ['종이학 유리병', '마개를 뽑으면 종이학이 날아와 글로 펼쳐져요.'], flower: ['종이꽃 꽃다발', '끈을 풀면 종이꽃이 날아와 글로 펼쳐져요.'], star: ['종이별 밤하늘', '별을 끌어 내리면 종이별이 내려와 글로 펼쳐져요.'], tree: ['종이 장식 트리', '별을 당기면 트리 장식이 종이로 변해 글로 펼쳐져요.'] };
export const LOOKS = { wood: '나무', blossom: '벚꽃', sea: '바다', night: '밤하늘' };
/** 글과 종이 이름에 쓰는 글씨체. size 는 손글씨와 비슷한 크기로 보이게 맞춘 배율(style.css 의 --k 와 같다), file 은 저장한 HTML 에 함께 넣는 글꼴과 그 라이선스. */
const GOTHIC = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const HANDS = {
  pen: { name: '손글씨', family: '"Knol Story Pen", cursive', size: 1, file: 'fonts/pen' }, round: { name: '둥근 글씨', family: `Jua, ${GOTHIC}`, size: .8, file: 'fonts/round' },
  serif: { name: '바탕 글씨', family: `"Knol Story Serif", ${GOTHIC}`, size: .74, file: 'fonts/serif' }, plain: { name: '반듯한 글씨', family: GOTHIC, size: .74, file: null },
};
export const ORDERS = { mixed: '섞어서 (쓴 차례를 알 수 없어요)', oldest: '먼저 쓴 글부터', newest: '나중에 쓴 글부터' };
export const LENGTHS = [100, 200, 300, 500];
export const lookOf = board => ({ ...LOOKING, ...board?.options });
export const handOf = board => HANDS[lookOf(board).hand] ?? HANDS.pen;
/** 캔버스에 쓰는 글꼴 이름. px 는 손글씨일 때의 크기. */
export const fontOf = (hand, px) => `${Math.round(px * hand.size)}px ${hand.family}`;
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
/** 가족 롤링페이퍼의 참고 문구. 모양은 THEMES 와 같다. */
export const FAMILY_THEMES = {
  birthday: ['생신·생일', /생신|생일|환갑|칠순|팔순/, [
    '생신 축하드려요. 어릴 때 시장에 가면 꼭 호떡을 사 주시던 게 아직도 생각나요.', '할머니, 생신 축하해요! 방학 때 같이 만든 만두가 세상에서 제일 맛있었어요.', '생일 축하해. 네가 처음 걷던 날 온 가족이 손뼉 치던 게 엊그제 같은데 벌써 이렇게 컸네.',
    '아버지, 무뚝뚝해서 말은 못 했지만 새벽마다 먼저 일어나 차를 데워 두신 거 다 알고 있었어요.', '올해는 가고 싶다고 하신 바다에 꼭 같이 가요. 제가 운전할게요.', '생일 축하해! 힘들 때마다 전화 받아 줘서 고마워. 올해는 네 이야기도 많이 들려줘.']],
  thanks: ['고마운 마음', /어버이|고마|감사|사랑/, [
    '엄마, 도시락 뚜껑에 써 주던 짧은 편지 덕분에 점심시간이 기다려졌어요.', '아빠가 자전거 뒤를 잡아 주다가 몰래 손을 놓은 날, 저 정말 기뻤어요.', '늦게 들어온 날에도 국을 다시 데워 주셔서 고마워요. 이제는 제가 차려 드릴게요.',
    '형, 내가 시험 망친 날 아무 말 없이 떡볶이 사 준 거 고마웠어.', '아이 키워 보니 이제야 알겠어요. 두 분이 얼마나 애쓰셨는지요.', '언니가 물려준 옷이 창피하다고 울었던 거 미안해. 사실 언니가 입은 게 멋져 보였어.']],
  wedding: ['결혼·돌잔치', /결혼|돌잔치|첫돌|약혼|두 사람/, [
    '결혼 축하해! 둘이 처음 인사 왔던 날, 서로 반찬을 챙겨 주는 모습이 참 보기 좋았어.', '싸운 날에도 밥은 같이 먹으면 좋겠어. 우리가 살아 보니 그게 제일이더라.', '첫돌 축하해. 네가 태어난 날 밤, 온 가족이 전화기를 붙들고 웃고 울었단다.',
    '두 분 결혼기념일 축하드려요. 산책하실 때 늘 손잡고 걷는 모습이 좋아요.', '언니, 이제 자주 못 봐도 매주 전화하자. 결혼 정말 축하해.', '건강하게만 자라렴. 이모가 자전거는 꼭 가르쳐 줄게.']],
  cheer: ['응원', /응원|수능|시험|취업|군대|입대|유학|이사|퇴원|힘내/, [
    '매일 늦게까지 불 켜진 네 방을 봤어. 결과가 어떻든 우리는 네가 자랑스러워.', '훈련 힘들지? 네가 좋아하는 김치찌개 끓여 놓고 기다릴게.', '새로운 곳이 낯설면 언제든 전화해. 밤늦어도 괜찮아.',
    '병원에서도 간호사님께 농담하시던 우리 아빠, 얼른 나아서 또 같이 등산 가요.', '떨리면 어릴 때 우리가 하던 것처럼 손가락 열 개를 천천히 접어 봐.', '첫 출근 축하해! 첫날 신은 구두 불편하면 말해. 내가 하나 사 줄게.']],
  year: ['새해·연말', /새해|설날|추석|연말|크리스마스|한 해|올해/, [
    '올해 제일 좋았던 날은 다 같이 바닷가에서 라면 끓여 먹은 날이야.', '새해에는 건강 검진 미루지 마세요. 제가 예약해 드릴게요.', '한 해 동안 고생 많았어. 우리 가족이 모두 무사히 모여서 그것만으로 고마워.',
    '메리 크리스마스! 작년에 만든 삐뚤빼뚤한 케이크, 올해도 같이 만들자.', '추석에 송편 빚다가 다 같이 웃은 게 자꾸 생각나요. 다음에도 꼭 모여요.', '내년에는 한 달에 한 번 영상 통화 하기로 해요. 제가 먼저 걸게요.']],
  any: ['언제든지', null, [
    '우리 가족 여행 중에 길을 잃어서 헤맸던 날이 이상하게 제일 재미있었어.', '말로 하기 쑥스러워서 여기에 써요. 항상 제 편이 되어 줘서 고마워요.', '요즘 통화할 때 목소리가 피곤해 보여서 걱정했어. 이번 주말에 밥 먹으러 갈게.',
    '우리 집 거실에서 다 같이 귤 까먹던 겨울이 그리워.', '어릴 때 써 주신 편지를 아직 가지고 있어요. 이번에는 제가 써 볼게요.', '막내가 벌써 이만큼 컸다니! 같이 찍은 사진을 보면서 한참 웃었어.']],
};
export const familyThemeOf = ({ title = '', guidance = '' }) => { for (const text of [title, guidance]) { const hit = Object.keys(FAMILY_THEMES).find(key => FAMILY_THEMES[key][1]?.test(text)); if (hit) return hit; } return 'any'; };
export const FAMILY_LOOK = { gift: 'flower', dates: true, order: 'oldest' };
export const FAMILY_OCCASIONS = [
  { name: '생신', title: '생신을 축하드려요', guidance: '함께한 일 가운데 기억에 남는 일을 하나씩 써 주세요.' },
  { name: '어버이날', title: '엄마 아빠, 고마워요', guidance: '말로 하지 못했던 고마운 일을 써 주세요.' },
  { name: '생일', title: '생일 축하해', guidance: '축하 인사와 함께, 올 한 해 바라는 일을 써 주세요.' },
  { name: '결혼', title: '두 사람의 시작을 축하해', guidance: '두 사람에게 해 주고 싶은 말을 써 주세요.' },
  { name: '응원', title: '우리가 응원할게', guidance: '힘이 날 만한 한마디를 써 주세요.' },
  { name: '한 해 마무리', title: '올해 우리 가족', guidance: '올해 가장 좋았던 날과, 내년에 함께하고 싶은 일을 써 주세요.' },
];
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

/** 낱말에서 줄을 나눈다. 한 줄보다 긴 낱말만 글자에서 자른다. wide(글) 는 그 글의 폭이다. */
export function wrapWords(text, width, wide) {
  const lines = [];
  for (const row of text.split('\n')) {
    let line = '';
    for (const word of row.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (wide(next) <= width) { line = next; continue; }
      if (line) lines.push(line);
      line = '';
      for (const letter of word) { if (line && wide(line + letter) > width) { lines.push(line); line = ''; } line += letter; }
    }
    lines.push(line);
  }
  return lines;
}
/**
 * 영상에서 내려가는 빠르기. 글마다 읽을 시간을 그 글이 놓인 높이에 나눠 주고, 화면 가운데가 그만큼 머물며 내려간다.
 * notes: [{ y, h, letters }], at(초) 는 그때 화면 위쪽의 자리다. 아주 많으면 4분 안에 끝나게 서두른다.
 */
export function pace(notes, height, view, longest = 240) {
  const BIN = 10, bins = new Float64Array(Math.max(1, Math.ceil(height / BIN))).fill(BIN / 900);
  for (const { y, h, letters } of notes) { const first = Math.floor(y / BIN), count = Math.max(1, Math.round(h / BIN)), each = (.9 + letters * .07) / count; for (let i = first; i < Math.min(bins.length, first + count); i += 1) bins[i] += each; }
  const smooth = bins.map((_, i) => { let sum = 0, n = 0; for (let k = Math.max(0, i - 14); k <= Math.min(bins.length - 1, i + 14); k += 1) { sum += bins[k]; n += 1; } return sum / n; });
  const total = smooth.reduce((sum, value) => sum + value, 0), hurry = Math.min(1, longest / total), ends = []; let sum = 0;
  for (const value of smooth) { sum += value * hurry; ends.push(sum); }
  const last = Math.max(0, height - view); let i = 0;
  return { seconds: sum, at(time) { if (time >= sum) return last; if (i && ends[i - 1] > time) i = 0; while (ends[i] < time) i += 1; const from = i ? ends[i - 1] : 0, middle = (i + (time - from) / (ends[i] - from)) * BIN; return Math.min(last, Math.max(0, middle - view / 2)); } };
}
/** 저장할 파일 이름. 기기가 받지 않는 글자를 뺀다. */
export const fileName = (title, who, tail, kind) => `${[title, who].filter(Boolean).join(' - ').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ]+|[. ]+$/g, '').slice(0, 80) || '롤링페이퍼'}${tail}.${kind}`;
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
export function writingRules(board) {
  const { mode, allowEdit, allowErase, showHints, showProgress } = lookOf(board);
  const each = board.kind === 'each';
  return { round: each && mode !== 'free', free: !each || mode !== 'round',
    edit: allowEdit !== false, erase: allowErase !== false, hints: showHints !== false, progress: showProgress !== false };
}
const MESSAGES = {
  NUMBER_OUTSIDE_BOARD: '내 번호가 간편 명단에 없어요. 선생님께 명단을 확인해 달라고 해 주세요.',
  CARD_INVALID: '카드가 맞지 않거나 기간이 끝났어요. 내 번호와 열람번호 또는 최신 카드를 확인해 주세요.',
  CARD_LOCKED: '열람번호를 여러 번 잘못 입력했어요. 10분 후에 다시 시도하거나 개인 QR을 찍어 주세요.',
  CARD_NOT_OPEN: '아직 공개 전이에요. 선생님이 공개하면 이 카드를 다시 열어 주세요.',
  CARDS_UNAVAILABLE: '이 활동에서는 열람 카드를 만들 수 없어요.',
  WRITING_MODE: '쓰기 순서가 바뀌었어요. 글을 복사해 두고 활동을 다시 열어 주세요.',
  EDIT_DISABLED: '선생님이 보낸 글 수정을 꺼 두셨어요.', ERASE_DISABLED: '선생님이 보낸 글 삭제를 꺼 두셨어요.',
  OFFLINE: '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', SERVER_BUSY: '지금 쓰는 사람이 많아요. 잠시 뒤 다시 눌러 주세요.',
  RATE_LIMITED: '너무 빨리 여러 번 눌렀어요. 잠시 뒤 다시 눌러 주세요.', SESSION_REQUIRED: '로그인이 끝났어요. 다시 로그인하면 이어서 할 수 있어요.',
  PERSON_CHANGED: '다른 사람이 로그인했어요. 다시 로그인해 주세요.', BOARD_OPEN: '이미 공개되어 이제 쓰거나 고칠 수 없어요.',
  BOARD_NOT_FOUND: '없어진 롤링페이퍼예요.', BOARD_LOCKED: '선생님이 지금은 쓰기를 멈췄어요. 쓰던 글은 그대로 두었다가 나중에 저장해 주세요.', WRITER_BLOCKED: '지금은 글을 쓸 수 없어요. 선생님께 여쭤보세요.', NAMES_FIXED: '이미 쓴 글이 있어서 이름을 공개하도록 바꿀 수 없어요.', TOO_MANY_NOTES: '글이 너무 많이 모였어요. 선생님께 알려 주세요.', NOTE_TOO_LONG: '선생님이 정한 글자 수보다 길어요. 조금 줄여 주세요.', NOTE_NOT_FOUND: '그 사이 지워진 글이에요. 새로 고쳐 주세요.', LINK_CLOSED: '이 링크는 닫혔거나 기한이 지났어요. 링크를 보내 준 사람에게 물어봐 주세요.', STUDENT_NOT_FOUND: '이 친구를 찾지 못했어요. 화면을 새로 고쳐 주세요.',
  AFTER_DEADLINE: '자동 삭제 시각보다 앞선 공개 시간을 골라 주세요.',
  TOO_MANY_BOARDS: '계정에 둘 수 있는 만큼 다 찼어요. 선생님은 30개, 일반 계정은 2개까지예요. 쓰지 않는 것을 지워 주세요.', NO_CLASSROOM: '놀스토리에서 학급을 먼저 만들어 주세요.',
  PAPER_LOCKED: '만든 사람이 쓰기를 멈췄어요. 쓰던 글은 그대로 두었다가 나중에 저장해 주세요.', PAPER_FULL: '글 100개가 모두 찼어요. 만든 사람에게 알려 주세요.', NOTE_NOT_YOURS: '이 글은 쓴 기기에서만 고칠 수 있어요.', ADULTS_ONLY: '학생 계정으로는 만들 수 없어요. 링크를 받은 롤링페이퍼에 쓰는 것은 할 수 있어요.',
  TOO_MANY_TODAY: '오늘 만들 수 있는 만큼 만들었어요. 내일 다시 만들거나 로그인해 주세요.', SHARED_FULL: '지금은 새로 만들 자리가 없어요. 놀퀴즈 아이디로 로그인하면 만들 수 있어요.', KEEP_TOO_EARLY: '1년 더 보관은 지워지는 해 3월부터 신청할 수 있어요.', KEEP_NOT_NEEDED: '이 롤링페이퍼의 보관 기간은 연장할 수 없어요.',
  ROLLING_OFF: '롤링페이퍼를 준비하고 있어요. 조금 뒤에 다시 와 주세요.',
};
export const messageOf = error => MESSAGES[error?.code] ?? '하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
/** 학생이 다른 기기에서 로그인해 이 기기가 로그아웃됐으면 서버가 그 시각을 준다. 이미 닫은 안내면 0. */
export const replacedAt = (session, seen = 0) => session?.signedIn === false && Number.isSafeInteger(session.replacedAt) && session.replacedAt > seen ? session.replacedAt : 0;
export const ELSEWHERE = '다른 기기에서 로그인해서 여기서는 로그아웃됐어요.';
export const needsLogin = error => error?.code === 'SESSION_REQUIRED' || error?.code === 'PERSON_CHANGED';

/** 명단의 배열 순서나 결번에 관계없이 자기 다음 번호부터 한 바퀴 돈다. */
export function roundOrder(students, self) {
  return students.filter(s => s.id !== self.id).sort((a, b) =>
    Number(a.number <= self.number) - Number(b.number <= self.number) || a.number - b.number);
}

export function nextLetter(students, self) {
  const order = roundOrder(students, self);
  return order.find(s => !s.note) ?? order.find(s => s.note.status === 'returned');
}

/** 교사 전용. 비회원이 적은 이름을 학생 계정의 실적으로 합치지 않는다. */
export function authoredNotes(board, writer, notes) {
  return notes.filter(n => board.quickSize ? (n.guest === writer.number + '번' || (n.from === writer.id && n.writerName !== undefined)) : n.from === writer.id);
}

export function writingRecord(board, people, writer, notes) {
  const sent = authoredNotes(board, writer, notes);
  const rows = { approved: [], waiting: [], returned: [], missing: [] };
  for (const person of people) {
    if (person.id === writer.id) continue;
    const statuses = sent.filter(n => n.to === person.id).map(n => n.status);
    const state = ['approved', 'waiting', 'returned'].find(key => statuses.includes(key)) ?? 'missing';
    rows[state].push(person);
  }
  return rows;
}

/** 교사 검토 화면에서만 사용한다. 받는 사람 화면과 인쇄, 저장에는 board.named만 적용한다. */
export function teacherWriter(note, names) {
  if (note.guest) return note.guest + ' 씀 (비회원 · 직접 입력)';
  if (note.from === null) return '선생님이 씀';
  return (names.get(note.from) ?? '명단에 없는 학생') + ' 씀';
}

// 기존 편지의 from만 학급 계정과 연결한다. 직접 적은 번호로 작성자를 추측하지 않는다.
export function accountWriter(note, names) {
  return !note.guest && note.from && names.has(note.from) ? note.from : null;
}
