import test from 'node:test';
import assert from 'node:assert/strict';
import { rememberPreview, takePreview } from '../docs/preview.mjs';

test('로그인 복귀 시 현재 탭의 제목과 연출만 한 번 복원한다', t => {
  let raw;
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    setItem(_, value) { raw = value; }, getItem() { return raw; }, removeItem() { raw = null; },
  } });
  t.after(() => { delete globalThis.sessionStorage; });
  for (const gift of ['crane', 'flower', 'star', 'tree']) {
    const draft = { title: '생일 축하해!', gift };
    assert.ok(rememberPreview(draft));
    assert.deepEqual(takePreview(), draft);
    assert.equal(takePreview(), null);
  }
  for (const input of [{ gift: 'constructor' }, { title: ' ' }, { title: '가'.repeat(41) }, { expires: 0 }]) {
    raw = JSON.stringify({ title: '제목', gift: 'tree', expires: Date.now() + 30000, ...input });
    assert.equal(takePreview(), null);
    assert.equal(raw, null);
  }
  raw = '{';
  assert.equal(takePreview(), null);
});
