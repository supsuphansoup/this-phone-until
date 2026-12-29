import { findPhone, type Phone } from './phones.ts';
import type { Say, Week } from './shape.ts';
import { untilOf } from './until.ts';

/** 그 주와 앞선 주까지 네 주의 시작일, 오래된 주부터 */
export const recentWeeks = (latest: string, n = 4) =>
  Array.from({ length: n }, (_, i) => new Date(Date.parse(latest) - (n - 1 - i) * 7 * 86_400_000).toISOString().slice(0, 10));

export type Seen = { week: string; question: { slug: string; text: string }; models: string[]; says: Say[] };
export type EndedPhone = { phone: Phone; count: number; seen: Seen[] };
export type Asked = { slug: string; text: string; answers: number; hit: number };

/** 답변을 받은 그때 이미 지원이 끝나 있던 폰을 모은다. 추천인지 언급인지는 가리지 않는다. */
export function endedIn(weeks: Week[]) {
  const phones = new Map<string, EndedPhone>();
  const hit = new Set<string>();
  const asked = new Map<string, Asked>();
  let answers = 0;
  let told = 0;
  for (const { week, questions } of weeks) for (const q of questions) {
    answers += q.answers.length;
    told += q.answers.filter((a) => a.talk === 'end').length;
    const a = asked.get(q.slug) ?? { slug: q.slug, text: q.text, answers: 0, hit: 0 };
    a.answers += q.answers.length;
    asked.set(q.slug, a);
    const before = hit.size;
    for (const p of q.picks) {
      const phone = findPhone(p.phone);
      if (!phone || untilOf(phone, week).status !== 'ended') continue;
      const e = phones.get(phone.slug) ?? { phone, count: 0, seen: [] };
      e.count += p.models.length;
      e.seen.push({ week, question: { slug: q.slug, text: q.text }, models: p.models, says: p.says ?? [] });
      phones.set(phone.slug, e);
      for (const m of p.models) hit.add(`${week} ${q.slug} ${m}`);
    }
    a.hit += hit.size - before;
  }
  // 끝난 폰이 가장 자주 나온 질문
  const worst = [...asked.values()].filter((a) => a.hit).sort((a, b) => b.hit / b.answers - a.hit / a.answers)[0];
  return { answers, told, hit: hit.size, worst, phones: [...phones.values()].sort((a, b) => b.count - a.count) };
}

/** 답변 검사를 바로 해 볼 실제 답변: 끝난 폰이 가장 많이 나온 답변, 같으면 최근 답변 */
export function sampleOf(weeks: Week[]) {
  const all = weeks.flatMap(({ week, questions }) => questions.flatMap((q) => (q.sample ? [{ ...q.sample, week, question: { slug: q.slug, text: q.text } }] : [])));
  return all.toReversed().sort((a, b) => b.ended - a.ended)[0];
}
export type Sample = NonNullable<ReturnType<typeof sampleOf>>;
