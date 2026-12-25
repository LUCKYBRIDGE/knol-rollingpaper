import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { GIFTS } from '../docs/core.mjs';
import { SDK, cardOf, pictureOf } from '../docs/kakao.mjs';

const link = 'https://rollingpaper.knolquiz.com/#/f/abcdefghijklmnopqrstuv', board = { id: 'abcdefghijklmnopqrstuv', title: '할머니께', guidance: '비밀 안내', notes: [{ body: '비밀 글', by: '삼촌' }], options: { gift: 'star' } };
test('카톡 카드에는 제목, 안내 한 줄, 링크만 있고 글과 쓴 사람은 없다', () => {
  const card = cardOf(board, link), text = JSON.stringify(card);
  assert.equal(card.content.title, '할머니께'); assert.equal(card.content.link.webUrl, link); assert.equal(card.buttons[0].title, '나도 쓰기'); assert.doesNotMatch(text, /비밀|삼촌/);
  assert.equal(cardOf({ ...board, locked: true }, link).buttons[0].title, '함께 읽기'); assert.match(cardOf({ ...board, hidden: true, opensAt: Date.now() }, link).content.description, /깜짝 롤링페이퍼/);
});
test('카드 그림은 연출마다 있고 모르는 연출은 유리병으로 보인다', async () => {
  for (const gift of Object.keys(GIFTS)) for (const id of ['a', 'b', 'c', 'd', 'e']) await access(new URL(`../docs/${pictureOf({ id, options: { gift } })}`, import.meta.url));
  assert.match(pictureOf({ id: 'a', options: { gift: 'nope' } }), /crane/);
});
test('바깥 스크립트는 고정한 카카오 파일 하나만 허락한다', async () => {
  const rule = /script-src ([^;]*);/.exec(await readFile(new URL('../docs/index.html', import.meta.url), 'utf8'))[1]; assert.equal(rule, `'self' ${SDK}`);
});
