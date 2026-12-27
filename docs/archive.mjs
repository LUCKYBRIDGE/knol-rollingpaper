// 파일에는 공개할 수 있는 글과 그림 설정만 담는다. 서버 응답을 그대로 직렬화하지 않는다.
import { ribbonOf } from './art.mjs';
import { GIFTS, HANDS, LENGTHS, LOOKS, ORDERS, lookOf, STICKERS, COLORS, STICKER_MAX } from './core.mjs';

export const MAX_FILE = 8 * 1024 * 1024;
function check(ok) { if (!ok) throw new Error('INVALID_ARCHIVE'); }
function text(value, max, optional = false, lines = false) {
  check(typeof value === 'string' && (optional || value.trim()) && [...value].length <= max);
  check(!/\p{Surrogate}/u.test(value) && !/[\x00-\x09\x0b-\x1f\x7f]/.test(value) && (lines || !value.includes('\n')));
  return value;
}
function choice(list, value) {
  check(typeof value === 'string' && Object.hasOwn(list, value)); return value;
}
function style({ gift, look, hand, order, length, dates, decorate }) {
  check(LENGTHS.includes(length) && typeof dates === 'boolean' && typeof decorate === 'boolean');
  return { gift: choice(GIFTS, gift), look: choice(LOOKS, look), hand: choice(HANDS, hand), order: choice(ORDERS, order), length, dates, decorate };
}
function note({ body, by, color, stickers, date, teacher }) {
  check(Number.isInteger(color) && COLORS[color]);
  check(Array.isArray(stickers) && stickers.length <= STICKER_MAX && stickers.every(i => Number.isInteger(i) && STICKERS[i]));
  if (date !== undefined) check(typeof date === 'string' && /^20\d\d-\d\d-\d\d$/.test(date) && new Date(date).toISOString().slice(0, 10) === date);
  return { body: text(body, 500, false, true), color, stickers, ...(by == null ? {} : { by: text(by, 100) }), ...(teacher === true ? { teacher } : {}), ...(date ? { date } : {}) };
}
export function parseArchive(value) {
  check(value.format === 'knol-rollingpaper' && value.version === 1 && ['personal', 'class'].includes(value.kind));
  const personal = value.kind === 'personal';
  check(Array.isArray(value.sheets) && value.sheets.length > 0 && value.sheets.length <= (personal ? 1 : 200));
  const sheets = value.sheets.map(({ who, notes }) => {
    check(Array.isArray(notes) && notes.length <= (personal ? 100 : 1000));
    const clean = notes.map(note);
    if (personal) for (const n of clean) { text(n.by, 20); check(!n.teacher); }
    return { who: text(who, 100, true), notes: clean };
  });
  return { format: value.format, version: 1, kind: value.kind, title: text(value.title, 40), guidance: text(value.guidance, 200, true, true), options: style(value.options), sheets };
}
export function makeArchive(board, sheets, kind = 'personal') {
  return parseArchive({ format: 'knol-rollingpaper', version: 1, kind, title: board.title, guidance: board.guidance ?? '', options: lookOf(board), sheets });
}
export function resumeInput({ title, guidance, options }, sheet, id) {
  check(sheet.notes.length <= 100);
  const notes = sheet.notes.map(({ body, by, color, stickers, date, teacher }) => ({
    body, by: teacher ? '선생님' : by && [...by].length <= 20 ? by : '익명', color, stickers, ...(date ? { date } : {}),
  }));
  return { id, title, guidance, options, opensAt: null, notes };
}

// 참여 링크가 화면의 id이기도 하다. HTML 연출에는 같은 리본 색을 내는 한 글자만 필요하다.
export function forOfflineView(board, received) {
  const id = String.fromCharCode(65 + ribbonOf(board.id));
  return {
    board: { id, title: board.title, options: style(lookOf(board)) },
    received: received.map(({ body, color, stickers, by, teacher, date }) => ({ body, color, stickers, by, teacher, date })),
  };
}
