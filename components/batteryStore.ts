import type { Level } from '@/lib/battery-fee';

const KEY = 'battery';
const listeners = new Set<() => void>();
/** 폰에게 맡겨 둔 첫 배터리 양. 이 브라우저에만 둔다. */
export const readBattery = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const subscribeBattery = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function writeBattery(l: Level | null) {
  try { if (l) localStorage.setItem(KEY, JSON.stringify(l)); else localStorage.removeItem(KEY); } catch { /* 저장이 막히면 대신 묻는다 */ }
  listeners.forEach((f) => f());
}
export function parseBattery(raw: string): Level | null {
  try { const l = JSON.parse(raw) as Level; return l.level > 0 && l.level <= 1 && l.at > 0 ? l : null; } catch { return null; }
}
type Manager = { level: number; charging: boolean };
/** 지금 배터리 양. 아이폰과 파이어폭스처럼 알려 주지 않는 브라우저에서는 null */
export async function nowBattery(): Promise<(Level & { charging: boolean }) | null> {
  try {
    const m = await (navigator as Navigator & { getBattery?: () => Promise<Manager> }).getBattery?.();
    return m ? { level: m.level, charging: m.charging, at: Date.now() } : null;
  } catch { return null; }
}
export const pct = (l: number) => `${Math.round(l * 100)}%`;
