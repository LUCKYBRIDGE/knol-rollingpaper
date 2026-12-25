import assert from 'node:assert/strict';
import test from 'node:test';
import { batches, countsFor, fromLocalInput, label, lengthOf, needCare, phase, pickFriend, toLocalInput } from '../docs/core.mjs';

const people = [1, 2, 3, 4, 5].map(number => ({ id: `p${number}`, number, name: '' }));
test('글자 수는 서버와 같이 글자 단위로 센다', () => { assert.equal(lengthOf('  가🙂 '), 2); });
test('이름이 없으면 번호만 부른다', () => { assert.equal(label({ number: 3, name: '' }), '3번'); assert.equal(label({ number: 3, name: '하늘' }), '3번 하늘'); });
test('공개 시각은 칸에 넣었다 빼도 같다', () => {
  const at = new Date(2026, 11, 30, 9, 0).getTime();
  assert.equal(toLocalInput(at), '2026-12-30T09:00'); assert.equal(fromLocalInput(toLocalInput(at)), at); assert.equal(fromLocalInput(''), null); assert.equal(toLocalInput(null), '');
});
test('돌려보낸 글은 받은 글로 세지 않고, 적게 받은 학생을 먼저 알린다', () => {
  const notes = [['p1', 'p2'], ['p3', 'p2'], ['p4', 'p2'], [null, 'p1'], ['p2', 'p1', 'returned']].map(([from, to, status = 'waiting']) => ({ from, to, status }));
  const counts = countsFor(people, notes);
  assert.deepEqual(counts.map(s => s.received), [1, 3, 0, 0, 0]); assert.equal(counts[1].written, 1);
  assert.deepEqual(needCare(counts).map(s => s.number), [3, 4, 5, 1]);
  assert.deepEqual(needCare(countsFor(people.slice(0, 1), [])), []);
});
test('아직 쓰지 않은 친구만 골라 준다', () => {
  assert.equal(pickFriend([{ id: 'a', note: {} }, { id: 'b', note: null }], () => 0.99).id, 'b'); assert.equal(pickFriend([{ note: {} }]), null);
});
test('많은 글은 나눠 보내고, 공개 상태를 말로 알린다', () => {
  assert.deepEqual(batches(Array(201).fill(0)).map(b => b.length), [100, 100, 1]);
  assert.equal(phase({ open: true }).text, '공개됨'); assert.equal(phase({ open: false, opensAt: null }).text, '쓰는 중');
});
