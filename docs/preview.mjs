import { GIFTS } from './core.mjs';

// 소셜 로그인은 현재 탭을 떠난다. 이 탭에서만, 한 번만 이어받는다.
const key = 'rolling-preview-v1';
export function rememberPreview(draft) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...draft, expires: Date.now() + 15 * 60_000 }));
    return true;
  } catch { return false; }
}
export function takePreview() {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    const data = JSON.parse(raw);
    if (!data || !Number.isFinite(data.expires) || data.expires <= Date.now()) return null;
    if (typeof data.title !== 'string' || !data.title.trim() || data.title.length > 40 ||
        typeof data.gift !== 'string' || !Object.hasOwn(GIFTS, data.gift)) return null;
    return { title: data.title, gift: data.gift };
  } catch { return null; }
}
