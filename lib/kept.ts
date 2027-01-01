import { perMonth } from './format.ts';

/** 담아 둔 매물. month는 담은 날의 한 달 값 */
export type Kept = { phone: string; won: number; month: number };

/** 저장값이 깨졌거나 모르는 폰이면 버린다. */
export function parseKept(text: string, known: (slug: string) => boolean): Kept[] {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list) ? list.filter((k): k is Kept => !!k && typeof k.phone === 'string' && known(k.phone) && k.won > 0 && k.month >= 0) : [];
  } catch { return []; }
}

/** 같은 폰을 같은 값으로 두 번 담지 않는다. */
export const keep = (list: Kept[], k: Kept) => [...list.filter((o) => o.phone !== k.phone || o.won !== k.won), k];

/** 한 달로 싼 순서. 날이 지나 남은 달이 줄면 rose만큼 오른다. 끝난 폰은 맨 뒤에 둔다. */
export const lineUp = (list: Kept[], monthsLeft: (slug: string) => number) =>
  list.map((k) => {
    const months = monthsLeft(k.phone);
    const now = months > 0 ? perMonth(k.won, months) : Infinity;
    return { ...k, months, now, rose: Number.isFinite(now) ? Math.max(0, now - k.month) : 0 };
  }).sort((a, b) => (a.now === b.now ? 0 : a.now - b.now));
