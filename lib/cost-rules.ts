// 한 달 값을 견주는 규칙. 폰 자료 없이 돌아서 브라우저에서도 쓴다.
import { perMonth } from './format.ts';

export type Shelf = { slug: string; name: string; won: number; month: number; monthsLeft: number };
export type Verdict<T> = { kind: 'same' | 'over' | 'low' | 'plain'; month: number; other?: T };

/** 살 때는 더 비싼데 한 달로는 비슷하거나 싼 폰이 있으면 그중 가장 비싼 폰을 세운다. */
export function judge<T extends Shelf>(won: number, monthsLeft: number, slug: string, shelf: T[]): Verdict<T> {
  const month = perMonth(won, monthsLeft);
  const rest = shelf.filter((o) => o.slug !== slug);
  const dearer = rest.filter((o) => o.won >= won * 1.5 && o.month <= month * 1.03).sort((a, b) => b.won - a.won)[0];
  if (dearer) return { kind: dearer.month >= month * 0.9 ? 'same' : 'over', month, other: dearer };
  const lowest = rest.toSorted((a, b) => a.month - b.month)[0];
  return { kind: lowest && month <= lowest.month ? 'low' : 'plain', month, other: lowest };
}

/** 흥정 기준: 한 달 값이 한 단계(4분의 3 이하) 낮은 폰과 같아지는 값, 만 원 단위로 내림 */
export function bargain<T extends Shelf>(month: number, monthsLeft: number, slug: string, shelf: T[]) {
  const next = shelf.filter((o) => o.slug !== slug && o.month <= month * 0.75).sort((a, b) => b.month - a.month)[0];
  const won = next && Math.floor((next.won / next.monthsLeft) * monthsLeft / 10000) * 10000;
  return next && won ? { won, other: next } : null;
}
