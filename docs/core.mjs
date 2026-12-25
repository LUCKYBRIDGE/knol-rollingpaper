// 화면 없이 확인할 수 있는 규칙 모음 (tests/core.test.mjs).
export const BODY_MAX = 500;
export const COLORS = ['노랑 줄공책', '분홍 하트', '하늘 구름', '연두 잎사귀', '보라 별', '살구 모눈'];
/** 글감 도우미: 구체적인 행동을 떠올리게 하는 첫 문장. */
export const STARTERS = ['고마웠던 일이 있어. ', '네가 잘하는 건 ', '같이 해서 즐거웠던 건 ', '너를 보면서 배운 건 ', '앞으로 같이 하고 싶은 건 '];
export const STATUS = { waiting: '선생님 확인 전', approved: '선생님 확인 완료', returned: '다시 써 주세요' };
/** 이만큼도 받지 못한 학생을 선생님에게 알린다. */
export const FEW = 3;

/** PostgreSQL 과 같이 글자(코드 포인트) 수로 센다. */
export const lengthOf = text => [...text.trim()].length;
export const label = ({ number, name }) => (name ? `${number}번 ${name}` : `${number}번`);

export function when(at) {
  return new Date(at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
}
export function phase(board) {
  if (board.open) return { key: 'open', text: '공개됨' };
  return board.opensAt === null ? { key: 'writing', text: '쓰는 중' } : { key: 'writing', text: `쓰는 중 · ${when(board.opensAt)} 공개` };
}
/** datetime-local 칸의 값과 시각을 이 기기의 시간대로 바꾼다. */
export function toLocalInput(at) {
  if (at === null) return '';
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export function fromLocalInput(value) {
  if (!value) return null;
  const at = new Date(value).getTime();
  return Number.isFinite(at) ? at : null;
}
/** 돌려보낸 글은 아직 받은 글이 아니다. */
export function countsFor(students, notes) {
  const counts = new Map(students.map(student => [student.id, { ...student, received: 0, written: 0 }]));
  for (const note of notes) {
    if (note.status !== 'returned' && counts.has(note.to)) counts.get(note.to).received += 1;
    if (note.from && counts.has(note.from)) counts.get(note.from).written += 1;
  }
  return [...counts.values()];
}
export const needCare = counts => counts.filter(student => student.received < Math.min(FEW, counts.length - 1)).sort((a, b) => a.received - b.received || a.number - b.number);
export function batches(items, size = 100) {
  const parts = [];
  for (let at = 0; at < items.length; at += size) parts.push(items.slice(at, at + size));
  return parts;
}
/** 아직 쓰지 않은 친구 가운데 한 명. */
export function pickFriend(students, random = Math.random) {
  const left = students.filter(student => !student.note);
  return left.length ? left[Math.floor(random() * left.length)] : null;
}
const MESSAGES = {
  OFFLINE: '연결하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.', SERVER_BUSY: '지금 쓰는 사람이 많아요. 잠시 뒤 다시 눌러 주세요.',
  RATE_LIMITED: '너무 빨리 여러 번 눌렀어요. 잠시 뒤 다시 눌러 주세요.', SESSION_REQUIRED: '로그인이 끝났어요. 다시 로그인하면 이어서 할 수 있어요.',
  PERSON_CHANGED: '다른 사람이 로그인했어요. 다시 로그인해 주세요.', BOARD_OPEN: '이미 공개되어 이제 쓰거나 고칠 수 없어요.',
  BOARD_NOT_FOUND: '없어진 롤링페이퍼예요.', STUDENT_NOT_FOUND: '이 친구를 찾지 못했어요. 화면을 새로 고쳐 주세요.',
  TOO_MANY_BOARDS: '롤링페이퍼는 한 반에 30개까지예요. 쓰지 않는 것을 지워 주세요.', NO_CLASSROOM: '놀스토리에서 학급을 먼저 만들어 주세요.',
  ROLLING_OFF: '롤링페이퍼를 준비하고 있어요. 조금 뒤에 다시 와 주세요.',
};
export const messageOf = error => MESSAGES[error?.code] ?? '하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
export const needsLogin = error => error?.code === 'SESSION_REQUIRED' || error?.code === 'PERSON_CHANGED';
