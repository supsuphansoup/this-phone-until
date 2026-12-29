import { findPhone, type Phone } from './phones.ts';
import type { Week } from './shape.ts';
import { untilOf } from './until.ts';

/** 그 주와 앞선 주까지 네 주의 시작일, 오래된 주부터 */
export const recentWeeks = (latest: string, n = 4) =>
  Array.from({ length: n }, (_, i) => new Date(Date.parse(latest) - (n - 1 - i) * 7 * 86_400_000).toISOString().slice(0, 10));

export type Seen = { week: string; question: { slug: string; text: string }; models: string[] };
export type EndedPhone = { phone: Phone; count: number; seen: Seen[] };

/** 답변을 받은 그때 이미 지원이 끝나 있던 폰을 모은다. 추천인지 언급인지는 가리지 않는다. */
export function endedIn(weeks: Week[]) {
  const phones = new Map<string, EndedPhone>();
  const hit = new Set<string>();
  let answers = 0;
  let told = 0;
  for (const { week, questions } of weeks) for (const q of questions) {
    answers += q.answers.length;
    told += q.answers.filter((a) => a.talk === 'end').length;
    for (const p of q.picks) {
      const phone = findPhone(p.phone);
      if (!phone || untilOf(phone, week).status !== 'ended') continue;
      const e = phones.get(phone.slug) ?? { phone, count: 0, seen: [] };
      e.count += p.models.length;
      e.seen.push({ week, question: { slug: q.slug, text: q.text }, models: p.models });
      phones.set(phone.slug, e);
      for (const m of p.models) hit.add(`${week} ${q.slug} ${m}`);
    }
  }
  return { answers, told, hit: hit.size, phones: [...phones.values()].sort((a, b) => b.count - a.count) };
}
