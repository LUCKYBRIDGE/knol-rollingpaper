// 선생님이 직접 인쇄 창을 열 때만 불러온다. 카드 원문은 저장소나 외부 QR 서비스로 보내지 않는다.
import qrcode from './vendor/qrcode.mjs';

export const PER_PAGE = 24;
export function splitCards(cards) {
  return Array.from({ length: Math.ceil(cards.length / PER_PAGE) }, (_, i) => cards.slice(i * PER_PAGE, (i + 1) * PER_PAGE));
}
export function cardMatrix(origin, token) {
  const code = qrcode(0, 'M');
  code.addData(origin + '/#/r/' + token, 'Byte');
  code.make();
  const size = code.getModuleCount();
  let path = '';
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (code.isDark(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`;
  }
  return { size: size + 8, path };
}

function symbol(card) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  const { size, path } = cardMatrix(location.origin, card.qr);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', card.seat + '번 개인 열람 QR코드');
  const modules = document.createElementNS(ns, 'path');
  modules.setAttribute('d', path);
  svg.append(modules);
  return svg;
}

export function cardSheet(h, title, cards) {
  return splitCards(cards).map(group => h('div', { className: 'ticket-sheet' }, group.map(card =>
    h('article', { className: 'read-ticket' },
      h('div', { className: 'ticket-title' }, title),
      h('div', { className: 'ticket-mid' }, symbol(card),
        h('div', {}, h('b', {}, card.seat + '번'), h('span', {}, '내 편지'), h('span', {}, '열어 보기'))),
      h('div', { className: 'ticket-pin' }, '열람번호 ', h('strong', {}, card.pin.slice(0, 3) + ' ' + card.pin.slice(3))),
      h('small', {}, '놀링페이퍼 · 나만 보는 카드')))));
}

export function showCards(board, cards, { h, dialog, button, call, messageOf, active }) {
  const preview = h('div', { className: 'ticket-preview' });
  const selection = h('select', { 'aria-label': '인쇄할 학생', onchange: draw },
    h('option', { value: '0' }, '전체 ' + cards.length + '명'),
    cards.map(({ seat }) => h('option', { value: String(seat) }, seat + '번')));
  const error = h('p', { className: 'error', role: 'alert' });
  const renew = button('선택한 학생 재발급', async () => {
    const seat = Number(selection.value);
    if (!seat || !confirm(seat + '번의 기존 QR코드와 열람번호는 더 이상 쓸 수 없어요. 이 학생만 다시 발급할까요?')) return;
    selection.disabled = renew.disabled = print.disabled = true;
    try {
      const result = await call('/boards/' + board.id + '/cards', { replace: seat });
      if (!box.open || !active()) return;
      cards = result.cards;
      draw();
      error.textContent = seat + '번 카드를 새로 발급했어요. 새 카드를 인쇄해 주세요.';
    } catch (problem) { error.textContent = messageOf(problem); }
    finally { selection.disabled = renew.disabled = print.disabled = false; }
  }, 'plain');
  const print = button('전체 인쇄', () => {
    if (!active()) return;
    document.getElementById('print')?.remove();
    const sheet = h('div', { id: 'print', className: 'card-print' }, [...preview.children].map(page => page.cloneNode(true)));
    document.body.append(sheet);
    window.addEventListener('afterprint', () => sheet.remove(), { once: true });
    try { window.print(); } catch { sheet.remove(); error.textContent = '인쇄를 열지 못했어요. 다른 브라우저에서 다시 시도해 주세요.'; }
  }, 'primary');
  function draw() {
    const seat = Number(selection.value);
    const chosen = seat ? cards.filter(c => c.seat === seat) : cards;
    renew.hidden = !seat;
    error.textContent = '';
    print.textContent = seat ? seat + '번 인쇄' : '전체 인쇄 · A4 ' + Math.ceil(chosen.length / PER_PAGE) + '장';
    preview.replaceChildren(...cardSheet(h, board.title, chosen));
  }
  const box = dialog('개인 열람 카드', h('p', { className: 'tip' }, '공개 후 QR을 찍으면 내 편지만 열려요. ',
    board.link ? 'QR을 못 쓰면 공통 참여 링크에서 내 번호와 열람번호를 입력하세요.' : '공통 링크가 꺼져 있어 QR로만 열 수 있어요.'),
    h('p', { className: 'small' }, '학생별로 잘라 나눠 주세요. 이 화면을 교실에 띄우거나 카드 전체를 공유하지 마세요. 다시 인쇄해도 번호는 유지돼요.'),
    h('div', { className: 'actions card-tools' }, selection, renew, button('닫기', () => box.close(), 'plain'), print),
    error, h('details', { className: 'panel' }, h('summary', {}, '카드 미리 보기 · 개인 QR과 열람번호가 표시돼요'), preview));
  box.classList.add('wide', 'ticket-dialog');
  box.addEventListener('close', () => { document.querySelector('#print.card-print')?.remove(); cards = []; preview.replaceChildren(); });
  draw();
}
