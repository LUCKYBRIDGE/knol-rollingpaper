// 계정과 저장은 놀스토리 서버가 맡는다. 이 사이트는 비밀번호도 계정 ID도 보지 않는다.
const STORY = 'https://story.knolquiz.com';
/** 로컬 시험에서만 localStorage 의 rolling-story-origin 으로 다른 서버를 쓴다. */
export function storyOrigin() {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return STORY;
  try {
    const local = localStorage.getItem('rolling-story-origin') ?? '';
    return /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(local) ? local : STORY;
  } catch { return STORY; }
}
let person = '';
export const setPerson = id => { person = id; };
const failure = code => Object.assign(new Error(code), { code });

async function once(path, body) {
  let response, answer;
  try {
    response = await fetch(`${storyOrigin()}/api/v1/rolling${path}`, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(15_000),
      headers: { ...(path === '/session' ? {} : { 'X-Rolling-Person': person }), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    answer = await response.json();
  } catch { throw failure('OFFLINE'); }
  if (answer?.success) return answer.data;
  throw failure(answer?.error?.code ?? 'OFFLINE');
}
/** 한 반이 한꺼번에 누르면 서버가 처리하지 않고 돌려보낼 때가 있다. 그때만 잠깐씩 기다렸다 다시 보낸다. */
export async function call(path, body) {
  for (let tries = 0; ; tries += 1) {
    try { return await once(path, body); } catch (error) {
      if (error.code !== 'SERVER_BUSY' || tries === 4) throw error;
      await new Promise(resolve => setTimeout(resolve, (500 + Math.random() * 1500) * (tries + 1)));
    }
  }
}
