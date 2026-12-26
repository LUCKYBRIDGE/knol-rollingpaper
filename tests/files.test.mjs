import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { test } from 'node:test';

const docs = new URL('../docs/', import.meta.url), read = name => readFileSync(new URL(name, docs), 'utf8'), modules = readdirSync(docs).filter(name => name.endsWith('.mjs'));
test('브라우저에서만 도는 파일도 문법이 맞다', () => { for (const name of modules) execFileSync(process.execPath, ['--check', new URL(name, docs).pathname]); });
test('화면이 부르는 그림이 모두 있다', () => { for (const [, path] of read('style.css').matchAll(/url\((?!data:)([^)]+)\)/g)) assert.ok(existsSync(new URL(path, docs)), path); });
test('연출이 부르는 모듈은 저장한 파일에도 모두 들어간다', () => {
  const kept = /const MODULES = \[(.*?)\]/s.exec(read('keep.mjs'))[1], seen = new Set(), walk = name => { if (seen.has(name)) return; seen.add(name); for (const [, next] of read(name).matchAll(/(?:from |import\()'\.\/([\w/]+\.mjs)'/g)) walk(next); };
  walk('keepsake.mjs'); for (const name of seen) assert.ok(kept.includes(`'${name}'`), name);
});
test('저장한 파일은 화면이 쓰는 그림을 품는다', () => { const keep = read('keep.mjs'); for (const name of ['wall', 'stickers', 'paper', 'rod', 'knob']) assert.ok(keep.includes(`art/${name}.webp`), name); });
test('부품 문서의 이름과 토큰이 화면에 있다', () => {
  const guide = readFileSync(new URL('../design/parts.md', import.meta.url), 'utf8'), css = read('style.css'), parts = guide.split('## 부품')[1].split('## 지킬 것')[0];
  for (const [, token] of guide.matchAll(/`(--[\w-]+)`/g)) assert.ok(css.includes(`${token}:`), token);
  for (const [, name] of parts.matchAll(/^\| `([\w-]+)`/gm)) assert.match(css, new RegExp(`\\.${name}[^\\w-]`), name);
});
