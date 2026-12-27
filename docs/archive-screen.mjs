import { call, setPerson } from './api.mjs';
import { makeArchive, MAX_FILE, parseArchive, resumeInput } from './archive.mjs';
import { button, gift, h, letters, show } from './scene.mjs';
import { FAMILY_LOOK, GIFTS } from './core.mjs';

export function archiveScreen(kit) {
  const { say, act, login, dialog, start, save, message } = kit;
  function download(board, sheets, kind) {
    try {
      const data = makeArchive(board, sheets, kind);
      const file = new Blob([JSON.stringify(data)], { type: 'application/json' });
      if (file.size > MAX_FILE) return say('파일이 너무 커요. 종이별로 저장해 주세요.');
      const url = URL.createObjectURL(file);
      const link = h('a', { href: url, download: [board.title, sheets.length === 1 && sheets[0].who].filter(Boolean).join('_').replace(/[^\p{L}\p{N} _-]/gu, '_') + '.rollingpaper' });
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      say('내려받은 파일을 확인해 주세요. 파일에는 편지 내용이 들어 있어요.');
    } catch { say('파일을 만들지 못했어요. 원본을 지우지 말고 다시 시도해 주세요.'); }
  }
  let choosing = false;
  function picker() {
    const input = h('input', { type: 'file', accept: '.rollingpaper,application/json', hidden: true, oncancel: () => { choosing = false; }, onchange: async () => {
      choosing = false;
      const file = input.files[0]; input.value = '';
      if (!file) return;
      if (file.size > MAX_FILE) return say('8MB 이하의 놀링페이퍼 파일만 열 수 있어요.');
      const fresh = kit.turn();
      try { const data = parseArchive(JSON.parse(await file.text())); if (fresh()) view(data); }
      catch { if (fresh()) say('읽을 수 없는 파일이에요. 저장한 .rollingpaper 파일을 골라 주세요.'); }
    } });
    return h('div', { className: 'actions' }, input, button('파일 불러오기', () => { choosing = true; input.click(); }));
  }
  function demo() {
    const notes = ['같이 걸어 준 하굣길이 오래 기억날 거야.', '내 발표를 듣고 제일 먼저 박수 쳐 줘서 고마워!', '새로운 도전도 응원할게.'].map((body, i) => ({ body, by: ['하늘', '별', '바다'][i], color: i, stickers: [i] }));
    view(makeArchive({ title: '고마운 친구에게', options: FAMILY_LOOK }, [{ who: '', notes }]), 0, true);
  }
  function view(data, index = 0, example = false, unroll = false) {
    const sheet = data.sheets[index], { notes, who } = sheet;
    const board = { id: crypto.randomUUID(), title: data.title, guidance: data.guidance, options: data.options, open: true };
    kit.shown({ archive: true, board });
    const back = () => button('← 목록으로', () => { if (location.hash === '#/') start(); else location.hash = '#/'; }, 'plain');
    const play = () => gift({ id: board.id, board, title: board.title, who, received: notes, exit: back, after: open => view(data, index, example, open) }, true);
    const choose = data.sheets.length > 1 && h('select', { 'aria-label': '받는 사람', onchange: e => view(data, Number(e.target.value)) },
      data.sheets.map((s, i) => h('option', { value: String(i), selected: i === index }, s.who)));
    show(back(), h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badge' }, example ? '체험용 예시' : '이 기기에서 열었어요'), h('h1', {}, board.title),
      h('p', { className: 'small' }, '글 ' + notes.length + '장 · 계정 보관 개수에 포함되지 않아요.'), board.guidance && h('p', { className: 'guide' }, board.guidance)), choose),
      example && h('div', { className: 'actions' }, Object.entries(GIFTS).map(([key, [name]]) => button(name, () => { data.options.gift = key; view(data, index, true); }, key === board.options.gift ? 'soft' : ''))),
      h('div', { className: 'actions' }, notes.length > 0 && button('연출로 보기', play, 'primary'), notes.length > 0 && button('저장하고 보내기', () => save({ board, received: notes, who })),
        !example && notes.length <= 100 && act('이어서 쓰기', () => resume(data, sheet)), picker()),
      notes.length > 100 && h('p', { className: 'tip' }, '개인 롤링페이퍼에는 글을 100장까지 담을 수 있어 이 종이는 감상만 가능해요.'),
      notes.length > 0 && letters(who, notes, unroll, board));
  }
  async function resume(data, sheet) {
    const current = kit.turn();
    const session = await call('/session');
    if (!current()) return;
    if (!session.personId) return login(() => resume(data, sheet).catch(e => say(message(e))));
    if (session.role === 'student') return say('일반 계정이나 선생님 계정으로 로그인해 주세요.');
    setPerson(session.personId);
    const { held, limit } = await call('/papers');
    if (!current()) return;
    if (held >= limit) return say('보관함이 가득 찼어요. 기존 작품 하나를 지운 후 다시 시도해 주세요.');
    const payload = resumeInput(data, sheet, crypto.randomUUID());
    const error = h('p', { className: 'error', role: 'alert' });
    const box = dialog('새 롤링페이퍼로 이어 쓸까요?',
      h('p', {}, '선택한 종이의 글과 이름이 새 참여 링크에 바로 공개돼요. 예전 링크와 수정 권한은 옮겨지지 않아요.'),
      sheet.notes.length === 100 && h('p', { className: 'tip' }, '이미 100장이라 글을 더 받으려면 새 작품에서 한 장 이상 지워야 해요.'),
      data.kind === 'class' && h('p', { className: 'tip stop' }, '학급 활동이 아닌 개인 롤링페이퍼로 만들어요. 학생 글을 공유할 권한이 있는지 확인해 주세요.'),
      h('p', {}, '보관함 한 자리를 사용해요. ' + (limit === 2 ? '14일 후' : '학년도가 끝난 뒤 4월 1일에') + ' 자동 삭제돼요.'),
      error, h('div', { className: 'actions' }, button('취소', () => box.close()), act('새로 만들기', async () => {
        try {
          const { paper } = await call('/papers', payload);
          box.close(); location.hash = '#/p/' + paper.id;
        } catch (e) { error.textContent = message(e); }
      }, 'primary')));
  }
  return { download, picker, demo, choosing: () => choosing };
}
