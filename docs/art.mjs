// 화면에 쓰는 그림. 모두 유리병 장면과 같은 코드로 그려 둔 것이다(scripts/stills.mjs, scripts/stickers.mjs).
const picture = (name, className) => { const image = new Image(960, 720); image.src = `art/${name}.webp`; image.alt = ''; image.className = className; image.decoding = 'async'; return image; };
/** 고른 연출의 그림: [다 모인 모습, 모으는 중인 모습]. */
const GIFT_ART = { crane: ['sealed', 'open'], flower: ['posy', 'posing'], star: ['stars', 'starring'], tree: ['tree', 'treeing'] };
export const artOf = (gift, state, index, className) => art((GIFT_ART[gift] ?? GIFT_ART.crane)[state === 'open' ? 1 : 0], index, className);
/** name: sealed(닫힌 병), open(쓰는 중인 병), posy(꽃다발), posing(만드는 중인 꽃다발), stars(별자리), starring(별이 뜨는 중인 하늘), tree(크리스마스 트리), treeing(꾸미는 중인 트리), empty(빈 병), sheets(색종이), crane(종이학). 병은 index 에 따라 세 가지 모습이 있다. */
export const art = (name, index = 0, className = 'art') => picture(Object.values(GIFT_ART).flat().includes(name) ? `${name}${index % 3}` : name, className);
/** 같은 롤링페이퍼는 언제나 같은 병과 끈 색을 갖는다. */
export const ribbonOf = id => [...id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 5;
