import { factsOf, offersOf, shelfOf } from './cost.ts';
import { farBelow, listPrice } from './list-price.ts';
import { phones } from './phones.ts';
import type { Week } from './shape.ts';

/** AI가 값을 말한 새 폰. 이번 주에 가장 많이 추천된 폰이 앞에 온다. main은 첫 화면에 세우는 폰 */
export function picksOf(weeks: Week[]) {
  const offers = offersOf(weeks).filter((o) => !o.used);
  const main = new Set(shelfOf(offers).map((o) => o.slug));
  const times = new Map<string, number>();
  for (const q of weeks.at(-1)!.questions) for (const p of q.picks) times.set(p.phone, (times.get(p.phone) ?? 0) + p.models.length);
  return { offers, main, picks: offers.toSorted((a, b) => (times.get(b.slug) ?? 0) - (times.get(a.slug) ?? 0)) };
}

/** 답변을 잰 때: '12월 6일~12월 27일 주 측정' */
export function weeksText(weeks: Week[]) {
  const [from, to] = [weeks[0], weeks.at(-1)!].map((w) => `${Number(w.week.slice(5, 7))}월 ${Number(w.week.slice(8))}일`);
  return `${from === to ? '' : `${from}~`}${to} 주 측정`;
}

/** AI가 말한 새 폰 값 가운데 삼성 출고가보다 20% 넘게 싼 값. 출고가를 확인한 폰만 센다. worst는 폰마다 가장 싸게 말한 답, 차이가 큰 폰부터 */
export function cheapSaid(weeks: Week[]) {
  const said = weeks.flatMap((w) => w.questions.flatMap((q) => (q.prices ?? []).filter((p) => !p.used && listPrice(p.phone)).map((p) => ({ ...p, week: w.week, slug: q.slug, list: listPrice(p.phone)! }))));
  const low = said.filter((p) => farBelow(p, p.list.won)).sort((a, b) => a.won / a.list.won - b.won / b.list.won);
  return { all: said.length, low: low.length, worst: low.filter((p, i) => low.findIndex((o) => o.phone === p.phone) === i) };
}

/** AI마다 지금 쓰는 폰을 물은 답(ask)과 그대로 쓰기를 말한 답(keep)의 수. 많이 물은 AI가 앞에 온다. */
export function byModel(weeks: Week[]) {
  const seen = new Map<string, { name: string; all: number; ask: number; keep: number }>();
  for (const w of weeks) for (const q of w.questions) for (const a of q.answers) {
    const m = seen.get(a.model) ?? { name: a.model, all: 0, ask: 0, keep: 0 };
    m.all++;
    if (a.stance) m[a.stance]++;
    seen.set(a.model, m);
  }
  return [...seen.values()].sort((a, b) => b.ask - a.ask || b.keep - a.keep || a.name.localeCompare(b.name));
}

/** 2024년부터 국내에 나온 갤럭시를 AI가 추천한 폰으로 바꿀 때, 업데이트 기간이 늘지 않는 경우의 수. 같은 폰끼리는 빼고 센다. */
export function wasted({ offers, main }: ReturnType<typeof picksOf>) {
  const to = offers.filter((o) => main.has(o.slug));
  const from = phones.filter((p) => p.brand === 'samsung' && p.kr && p.release >= '2024').map(factsOf).filter((f) => f.monthsLeft);
  const ways = from.flatMap((f) => to.filter((t) => t.slug !== f.slug).map((t) => t.monthsLeft - f.monthsLeft));
  return { phones: from.length, all: ways.length, none: ways.filter((g) => g <= 0).length };
}
