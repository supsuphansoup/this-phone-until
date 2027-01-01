import type { Marks } from '@/lib/checkup';

const KEY = 'checkup';
const listeners = new Set<() => void>();
export type Kept = { slug?: string; at: string; marks: Marks };
/** 지난번 점검. 이 브라우저에만 둔다. */
export const readKept = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const subscribeKept = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function writeKept(kept: Kept) {
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* 저장이 막혀도 이번 결과는 볼 수 있다 */ }
  listeners.forEach((f) => f());
}
export function parseKept(raw: string): Kept | null {
  try { const k = JSON.parse(raw) as Kept; return k.at && k.marks ? k : null; } catch { return null; }
}
