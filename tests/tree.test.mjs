import test from 'node:test';
import assert from 'node:assert/strict';
import { hang, treeTiming } from '../docs/tree.mjs';

test('글 한 장당 장식 하나가 앞쪽 가지에 걸리고 작은 트리에도 장식이 겹치지 않는다', () => {
  for (const count of [0, 1, 2, 3, 4, 7, 12, 30, 100, 300]) {
    const { places } = hang(count, () => .5);
    assert.equal(places.length, count);
    if (!count) continue;
    assert.equal(places[0].kind, 'star');
    for (const [i, item] of places.entries()) {
      assert.ok(item.size > 0 && item.at.z > 0 && item.at.y <= places[0].at.y);
      for (const other of places.slice(0, i)) {
        const spacing = Math.hypot(item.at.x - other.at.x, item.at.y - other.at.y);
        assert.ok(spacing > (item.size + other.size) * .38, count + '장 ' + i);
      }
    }
  }
});

test('마지막 장식이 떨어진 뒤에만 장면을 바꾸고 모든 글을 펼친 상태에서 되감는다', () => {
  for (const count of [1, 2, 7, 30, 100, 300]) {
    const clock = treeTiming(count);
    assert.ok(clock.leave(count - 1) < clock.rise && clock.rise < clock.clear);
    assert.ok(clock.end < 10);
    for (let i = 0; i < count; i++) {
      assert.equal(clock.progress(clock.leave(i), i), 0);
      assert.ok(clock.progress(clock.clear, i) < .44);
      assert.ok(clock.progress(clock.end, i) > 1.12);
      if (i) assert.ok(clock.leave(i) > clock.leave(i - 1));
      for (let k = 1; k <= 100; k++) assert.ok(clock.progress(k / 10, i) > clock.progress((k - 1) / 10, i));
    }
  }
});
