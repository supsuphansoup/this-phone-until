import type { Member } from '@/lib/family';

const KEY = 'family';
const listeners = new Set<() => void>();
export const readFamily = () => { try { return localStorage.getItem(KEY) ?? '[]'; } catch { return '[]'; } };
export const subscribeFamily = (f: () => void) => {
  listeners.add(f);
  addEventListener('storage', f);
  return () => { listeners.delete(f); removeEventListener('storage', f); };
};
/** 저장이 막힌 브라우저에서는 false */
export function writeFamily(list: Member[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return false; }
  listeners.forEach((f) => f());
  return true;
}
