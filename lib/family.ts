import { left } from './format.ts';

export type FamilyPhone = { slug: string; name: string; end: string | null; ended: boolean; estimated: boolean; monthsLeft: number };
export type Member = { id: string; who: string; phone: string };

/** 저장된 글자를 읽는다. 깨졌거나 모르는 기종은 버린다. */
export function parseFamily(text: string, known: (slug: string) => boolean): Member[] {
  try {
    const list: unknown = JSON.parse(text);
    if (!Array.isArray(list)) return [];
    return list.filter((m): m is Member => typeof m?.id === 'string' && typeof m?.who === 'string' && typeof m?.phone === 'string' && known(m.phone));
  } catch { return []; }
}

// 끝난 폰, 곧 끝날 폰, 오래 남은 폰, 날짜를 모르는 폰 순서
const rank = (p: FamilyPhone) => (p.ended ? -1 : p.end ? p.monthsLeft : Infinity);
export const soonestFirst = <T extends { phone: FamilyPhone }>(list: T[]) =>
  list.toSorted((a, b) => (rank(a.phone) === rank(b.phone) ? 0 : rank(a.phone) - rank(b.phone)));

export const whose = (who: string) => (who === '나' ? '내 폰' : `${who} 폰`);

/** 먼저 챙길 폰을 한 문장으로 */
export function firstToChange(list: { who: string; phone: FamilyPhone }[]): string {
  const ended = list.filter((m) => m.phone.ended);
  if (ended.length > 1) return `${ended.length}대는 이미 끝났어요`;
  const [first] = soonestFirst(list);
  const name = whose(first.who);
  if (first.phone.ended) return `${name}은 이미 끝났어요`;
  if (!first.phone.end) return `${name}은 아직 업데이트를 받고 있어요`;
  if (list.length > 1) return `${name}이 가장 먼저 끝나요`;
  return first.phone.monthsLeft < 1 ? `${name}은 한 달도 안 남았어요` : `${name}은 ${left(first.phone.monthsLeft)} 남았어요`;
}
