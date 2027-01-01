import { factsOf, offersOf, shelfOf } from '@/lib/cost';
import { getRecent, lastSaved, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import type { Fact } from './Cost';
import PhoneOptions from './PhoneOptions';
import Swap from './Swap';

const EXAMPLE = 'galaxy-s25';

/** 첫 화면: 지금 폰과 AI가 추천한 폰을 견준다. */
export default async function SwapHome({ mine, iphone }: { mine?: string; iphone: boolean }) {
  // 답이 늦으면 첫 화면을 붙잡지 않고 저장해 둔 주로 보여 준다.
  const weeks = await Promise.race([getRecent(), new Promise<(typeof lastSaved)[]>((done) => setTimeout(done, 1500, [lastSaved]))]);
  const offers = offersOf(weeks).filter((o) => !o.used);
  const main = new Set(shelfOf(offers).map((o) => o.slug));
  const facts: Record<string, Fact> = Object.fromEntries(phones.filter((p) => p.kr || offers.some((o) => o.slug === p.slug)).map((p) => { const { slug, ...f } = factsOf(p); return [slug, f]; }));
  // 이번 주 답변에서 가장 많이 추천된 폰을 먼저 견준다.
  const times = new Map<string, number>();
  for (const q of weeks.at(-1)!.questions) for (const p of q.picks) times.set(p.phone, (times.get(p.phone) ?? 0) + p.models.length);
  const picks = offers.toSorted((a, b) => (times.get(b.slug) ?? 0) - (times.get(a.slug) ?? 0));
  if (!picks.some((p) => main.has(p.slug))) return null;
  return (
    <Swap
      facts={facts} iphone={iphone} mine={mine} example={EXAMPLE}
      next={picks.find((p) => main.has(p.slug))!.slug}
      picks={picks.map((o) => ({
        slug: o.slug, won: o.won, about: o.about, main: main.has(o.slug),
        said: `${o.model}가 ${Number(o.week.slice(5, 7))}월 ${Number(o.week.slice(8))}일 주`, url: o.entity ? links.entity(o.entity) : links.question(o.question.slug),
      }))}
    >
      <PhoneOptions />
    </Swap>
  );
}
