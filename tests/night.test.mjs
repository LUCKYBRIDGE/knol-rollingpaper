import test from 'node:test';
import assert from 'node:assert/strict';
import { constellation, linkLight, starTiming } from '../docs/night.mjs';

test('한 글마다 다른 자리에 종이별이 있고 별자리 선 양끝은 실제 편지다', () => {
  for (let count = 0; count <= 300; count++) {
    const { places, links } = constellation(count, () => .5);
    assert.equal(places.length, count);
    assert.equal(links.length, count < 6 ? Math.max(count - 1, 0) : count);
    assert.equal(new Set(links.flat()).size, count < 2 ? 0 : count);
    for (const [a, b] of links) {
      assert.ok(places[a] && places[b] && a !== b);
    }
    places.forEach(({ at, size }, i) => {
      assert.ok(Math.abs(at.x) <= 1.3 && Math.abs(at.y) <= 1.2 && at.z < 0);
      assert.ok(size > 0 && (!i || places[0].size > size));
      for (const other of places.slice(0, i)) {
        assert.ok(at.distanceTo(other.at) > .39 * (size + other.size), count + '장 중 ' + i);
      }
    });
  }
});

test('점선을 따라 빛이 지나가고 떠난 별의 연결만 사라진다', () => {
  assert.ok(linkLight(-.34, 0) > linkLight(-.34, 1));
  assert.ok(linkLight(.06, .9) > linkLight(.06, .1));
  assert.equal(linkLight(.21, .5), 0);
  const clock = starTiming(8), time = clock.leave(0) + .24;
  assert.equal(linkLight(time - clock.leave(0), .5), 0);
  assert.ok(linkLight(time - clock.leave(2), .5) > 0);
});

test('모든 별이 먼저 떠오르고 편지가 놓일 자리에 모인 뒤에야 차례로 열린다', () => {
  for (const count of [1, 2, 8, 12, 30, 100, 300]) {
    const clock = starTiming(count);
    assert.ok(clock.leave(count - 1) < clock.rise && clock.rise < clock.clear);
    assert.ok(clock.end <= 11);
    for (let i = 0; i < count; i++) {
      const progress = time => clock.progress(time, i);
      assert.equal(progress(clock.leave(i)), 0);
      assert.ok(progress(clock.clear + 1.43) < .445);
      assert.ok(progress(clock.end) > 1.12);
      if (i) assert.ok(progress(clock.end) < clock.progress(clock.end, i - 1));
      for (let tick = 1; tick <= 110; tick++) assert.ok(progress(tick / 10) > progress((tick - 1) / 10));
    }
  }
});
