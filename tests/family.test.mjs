import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { FAMILY_LOOK, FAMILY_OCCASIONS, FAMILY_THEMES, GIFTS, familyThemeOf, fileName, pace, wrapWords } from '../docs/core.mjs';
import { toMp4 } from '../docs/mp4.mjs';

test('제목과 안내를 보고 가족 참고 문구를 고른다', () => {
  assert.deepEqual(FAMILY_OCCASIONS.map(familyThemeOf), ['birthday', 'thanks', 'birthday', 'wedding', 'cheer', 'year']);
  assert.equal(familyThemeOf({ title: '우리 집' }), 'any');
  for (const [name, , lines] of Object.values(FAMILY_THEMES)) { assert.ok(name && lines.length >= 6); for (const line of lines) assert.ok(line.length <= 100 && !line.includes('__'), line); }
  for (const { title, guidance } of FAMILY_OCCASIONS) assert.ok(title.length <= 40 && guidance.length <= 200);
  assert.ok(GIFTS[FAMILY_LOOK.gift]);
});
test('그림에 적을 줄은 낱말에서 나누고 긴 낱말만 자른다', () => {
  const wide = text => [...text].length;
  assert.deepEqual(wrapWords('할머니 정말 사랑해요', 7, wide), ['할머니 정말', '사랑해요']);
  assert.deepEqual(wrapWords('가나다라마바사아', 3, wide), ['가나다', '라마바', '사아']);
  assert.deepEqual(wrapWords('하나\n\n둘', 9, wide), ['하나', '', '둘']);
  for (const text of ['ㅋ'.repeat(50), '긴 글을 여러 줄로 나누어도 글자는 하나도 빠지지 않아요', '👨‍👩‍👧 사랑해']) assert.equal(wrapWords(text, 5, wide).join('').replaceAll(' ', ''), text.replaceAll(' ', ''));
});
test('파일 이름에 쓸 수 없는 글자를 뺀다', () => {
  assert.equal(fileName('엄마/아빠: "고마워요?"', '', ' 1', 'png'), '엄마 아빠 고마워요 1.png');
  assert.equal(fileName('졸업', '3번 다온', '', 'html'), '졸업 - 3번 다온.html');
  assert.equal(fileName('...', '', '', 'png'), '롤링페이퍼.png');
});
test('저장하는 HTML 파일에 필요한 모듈이 모두 들어간다', async () => {
  const source = name => readFile(new URL(`../docs/${name}`, import.meta.url), 'utf8');
  const listed = /const MODULES = \[([^\]]+)\]/.exec(await source('keep.mjs'))[1].match(/[\w/]+\.mjs/g);
  for (const name of listed) for (const [, wanted] of (await source(name)).matchAll(/(?:from |import\()'\.\/([\w/]+\.mjs)'/g)) assert.ok(listed.includes(wanted), `${name} → ${wanted}`);
});
test('저장하는 그림의 종이 색은 화면과 같다', async () => {
  const read = name => readFile(new URL(`../docs/${name}`, import.meta.url), 'utf8'), css = await read('style.css'), sheets = /const SHEETS = \[([^\]]+)\]/.exec(await read('scene.mjs'))[1].match(/#\w{6}/g);
  assert.deepEqual(sheets, [0, 1, 2, 3, 4, 5].map(index => new RegExp(`--c${index}:(#\\w{6})`).exec(css)[1]));
});
test('영상은 처음부터 끝까지 내려가고 되돌아가지 않으며, 많아도 4분 안에 끝난다', () => {
  for (const [count, letters] of [[1, 5], [6, 60], [100, 500]]) {
    const notes = Array.from({ length: count }, (_, i) => ({ y: 200 + i * 300, h: 260, letters })), height = 400 + count * 300, film = pace(notes, height, 1280); let last = 0;
    assert.equal(film.at(0), 0); assert.ok(film.seconds > 0 && film.seconds <= 240.01);
    for (let time = 0; time <= film.seconds + 1; time += .1) { const at = film.at(time); assert.ok(at >= last - 1e-6 && at - last < 1280, `${count} ${time}`); last = at; }
    assert.equal(last, Math.max(0, height - 1280));
  }
});
test('MP4 목차가 실제 조각의 자리를 가리킨다', async () => {
  const samples = [{ data: Uint8Array.of(1, 2, 3), key: true }, { data: Uint8Array.of(4, 5), key: false }], all = new Uint8Array(await new Blob(toMp4({ samples, avcc: Uint8Array.of(1, 77, 64, 31), width: 720, height: 1280, fps: 30 })).arrayBuffer()), text = new TextDecoder('latin1').decode(all), view = new DataView(all.buffer);
  const at = text.indexOf('stco'), start = view.getUint32(at + 12); assert.deepEqual([...all.slice(start)], [1, 2, 3, 4, 5]);
  let here = 0; const names = []; while (here < all.length) { names.push(text.slice(here + 4, here + 8)); here += view.getUint32(here); } assert.deepEqual(names, ['ftyp', 'moov', 'mdat']); assert.equal(here, all.length);
});
