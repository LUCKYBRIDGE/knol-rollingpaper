// 가족 롤링페이퍼: 링크 하나로 함께 쓰는 종이. 기존 비회원 관리 링크도 만료일까지 지원한다.
//   #/f/<링크>            함께 쓰고 읽는 화면
//   #/m/<id>.<관리 열쇠>   로그인 없이 만든 사람의 관리 화면. 열쇠는 주소의 # 뒤에만 있어 서버 기록에 남지 않는다.
//   #/p/<id>             계정에 둔 종이의 관리 화면
import { call, setPerson, storyOrigin } from './api.mjs';
import { art, artOf, ribbonOf } from './art.mjs';
import { dayOf, dayText, lookOf, when } from './core.mjs';
import { button, gift, h, letters, paper, playing, show, signed, taleOf } from './scene.mjs';

const DAYS = 100;
/** 128비트. 서버와 같은 글자를 쓴다. */
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** 이 브라우저에만 두는 것: 내가 쓴 글의 열쇠, 만든 종이의 관리 열쇠, 적은 이름. 저장을 막은 브라우저에서는 이번에만 기억한다. */
const kept = {};
const read = (name, empty) => { try { return JSON.parse(localStorage.getItem(name)) ?? kept[name] ?? empty; } catch { return kept[name] ?? empty; } };
const keep = (name, value) => { kept[name] = value; try { localStorage.setItem(name, JSON.stringify(value)); } catch { /* 이번에만 기억한다. */ } };
const mine = () => read('rolling-mine', {}), made = () => read('rolling-made', []).filter(one => one.expiresAt > Date.now());
const own = (id, value) => { const all = mine(); if (value) all[id] = value; else delete all[id]; keep('rolling-mine', Object.fromEntries(Object.entries(all).slice(-300))); };
const forget = id => keep('rolling-made', made().filter(one => one.id !== id));
const recall = one => keep('rolling-made', [one, ...made().filter(other => other.id !== one.id)].slice(0, 50));
const addressOf = hash => `${location.origin}${location.pathname}${hash}`;

export function ending({ expiresAt }) {
  if (expiresAt == null) return '삭제 예정일을 확인할 수 없어요.';
  const days = Math.ceil((expiresAt - Date.now()) / 86400000);
  const time = new Date(expiresAt).toLocaleTimeString('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' });
  return (days <= 7 ? (days <= 1 ? '하루 이내 만료 · ' : days + '일 남음 · ') : '') + dayText(dayOf(expiresAt)) + ' ' + time + ' (한국 시간)에 자동 삭제돼요.';
}
export function place() {
  const at = /^#\/(?:f\/([A-Za-z0-9_-]{22})|m\/([a-f0-9-]{36})\.([A-Za-z0-9_-]{22})|p\/([a-f0-9-]{36}))$/.exec(location.hash);
  return at && (at[1] ? { kind: 'family', token: at[1] } : at[2] ? { kind: 'manage', id: at[2], key: at[3] } : { kind: 'own', id: at[4] });
}

