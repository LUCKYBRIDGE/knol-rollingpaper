import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { splitCards, cardMatrix } from '../docs/reading-cards.mjs';
import { authoredNotes } from '../docs/core.mjs';

test('간편 명단 2~40명은 A4 한 쪽에 24장씩 빠짐없이 인쇄한다', () => {
  for (let size=2;size<=40;size++) {
    const seats = Array.from({length:size},(_,i)=>i+1);
    const pages=splitCards(seats);
    assert.equal(pages.length, Math.ceil(size/24));
    assert.ok(pages.every(group=>group.length<=24));
    assert.deepEqual(pages.flat(),seats);
  }
});

test('공개 도메인 QR에 네 칸 여백과 0.5mm 이상의 모듈을 확보한다', () => {
  const token=randomBytes(20).toString('base64url');
  const {size,path}=cardMatrix('https://rollingpaper.knolquiz.com',token);
  assert.ok(26 / size >= .5);
  const modules=[...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)];
  assert.ok(modules.length>300);
  for (const [,x,y] of modules) assert.ok(+x>=4 && +y>=4 && +x<size-4 && +y<size-4);
});

test('쓴 편지 모음은 수신자, 작성 계정, 직접 입력한 번호를 구별하고 확인 전 글도 포함한다', () => {
  const student={id:'four',number:4};
  const outgoing=['approved','waiting','returned'].map((status,i)=>({from:'four',to:'other'+i,status}));
  const typed={guest:'4번',from:null,to:'seat:5'};
  const notes=[...outgoing,typed,{from:'five',to:'four'},{from:null,to:'four'},{from:null,guest:'14번',to:'seat:4'}];
  assert.deepEqual(authoredNotes({},student,notes),outgoing);
  assert.deepEqual(authoredNotes({quickSize:22},student,notes),[typed]);
});
