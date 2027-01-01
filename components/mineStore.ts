const KEY = 'mine';
const listeners = new Set<() => void>();
/** 지난번에 고른 내 폰 */
export const readMine = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const subscribeMine = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function writeMine(slug: string) {
  try { localStorage.setItem(KEY, slug); } catch { /* 저장이 막혀도 이번 화면에서는 쓸 수 있다 */ }
  listeners.forEach((f) => f());
}
