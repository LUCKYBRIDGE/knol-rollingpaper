// 함께 쓰는 링크를 카톡 그림 카드로 보낸다. 가족 롤링페이퍼의 공유 창을 열 때만 카카오 스크립트를 부르고, 우리 반 화면에서는 부르지 않는다.
// 카카오에는 제목, 안내 한 줄, 링크, 우리 사이트에 있는 선물 그림의 주소만 준다. 글과 쓴 사람은 주지 않고, 파일도 올리지 않는다.
import { ribbonOf } from './art.mjs';
import { GIFTS, lookOf, when } from './core.mjs';

/** 버전과 해시를 고정한 공식 파일. 바꾸면 index.html 의 보안 정책도 함께 고친다. https://developers.kakao.com/docs/ko/javascript/download */
export const SDK = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js';
const HASH = 'sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w';
/** 공개해도 되는 웹 키. 카카오 앱(놀링페이퍼, 1711125)에 등록한 주소에서만 쓸 수 있다. */
const KEY = 'f3898839f74bd31f065da1ca866f2660', SITE = 'https://rollingpaper.knolquiz.com/';
let loading = null;
/** 준비된 카카오를 준다. 실패하면 다음에 다시 부를 수 있다. */
export function loadKakao() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script'), fail = () => { clearTimeout(late); script.remove(); loading = null; reject(new Error('kakao')); }, late = setTimeout(fail, 8000);
    Object.assign(script, { src: SDK, integrity: HASH, crossOrigin: 'anonymous', onerror: fail, onload() {
      try { if (!Kakao.isInitialized()) Kakao.init(KEY); clearTimeout(late); resolve(Kakao); } catch { fail(); }
    } });
    document.head.append(script);
  });
  return loading;
}
export const pictureOf = board => `art/card/${lookOf(board).gift in GIFTS ? lookOf(board).gift : 'crane'}${ribbonOf(board.id) % 3}.jpg`;
/** 받은 사람이 볼 카드. 이미 보낸 카드는 바뀌지 않으므로 글 수처럼 달라지는 것은 적지 않는다. */
export function cardOf(board, link) {
  const address = { webUrl: link, mobileWebUrl: link };
  return { objectType: 'feed', content: { title: board.title, description: board.hidden ? `깜짝 롤링페이퍼예요. ${when(board.opensAt)}에 함께 열려요.` : board.locked ? '한마디씩 모은 롤링페이퍼예요.' : '롤링페이퍼에 한마디 남겨 주세요.', imageUrl: SITE + pictureOf(board), imageWidth: 960, imageHeight: 720, link: address },
    buttons: [{ title: board.locked ? '함께 읽기' : '나도 쓰기', link: address }] };
}
/** 누른 그 순간에 불러야 새 창이 막히지 않는다. 안드로이드 브라우저에서 카톡 앱으로 바로 넘기면 실패할 때가 있어 카카오의 고르는 창을 쓴다(놀아트와 같다). */
export function sendCard(kakao, card) {
  const agent = navigator.userAgent; kakao.Share.sendDefault(/Android/i.test(agent) && !/KAKAOTALK/i.test(agent) ? { ...card, throughTalk: false } : card);
}
