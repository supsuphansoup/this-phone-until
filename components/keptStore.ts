import type { Kept } from '@/lib/kept';

const KEY = 'kept';
const listeners = new Set<() => void>();
export const readKept = () => { try { return localStorage.getItem(KEY) ?? '[]'; } catch { return '[]'; } };
export const subscribeKept = (f: () => void) => {
  listeners.add(f);
  addEventListener('storage', f);
  return () => { listeners.delete(f); removeEventListener('storage', f); };
};
/** 저장이 막힌 브라우저에서는 false */
export function writeKept(list: Kept[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return false; }
  listeners.forEach((f) => f());
  return true;
}
