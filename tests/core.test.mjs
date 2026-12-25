import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { replacedAt, GIFTS, HANDS, fontOf, handOf, ADVICE, asGiven, dayOf, dayText, lookOf, BLANK, CLASS_PROMPTS, FLAGS, OCCASIONS, PROMPTS, SAMPLE, STICKERS, THEMES, batches, concerns, concernsOf, countsFor, fromLocalInput, label, lengthOf, needCare, phase, pickFriend, pickPrompts, themeOf, toLocalInput } from '../docs/core.mjs';

const people = [1, 2, 3, 4, 5].map(number => ({ id: `p${number}`, number, name: '' }));
test('글자 수는 서버와 같이 글자 단위로 센다', () => { assert.equal(lengthOf('  가🙂 '), 2); });
test('다른 기기에서 로그인해 로그아웃된 때만 이유를 알리고, 닫은 안내는 다시 보이지 않는다', () => {
  const out = { signedIn: false, replacedAt: 5 };
  assert.equal(replacedAt(out), 5); assert.equal(replacedAt(out, 5), 0); assert.equal(replacedAt({ ...out, replacedAt: 6 }, 5), 6);
  for (const session of [{ signedIn: false }, { signedIn: true, replacedAt: 5 }, { signedIn: false, replacedAt: '5' }, null]) assert.equal(replacedAt(session), 0);
});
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
test('종이학은 찢어지거나 겹치지 않은 정사각형 한 장으로 펼쳐진다', async () => {
  const { makeCranes } = await import('../docs/crane.mjs'), { geometry } = makeCranes(1).mesh, sheet = geometry.attributes.sheet.array, fold = geometry.attributes.position.array;
  let area = 0; const at = new Map();
  for (let i = 0; i < sheet.length; i += 6) { const [ax, ay, bx, by, cx, cy] = sheet.slice(i, i + 6), one = ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2; assert.ok(one > 0, '모든 조각이 같은 면을 본다'); area += one; }
  assert.ok(Math.abs(area - 1) < 1e-5);
  for (let i = 0; i < sheet.length / 2; i += 1) { const key = [sheet[i * 2], sheet[i * 2 + 1]].map(v => (v + 0).toFixed(4).replace('-0.0000', '0.0000')).join(), here = [...fold.slice(i * 3, i * 3 + 3)], old = at.get(key) ?? here; at.set(key, old); assert.ok(Math.hypot(...here.map((v, k) => v - old[k])) < 1e-4, `${key} 자리가 이어져 있다`); }
});
test('추천 문장에는 모두 스스로 채울 빈칸이 있고, 방금 본 문장은 다시 나오지 않는다', () => {
  assert.ok([...PROMPTS, ...CLASS_PROMPTS].every(text => text.includes(BLANK)));
  const first = pickPrompts(), next = pickPrompts(first); assert.equal(new Set([...first, ...next]).size, 6); assert.equal(pickPrompts(PROMPTS).length, 0);
});
test('성의 없는 글과 상처 주는 말을 알아채되, 구체적인 글은 그냥 둔다', () => {
  assert.deepEqual(concerns('고마워'), ['short']); assert.deepEqual(concerns('고마워 앞으로도 친하게 지내자'), ['plain']); assert.ok(concerns('너는 바보라서 좋아해 줄 수가 없어').includes('hurt'));
  assert.ok(concerns('줄넘기를 알려 줘서 고마웠어!', ['줄넘기를 알려 줘서  고마웠어']).includes('same')); assert.ok(concerns('체육 시간에 재미있었어ㅋㅋㅋㅋㅋㅋㅋ').includes('repeat'));
  for (const text of ['운동회 때 끝까지 뛰는 모습이 멋있었어.', '네 그림 볼 때마다 기분이 좋아져.', '모르는 문제를 끝까지 설명해 줘서 고마워']) assert.deepEqual(concerns(text), []);
  assert.deepEqual(Object.keys(ADVICE), Object.keys(FLAGS)); assert.equal(STICKERS.length, 16);
});
test('똑같은 글은 같은 사람이 쓴 것끼리만 견준다', () => {
  const [a, b, c] = ['p1', 'p1', 'p2'].map(from => ({ from, body: '줄넘기를 끝까지 알려 줘서 고마웠어' })), all = [a, b, c];
  assert.deepEqual(concernsOf(a, all), ['same']); assert.deepEqual(concernsOf(c, all), []); assert.deepEqual(concernsOf({ from: null, body: '응' }, all), []);
});
test('참고 문구는 상황에 맞게 먼저 나오고, 그대로 옮기면 알아챈다', () => {
  assert.deepEqual(OCCASIONS.map(day => themeOf(day)), ['term', 'term', 'graduate', 'birthday', 'leave', 'join', 'praise', 'class']);
  assert.equal(themeOf({ title: '마음 나누기', guidance: '생일인 친구에게 써요' }), 'birthday'); assert.equal(themeOf({ title: '마음 나누기' }), 'any');
  const told = [SAMPLE, ...Object.values(THEMES).flatMap(theme => theme[2])].filter(text => !text.includes(BLANK)); assert.equal(new Set(told).size, 37);
  for (const text of told) { assert.deepEqual(concerns(text), ['copy']); assert.deepEqual(concerns(`${text} 그날 네가 웃어 줘서 나도 따라 웃었어.`), []); }
});
test('받는 학생에게는 고른 차례와 보이기로 한 날짜만 간다', () => {
  const at = Date.UTC(2026, 11, 24, 15, 30), notes = [{ id: 'b', updatedAt: at + 864e5, showDate: null }, { id: 'a', updatedAt: at + 1728e5, showDate: false }, { id: 'c', updatedAt: at, showDate: true }], see = options => asGiven(notes, { options }).map(note => [note.id, note.date]);
  assert.equal(dayOf(at), '2026-12-25'); assert.equal(dayText('2026-01-05'), '2026년 1월 5일');
  assert.deepEqual(see(undefined), [['a', undefined], ['b', undefined], ['c', '2026-12-25']]);
  assert.deepEqual(see({ order: 'oldest', dates: true }), [['c', '2026-12-25'], ['b', '2026-12-26'], ['a', undefined]]); assert.deepEqual(see({ order: 'newest' }).map(([id]) => id), ['a', 'b', 'c']);
  assert.equal(lookOf({}).gift, 'crane'); assert.deepEqual(Object.keys(GIFTS), ['crane', 'flower', 'star', 'tree']); assert.equal(lookOf({ options: { gift: 'flower' } }).length, 500);
});

test('글씨체는 파일, 라이선스, 화면의 배율이 서로 맞고 모르는 값은 손글씨로 읽는다', async () => {
  const css = await readFile(new URL('../docs/style.css', import.meta.url), 'utf8');
  for (const [key, { size, file }] of Object.entries(HANDS)) {
    assert.match(css, new RegExp(`\\[data-hand=${key}\\]\\{[^}]*--k:${String(size).replace(/^0/, '')}\\}`));
    if (!file) continue;
    assert.ok(css.includes(`url(${file}.woff2)`));
    const license = await readFile(new URL(`../docs/${file}-OFL.txt`, import.meta.url), 'utf8'); assert.match(license, /Copyright/); assert.match(license, /SIL Open Font License, Version 1\.1|SIL Open Font License,\nVersion 1\.1/);
  }
  assert.equal(handOf({}), HANDS.pen); assert.equal(handOf({ options: { hand: 'nope' } }), HANDS.pen); assert.match(fontOf(HANDS.round, 50), /^40px Jua/);
});
