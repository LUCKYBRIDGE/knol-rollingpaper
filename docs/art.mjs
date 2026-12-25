// 화면에 쓰는 그림. 모두 유리병 장면과 같은 코드로 그려 둔 것이다(scripts/stills.mjs, scripts/stickers.mjs).
const picture = (name, className) => { const image = new Image(960, 720); image.src = `art/${name}.webp`; image.alt = ''; image.className = className; image.decoding = 'async'; return image; };
/** 고른 연출의 그림. 유리병이면 sealed·open, 꽃다발이면 posy·posing 을 쓴다. */
export const artOf = (gift, state, index, className) => art(gift === 'flower' ? (state === 'open' ? 'posing' : 'posy') : state, index, className);
/** name: sealed(닫힌 병), open(쓰는 중인 병), posy(꽃다발), posing(만드는 중인 꽃다발), empty(빈 병), sheets(색종이), crane(종이학). 병은 index 에 따라 세 가지 모습이 있다. */
export const art = (name, index = 0, className = 'art') => picture(['sealed', 'open', 'posy', 'posing'].includes(name) ? `${name}${index % 3}` : name, className);
/** 같은 롤링페이퍼는 언제나 같은 병과 끈 색을 갖는다. */
export const ribbonOf = id => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5;
