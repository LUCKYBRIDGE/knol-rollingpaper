import test from 'node:test';
import assert from 'node:assert/strict';
import { ribbonOf } from '../docs/art.mjs';
import { forOfflineView, makeArchive, parseArchive, resumeInput } from '../docs/archive.mjs';
const board = { id: 'private-id', title: '함께', guidance: '고마워', link: 'private-url', options: { hand: 'round', dates: true, internalOption: 'private-option' } };
const letter = { body: '<b>내 글</b>', by: '하늘', date: '2026-12-28', color: 4, stickers: [2, 15], key: 'private-writer', id: 'private-note' };
const data = () => makeArchive(board, [{ who: '', notes: [letter] }]);
test('파일 왕복 시 글과 디자인을 유지하고 관리 정보와 식별값은 제외한다', () => {
  const json = JSON.stringify(data());
  assert.ok(!json.includes('private'));
  const read = parseArchive(JSON.parse(json));
  assert.deepEqual(read, data());
  const restored = resumeInput(read, read.sheets[0], 'new');
  assert.equal(restored.id, 'new'); assert.equal(restored.options.hand, 'round');
  assert.deepEqual(restored.notes, [{ by: '하늘', date: '2026-12-28', color: 4, stickers: [2, 15], body: letter.body }]);
});
test('다른 학생의 글과 익명 작성자 정보를 이어 쓰기에 넣지 않는다', () => {
  const file = makeArchive(board, [{ who: '첫째', notes: [{ ...letter, by: null, from: 'private-author' }] }, { who: '둘째', notes: [letter] }], 'class');
  assert.ok(!JSON.stringify(file).includes('private'));
  const restored = resumeInput(file, file.sheets[0], 'new');
  assert.equal(restored.notes.length, 1); assert.equal(restored.notes[0].by, '익명');
  assert.ok(!JSON.stringify(restored).includes('둘째'));
});
test('버전, 디자인, 날짜, 용량과 필드 형식을 검사한다', () => {
  for (const change of [a => a.version++, a => a.options.gift = '__proto__', a => a.options.length = 900, a => a.sheets = [],
    a => a.sheets[0].notes = Array(101).fill(letter), ...[{ color: -1 }, { by: '' }, { body: 'a'.repeat(501) }, { date: '2026-02-29' }, { stickers: [16] }].map(n => a => Object.assign(a.sheets[0].notes[0], n))]) {
    const file = data(); change(file); assert.throws(() => parseArchive(file));
  }
});

test('오프라인 HTML에는 리본 색과 공개 정보만 남기고 참여 주소와 글 식별값을 빼 둔다', () => {
  for (let i = 0; i < 5; i++) {
    const original = { ...board, id: 'private-link-' + i };
    const saved = forOfflineView(original, [letter]);
    assert.equal(ribbonOf(saved.board.id), ribbonOf(original.id));
    assert.equal(saved.received[0].body, letter.body);
    assert.ok(!JSON.stringify(saved).includes('private'));
  }
});
