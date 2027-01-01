import { judge } from './cost-rules.ts';
import { perMonth } from './format.ts';
import { findPhone, type Phone } from './phones.ts';
import type { Price } from './price.ts';
import type { Week } from './shape.ts';
import { untilOf } from './until.ts';

/** 화면이 셈에 쓰는 폰. month는 값을 남은 달로 나눈 한 달 값 */
export type Facts = { slug: string; name: string; end: string | null; monthsLeft: number; ended: boolean; estimated: boolean };
export type Offer = Facts & Omit<Price, 'phone'> & { month: number; week: string; question: { slug: string; text: string }; entity?: string };

export const factsOf = (p: Phone): Facts => {
  const u = untilOf(p);
  return { slug: p.slug, name: p.name, end: u.end, monthsLeft: u.monthsLeft, ended: u.status === 'ended', estimated: u.estimated };
};

/** AI가 최근 답변에서 말한 폰 값. 폰마다 하나씩, 정확히 말한 값 중 가장 최근 주의 높은 값을 쓴다. */
export function offersOf(weeks: Week[]): Offer[] {
  const best = new Map<string, Offer>();
  for (const { week, questions } of weeks) for (const q of questions) for (const { phone: slug, ...price } of q.prices ?? []) {
    const phone = findPhone(slug);
    if (!phone) continue;
    const f = factsOf(phone);
    if (!f.monthsLeft) continue;
    const o: Offer = { ...f, ...price, month: perMonth(price.won, f.monthsLeft), week, question: { slug: q.slug, text: q.text }, entity: q.picks.find((p) => p.phone === slug)?.entity };
    const had = best.get(slug);
    if (!had || rank(o, had) > 0) best.set(slug, o);
  }
  return [...best.values()].sort((a, b) => a.won - b.won);
}
const rank = (a: Offer, b: Offer) => Number(b.about) - Number(a.about) || a.week.localeCompare(b.week) || a.won - b.won;

/** 견줄 폰: 새 폰이고, 끝나는 때를 어림하지 않은 막대형 갤럭시 */
export const shelfOf = (offers: Offer[]) => offers.filter((o) => !o.used && !o.estimated && !/Z (?:폴드|플립|트라이)/.test(o.name));

/** 처음 보여 줄 폰: 살 때 값의 차이가 가장 큰데 한 달 값은 비슷한 경우 */
export function startOf(offers: Offer[], shelf = shelfOf(offers)): Offer | undefined {
  const gap = (o: Offer) => { const v = judge(o.won, o.monthsLeft, o.slug, shelf); return v.kind === 'same' || v.kind === 'over' ? v.other!.won / o.won : 0; };
  return offers.filter((o) => !o.estimated).toSorted((a, b) => gap(b) - gap(a))[0];
}
