import test from 'node:test';
import assert from 'node:assert/strict';
import { nextLetter, roundOrder, writingRecord, writingRules, teacherWriter } from '../docs/core.mjs';

const roster = Array.from({length:22}, (_,i) => ({id:'s'+(i+1),number:i+1}));
test('22명 모두 다음 번호부터 한 바퀴, 어느 차례에 멈춰도 받는 사람이 겹치지 않는다', () => {
  const rounds = roster.map(self => roundOrder([...roster].reverse(), self));
  for (let k=0;k<21;k++) {
    assert.equal(new Set(rounds.map(row=>row[k].id)).size,22);
    rounds.forEach((row,i)=>assert.equal(row[k].number,(i+k+1)%22+1));
  }
  assert.equal(nextLetter([roster[0]],roster[0]),undefined);
});
test('결번과 이미 쓴 친구는 건너뛰고 돌려받은 글도 다시 쓴다', () => {
  const list = [roster[0],roster[3],roster[5],roster[7]].map(s=>({...s}));
  const self = list[1];
  assert.equal(nextLetter(list,self).number,6);
  list[2].note={status:'returned'};
  list[3].note={status:'approved'};
  assert.equal(nextLetter(list,self).number,1);
  list[0].note={status:'waiting'};
  assert.equal(nextLetter(list,self).number,6);
  list[2].note.status='waiting';
  assert.equal(nextLetter(list,self),undefined);
});
test('계정별 수신 번호는 교사와 비회원 글을 제외하고 간편 명단은 직접 고른 번호로 분리한다',()=>{
  const people=roster.slice(0,4), notes=[
    {from:'s1',to:'s2',status:'waiting'}, {from:null,guest:'1번',to:'s3',status:'approved'},
    {from:null,to:'s3',status:'approved'}, {from:'s1',to:'s4',status:'returned'}];
  assert.deepEqual(writingRecord({},people,people[0],notes),{approved:[],waiting:[people[1]],returned:[people[3]],missing:[people[2]]});
  assert.deepEqual(writingRecord({quickSize:4},people,people[0],notes).approved,[people[2]]);
});

test('기존 활동은 두 방식을 허용하고 교사의 표시 및 수정 권한은 서로 독립적이다', () => {
  assert.deepEqual(writingRules({kind:'each'}),{round:true,free:true,edit:true,erase:true,hints:true,progress:true});
  const options={mode:'round',allowEdit:false,showHints:false,showProgress:false};
  assert.deepEqual(writingRules({kind:'each',options}),{round:true,free:false,edit:false,erase:true,hints:false,progress:false});
  assert.deepEqual(writingRules({kind:'each',options:{mode:'free',allowErase:false}}),{round:false,free:true,edit:true,erase:false,hints:true,progress:true});
  for (const kind of ['class','some']) {
    assert.equal(writingRules({kind,options}).round,false);
    assert.equal(writingRules({kind,options}).free,true);
  }
});

test('교사 검토에서 익명 편지도 계정과 비회원, 선생님을 구분한다', () => {
  const names=new Map([['s4','4번 라온']]);
  assert.equal(teacherWriter({from:'s4'},names),'4번 라온 씀');
  assert.equal(teacherWriter({from:null,guest:'4번'},names),'4번 씀 (비회원 · 직접 입력)');
  assert.equal(teacherWriter({from:null},names),'선생님이 씀');
});

test('기존 익명·확인 대기·돌려보낸 글도 계정 ID로만 작성자를 찾고 링크의 동명 입력은 합치지 않는다', async () => {
  const {accountWriter,asGiven}=await import('../docs/core.mjs');
  const names=new Map([['s4','4번 라온']]);
  const old=['approved','waiting','returned'].map((status,i)=>({id:String(i),from:'s4',status,body:'편지'}));
  const sheet=asGiven(old,{named:false});
  assert.equal(sheet.length,3);
  for(const note of sheet) {
    assert.equal(accountWriter(note,names),'s4');
    assert.equal(note.by,undefined);
  }
  assert.equal(accountWriter({from:null,guest:'4번 라온'},names),null);
  assert.equal(accountWriter({from:'unknown'},names),null);
  assert.equal(accountWriter({from:null},names),null);
});

test('간편 명단의 계정 글과 직접 입력은 같은 번호에서 구별하고 다른 번호에는 섞지 않는다', async () => {
  const {accountWriter,authoredNotes}=await import('../docs/core.mjs');
  const board={quickSize:22},writer={id:'seat:4',number:4};
  const names=new Map([['seat:4','4번']]);
  const signed={from:'seat:4',writerName:'라온',to:'seat:5',status:'waiting'};
  const guest={from:null,guest:'4번',to:'seat:6',status:'approved'};
  const other={from:'seat:14',writerName:'라온',to:'seat:5',status:'waiting'};
  const notes=[signed,guest,other];
  assert.deepEqual(authoredNotes(board,writer,notes),[signed,guest]);
  assert.equal(accountWriter(signed,names),'seat:4');
  assert.equal(accountWriter(guest,names),null);
  assert.deepEqual(writingRecord(board,[{id:'seat:5',number:5}],writer,notes).waiting,[{id:'seat:5',number:5}]);
});