/** kit 은 app.mjs 의 부품이다: 알림, 대화상자, 설정 창, 글쓰기 창, 로그인 창. */
export function makeFamily(kit) {
  const { act, ask, dialog, say, save } = kit;
  const seen = token => { try { return sessionStorage.getItem(`opened-family-${token}`) === '1'; } catch { return false; } };
  const remember = token => { try { sessionStorage.setItem(`opened-family-${token}`, '1'); } catch { /* 저장을 막은 브라우저에서는 매번 연출로 연다. */ } };

  // ── 나누기 ─────────────────────────────
  const copy = async (box, text) => { try { await navigator.clipboard.writeText(box.value); say(text); } catch { box.select(); say('링크를 골라 두었어요. 복사해 주세요.'); } };
  const linkBox = (hash, name) => h('input', { readOnly: true, value: addressOf(hash), 'aria-label': name, onfocus: event => event.target.select() });
  /** 공유 창 하나에서 링크(기본), HTML, 영상, 이미지를 고른다. */
  const share = (board, token, notes) => save({ board: { ...board, id: token }, received: notes ?? [], link: addressOf(`#/f/${token}`), early: Boolean(board.hidden) });

  // ── 함께 쓰는 화면 ─────────────────────────────
  async function visit(token) {
    const fresh = kit.turn();
    try { const data = await call(`/family/${token}`); if (fresh()) page(token, data); } catch (error) { if (fresh()) kit.broken(error, open); }
  }
  function page(token, data, unroll = false) {
    const board = { ...data.paper, id: token, open: !data.paper.hidden }, { count, most } = data, notes = data.notes, style = lookOf(board), tale = taleOf(board), keys = mine();
    kit.shown({ family: true, token, stickers: true, board, students: [] }); kit.account(false);
    const scene = again => gift({ id: token, board, title: board.title, received: notes, exit: null, seen: () => remember(token), after: open => page(token, data, open) }, again);
    // 깜짝 편지는 열리는 날부터 연출로 시작한다. 함께 보며 쓰는 종이는 바로 펼쳐 두고, 보고 싶을 때 연출을 본다.
    if (notes?.length && board.opensAt !== null && !seen(token)) return scene();
    const write = (note = null) => kit.write(null, { id: 'family', slot: note ? { id: note.id, key: keys[note.id].key } : { id: crypto.randomUUID(), key: newKey() } }, note && { ...note, by: note.by }, false);
    const change = note => keys[note.id]?.key && !board.locked && button('내 글 고치기', () => write(note), 'edit');
    const hidden = board.hidden ? Object.entries(keys).filter(([, one]) => one.for === token && one.body).map(([id, one]) => ({ id, ...one })) : [];
    const here = made().find(one => one.link === token);
    show(h('div', { className: 'head with-pic' }, h('div', {}, h('span', { className: 'badge' }, board.locked ? '쓰기 멈춤' : board.hidden ? `깜짝 편지 · ${when(board.opensAt)}에 열려요` : '함께 쓰는 중'), h('h1', {}, board.title), board.guidance && h('p', { className: 'guide' }, board.guidance),
      h('p', { className: 'small' }, `${ending(board)} 링크를 아는 사람은 누구나 ${board.hidden ? '쓸 수 있고, 열린 뒤에는 모두 읽을' : '읽고 쓸'} 수 있어요.`)), artOf(style.gift, count ? 'sealed' : 'open', ribbonOf(token), 'jarpic')),
    h('div', { className: 'actions together' }, !board.locked && count < most && button('글 쓰기', () => write(), 'primary big'), button('카톡으로 공유하기', () => share(board, token, notes), 'big'),
      notes?.length > 0 && button(seen(token) ? tale.again : '연출로 보기', () => { remember(token); scene(true); }), act('새로 고침', () => visit(token), 'plain'), here && h('a', { className: 'btn', href: `#/m/${here.id}.${here.key}` }, '관리하기')),
    count >= most && h('p', { className: 'tip' }, `글 ${most}개가 모두 찼어요.`),
    board.hidden ? h('section', { className: 'blank' }, h('h2', {}, count ? `글 ${count}개가 모였어요` : '첫 글을 남겨 주세요'), h('p', {}, `${when(board.opensAt)}까지는 가족에게 보이지 않아요(만든 사람만 관리 화면에서 볼 수 있어요). 그날 이 링크로 들어오면 ${tale.wait.replace('공개되는 날 ', '')}`))
      : notes.length ? letters('', notes, unroll, board, change) : h('section', { className: 'blank' }, art('empty'), h('h2', {}, '첫 글을 남겨 주세요'), h('p', {}, '쓴 글은 이 링크로 들어온 모두가 바로 볼 수 있어요.')),
    hidden.length > 0 && h('section', {}, h('h2', {}, '이 기기에서 내가 쓴 글'), h('div', { className: 'notes mine' }, hidden.map(note => paper(note, signed(note), change(note))))));
  }
  /** 글쓰기 창이 저장하거나 지울 때 부른다. 열쇠를 먼저 적어 두어 답을 받지 못해도 내 글을 고칠 수 있다. */
  async function change(token, slot, action, body) {
    if (action === '/erase') { const data = await call(`/family/${token}/erase`, slot); own(slot.id, null); if (place()?.token === token) page(token, data); return data; }
    const note = { name: body.name, body: body.body, color: body.color, stickers: body.stickers ?? [] }, before = mine()[slot.id];
    own(slot.id, { ...before, key: slot.key, for: token });
    const data = await call(`/family/${token}/note`, { ...slot, ...note });
    own(slot.id, { key: slot.key, for: token, by: note.name, body: note.body.trim(), color: note.color, stickers: note.stickers }); keep('rolling-name', note.name);
    if (place()?.token === token) { kit.turn(); page(token, data); }
    return data;
  }

  // ── 만들기 ─────────────────────────────
  const policyFor = data => data.limit === 30 ? '학급 활동과 개인 작품을 합해 30개까지 만들 수 있어요. 학년도가 끝난 뒤 4월 1일에 서버에서 자동 삭제돼요.' : '일반 계정은 2개까지 보관해요. 새 작품은 만든 시점부터, 기존 작품은 새 보관 기준이 적용된 시점부터 14일 뒤에 자동 삭제돼요.';
  function create(data, draft = null) {
    kit.settings(null, { name: '새 개인 롤링페이퍼', policy: policyFor(data), draft, async save(id, input) {
      await call('/papers', { id, ...input });
      location.hash = '#/p/' + id;
      return '만들었어요. 함께 쓸 사람에게 링크를 보내 주세요.';
    } });
  }

  // ── 관리 ─────────────────────────────
  async function manage(at) {
    const fresh = kit.turn();
    try { const data = await call(`/papers/${at.id}/view`, at.key ? { manage: at.key } : {}); if (fresh()) desk(at, data); }
    catch (error) { if (error.code === 'BOARD_NOT_FOUND' && at.key) forget(at.id); if (fresh()) kit.broken(error, open); }
  }
  function desk(at, data) {
    const { paper: one, notes, most } = data, board = { ...one, open: !one.hidden }, send = async (action, body = {}) => { const next = await call(`/papers/${at.id}/${action}`, { ...(at.key ? { manage: at.key } : {}), ...body }); if (place()?.id === at.id && next.paper) { kit.turn(); desk(at, next); } return next; };
    kit.shown({ manage: true, stickers: true, board, students: [], notes }); if (at.key) { kit.account(false); recall({ id: at.id, key: at.key, link: one.link, title: one.title, expiresAt: one.expiresAt, gift: lookOf(one).gift }); }
    const family = linkBox(`#/f/${one.link}`, '가족 링크'), secret = at.key && linkBox(`#/m/${at.id}.${at.key}`, '관리 링크');
    show(h('a', { className: 'back', href: '#/' }, at.key ? '← 처음으로' : '← 목록'),
      h('div', { className: 'head' }, h('div', {}, h('span', { className: 'badges' }, h('span', { className: 'badge kind' }, one.owned ? '내 계정에 보관 중' : `${DAYS}일 롤링페이퍼`), h('span', { className: 'badge' }, one.locked ? '쓰기 멈춤' : one.hidden ? `깜짝 편지 · ${when(one.opensAt)}에 열려요` : '함께 쓰는 중')), h('h1', {}, one.title), one.guidance && h('p', { className: 'guide' }, one.guidance)),
        h('div', { className: 'actions' }, h('a', { className: 'btn', href: `#/f/${one.link}` }, '참여 화면 보기'), button('설정', () => kit.settings(board, { name: '롤링페이퍼 설정', async save(_, input) { await send('update', input); return '저장했어요.'; } })),
          act(one.locked ? '쓰기 다시 열기' : '쓰기 멈추기', async () => { await send('lock', { locked: !one.locked }); say(one.locked ? '다시 쓸 수 있어요.' : '이제 읽기만 할 수 있어요.'); }),
          one.hidden && button('지금 열기', () => ask('지금 열까요?', '링크를 아는 모두가 바로 글을 읽을 수 있어요.', '열기', () => send('open'))))),
      one.hidden && one.expiresAt && one.opensAt >= one.expiresAt && h('p', { className: 'tip stop', role: 'alert' }, '깜짝 편지가 열리기 전에 삭제돼요. 설정에서 공개 시간을 삭제 예정일보다 앞당겨 주세요.'),
      h('section', { className: 'panel' }, h('h2', {}, '함께 쓸 사람에게 보낼 링크'), h('p', { className: 'small' }, '받은 사람은 로그인 없이 이 주소를 열어 모인 글을 보고 바로 이어 써요. 링크를 아는 사람은 누구나 들어올 수 있으니 함께 쓸 사람에게만 보내 주세요.'), h('div', { className: 'share' }, family, button('복사', () => copy(family, '가족 링크를 복사했어요.'))), h('div', { className: 'actions start' }, button('카톡으로 공유하기', () => share(board, one.link, notes), 'primary'),
        button('롤링페이퍼 파일 저장', () => kit.archive.download(board, [{ who: '', notes }]))), h('p', { className: 'small' }, '파일을 열면 지금까지 모인 글을 읽고 이어 쓸 수 있어요. 깜짝 편지도 바로 보이니 개인 기기에 보관해 주세요.')),
      h('div', { className: 'two' },
        at.key && h('section', { className: 'panel warn' }, h('h2', {}, '나만 볼 관리 링크'), h('p', { className: 'small' }, '이 화면으로 다시 들어오는 열쇠예요. 잃어버리면 되찾을 수 없으니 나에게 보내 두세요. 가족에게는 보내지 마세요.'), h('div', { className: 'share' }, secret, button('복사', () => copy(secret, '관리 링크를 복사했어요. 나만 보는 곳에 붙여 넣어 두세요.')))),
        at.key ? h('section', { className: 'panel' }, h('h2', {}, ending(one)), h('p', { className: 'small' }, '놀퀴즈 아이디가 있으면 글과 가족 링크를 그대로 둔 채 내 계정에 보관할 수 있어요. 일반 계정은 2개까지 보관할 수 있고, 옮긴 시점부터 14일 뒤에 삭제돼요. 원래 기한보다 빨리 지워질 수 있어요. 선생님은 학급 활동과 합해 30개까지예요.'), h('div', { className: 'actions start' }, act('내 계정에 보관하기', () => claim(at))))
          : keepPanel(one, keepIt => send('keep', { keep: keepIt }))),
      h('div', { className: 'bar' }, h('h2', {}, `모인 글 ${notes.length} / ${most}`), h('div', { className: 'actions' }, act('새로 고침', () => manage(at), 'plain'))),
      one.hidden && notes.length > 0 && h('p', { className: 'tip' }, '아직 가족에게는 보이지 않는 글이에요. 이 화면에서만 미리 볼 수 있어요.'),
      notes.length ? h('div', { className: 'notes' }, notes.map(note => h('article', { className: 'review' }, paper(note), h('footer', {}, h('p', { className: 'meta' }, `${note.by} 씀`), button('글 지우기', () => ask('이 글을 지울까요?', `${note.by} 님이 쓴 글이에요. 되돌릴 수 없어요.`, '지우기', async () => { await send('remove', { note: note.id }); say('지웠어요.'); }), 'quiet'))))) : h('div', { className: 'blank' }, art('empty'), h('p', {}, '아직 글이 없어요. 함께 쓸 사람에게 링크를 보내 주세요.')),
      h('p', { className: 'end' }, button('가족 링크 바꾸기', () => ask('가족 링크를 바꿀까요?', '지금 링크는 바로 닫혀요. 모인 글은 그대로 남고, 새 링크를 다시 보내야 해요.', '바꾸기', async () => { await send('relink'); say('새 링크로 바꿨어요. 가족에게 다시 보내 주세요.'); })), ' ',
        button('롤링페이퍼 지우기', () => ask('이 롤링페이퍼를 지울까요?', `글 ${notes.length}개가 함께 지워지고 되돌릴 수 없어요. 간직하려면 먼저 저장해 주세요.`, '지우기', async () => { await send('delete'); forget(at.id); location.hash = '#/'; say('지웠어요.'); }), 'quiet')));
  }
  async function claim(at) {
    const session = await call('/session');
    if (!session.personId) return kit.login(() => { void claim(at).catch(error => say(kit.message(error))); });
    setPerson(session.personId); await call(`/papers/${at.id}/claim`, { manage: at.key });
    forget(at.id); location.hash = `#/p/${at.id}`; say('내 계정에 보관했어요. 가족 링크는 그대로예요.');
  }
  /** 지워지는 날과 1년 더 보관. 우리 반 롤링페이퍼도 같은 칸을 쓴다. */
  function keepPanel(one, send) {
    if (one.expiresAt && !one.keep) return h('section', { className: 'panel' }, h('h2', {}, ending(one)), h('p', { className: 'small' }, '기한이 지나면 링크가 닫히고 서버에서 지워져요. 간직하려면 미리 파일을 저장해 주세요.'));
    if (!one.keep) return h('p', { className: 'tip' }, ending(one));
    return h('section', { className: 'panel' }, h('h2', {}, ending(one)), h('p', { className: 'small' }, one.keep.can ? '더 두려면 1년 더 보관을 신청해 주세요. 이 계정에 다음 해 4월 1일까지 남아요. 저장해 두면 더 안전해요.' : one.keep.undo ? '1년 더 보관을 신청했어요. 다음 해 3월에 다시 신청할 수 있어요.' : '지워지는 해 3월부터 1년 더 보관을 신청할 수 있어요.'),
      (one.keep.can || one.keep.undo) && h('div', { className: 'actions start' }, one.keep.can && act('1년 더 보관하기', async () => { await send(true); say('1년 더 보관할게요.'); }, 'soft'), one.keep.undo && act('보관 신청 취소', async () => { await send(false); say('신청을 취소했어요.'); })));
  }

  // ── 목록 ─────────────────────────────
  const card = (one, href, detail) => h('li', {}, h('a', { href }, artOf(lookOf(one).gift, 'sealed', ribbonOf(one.id)), h('span', { className: 'info' }, one.hidden && h('span', { className: 'badge' }, '깜짝 편지'), h('strong', {}, one.title), h('span', { className: 'small' }, detail))));
  /** 로그인 없이 이 기기에서 만든 종이. */
  const local = () => { const list = made(); return list.length > 0 && h('section', { className: 'shelf' }, h('h2', {}, '이 기기에서 만든 롤링페이퍼'), h('ul', { className: 'boards' }, list.map(one => card({ ...one, options: { gift: one.gift } }, `#/m/${one.id}.${one.key}`, ending(one))))); };
  function teacherGuide() {
    return h('details', { className: 'how' }, h('summary', {}, '교사 계정 업그레이드 방법'),
      h('p', {}, '학급용 만들기 또는 선생님 등록하기를 눌러 평소 쓰는 계정으로 로그인하세요.'),
      h('ol', {}, h('li', {}, h('b', {}, '카카오 연결'), ' — 같은 계정에 본인의 카카오를 연결하세요. 카카오로 가입했다면 이미 연결되어 있어요.'),
        h('li', {}, h('b', {}, '교사 가입 코드 입력'), ' — 운영자에게 받은 교사 가입 코드를 교사 등록 창에 입력하고 등록하기를 누르세요. 학생용 학급 코드와 달라요.')),
      h('p', {}, '등록 후 교사 페이지에서 학급을 만들고 학생을 등록하세요. 가족·친구용은 교사 등록 없이 만들 수 있어요.'));
  }
  function shelf(data, teaches) {
    const full = data.held >= data.limit;
    const policy = policyFor(data);
    const soon = data.papers.filter(p => p.expiresAt && p.expiresAt - (data.now ?? Date.now()) <= 3 * 86400000);
    return h('section', { className: 'shelf' }, h('div', { className: 'head' }, h('div', {}, h(teaches ? 'h2' : 'h1', {}, (teaches ? '개인' : '내') + ' 롤링페이퍼 · ' + data.held + ' / ' + data.limit), h('p', { className: 'small' }, policy)),
      h('div', { className: 'actions' }, !full && button('개인 롤링페이퍼 만들기', () => create(data), teaches ? '' : 'primary'), kit.archive.picker())),
      data.papers.some(p => p.hidden && p.expiresAt && p.opensAt >= p.expiresAt) && h('p', { className: 'tip stop' }, '열리기 전에 삭제될 깜짝 편지가 있어요. 해당 작품의 공개 시간을 확인해 주세요.'),
      !teaches && soon.length > 0 && h('p', { className: 'tip stop' }, '3일 안에 지워지는 작품이 ' + soon.length + '개 있어요. 관리 화면에서 파일을 저장해 주세요.'),
      full && h('p', { className: 'tip' }, '보관함이 가득 찼어요. 새로 만들거나 이어 쓰려면 먼저 파일로 저장하고 기존 작품을 지워 주세요. 파일 감상은 언제든 가능해요.'),
      data.papers.length > 0 ? h('ul', { className: 'boards' }, data.papers.map(one => card(one, `#/p/${one.id}`, `모인 글 ${one.notes}개${one.expiresAt === null ? '' : ` · ${ending(one)}`}`))) : !teaches && h('div', { className: 'blank' }, art('empty'), h('p', {}, '생신, 어버이날, 결혼 축하처럼 가족이 함께 쓸 종이를 만들어 보세요.')));
  }
  async function home(name) {
    const fresh = kit.turn();
    try {
      const data = await call('/papers'); if (!fresh()) return;
      kit.shown(null); show(shelf(data, false), local(),
        data.limit === 30 && h('div', { className: 'actions' }, h('a', { href: storyOrigin() + '/class-desk?from=rolling', target: '_blank', rel: 'noopener noreferrer' }, '교사 페이지 · 학급 만들기 · 학생 관리')),
        data.limit === 2 && h('section', { className: 'panel' }, h('h2', {}, '우리 반 롤링페이퍼를 만들고 싶다면'), h('p', { className: 'small' }, '교사 등록에는 카카오 연결과 교사 가입 코드가 모두 필요해요.'), teacherGuide(), h('div', { className: 'actions start' }, button('선생님 등록하기', () => kit.login(kit.start)))));
      kit.continuePreview(data);
    } catch (error) { if (fresh()) kit.broken(error, () => home(name)); }
  }
  /** 3월에 선생님에게 알린다. 곧 지워지는 것이 없으면 아무것도 그리지 않는다. */
  function leaving(boards, papers) {
    const soon = [...boards.filter(one => one.keep?.can || (one.expiresAt && one.expiresAt - Date.now() <= 31 * 86400000)).map(one => [one, `#/b/${one.id}`, `/boards/${one.id}/keep`]), ...papers.filter(one => one.keep?.can || (one.expiresAt && one.expiresAt - Date.now() <= 31 * 86400000)).map(one => [one, `#/p/${one.id}`, `/papers/${one.id}/keep`])];
    if (!soon.length) return null;
    return h('section', { className: 'care' }, h('h2', {}, `곧 지워지는 롤링페이퍼 ${soon.length}개`), h('p', { className: 'small' }, '간직하려면 미리 파일로 저장해 주세요. 지워진 뒤에는 되돌릴 수 없어요.'),
      h('ul', { className: 'leaving' }, soon.map(([one, href, path]) => h('li', {}, h('strong', {}, one.title), h('span', { className: 'small' }, ending(one)), h('div', { className: 'actions' }, h('a', { className: 'btn', href }, '열어서 저장'), one.keep?.can && act('1년 더 보관', async () => { await call(path, { keep: true }); say('1년 더 보관할게요.'); await kit.start(); }, 'soft'))))));
  }
  const open = () => { const at = place(); if (!at) return kit.start(); return at.kind === 'family' ? visit(at.token) : manage(at); };
  return { teacherGuide, create, change, ending, home, keepPanel, leaving, local, open, shelf, name: () => read('rolling-name', ''), refresh: () => { if (!playing()) void open(); } };
}
