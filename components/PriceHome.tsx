import { factsOf, offersOf, shelfOf, startOf } from '@/lib/cost';
import { getRecent, lastSaved, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import Cost, { type Fact } from './Cost';
import PhoneOptions from './PhoneOptions';
import { weekLabel } from './WeekFinding';

/** 첫 화면: AI가 말한 폰 값을 한 달 값으로 바꿔 보여 준다. */
export default async function PriceHome({ phone, won }: { phone?: string; won?: number }) {
  // 답이 늦으면 첫 화면을 붙잡지 않고 저장해 둔 주로 보여 준다.
  const weeks = await Promise.race([getRecent(), new Promise<(typeof lastSaved)[]>((done) => setTimeout(done, 1500, [lastSaved]))]);
  const offers = offersOf(weeks);
  const shelf = shelfOf(offers);
  const facts: Record<string, Fact> = Object.fromEntries(phones.filter((p) => p.kr).map((p) => { const { slug, ...f } = factsOf(p); return [slug, f]; }));
  const top = startOf(offers.filter((o) => facts[o.slug]), shelf);
  const start = phone && facts[phone] ? { slug: phone, won: won || (offers.find((o) => o.slug === phone)?.won ?? 0) } : top ?? { slug: 'galaxy-a17', won: 319000 };
  const said = offers.find((o) => o.slug === start.slug);
  return (
    <Cost
      facts={facts}
      start={{ slug: start.slug, won: start.won }}
      said={Object.fromEntries(offers.map((o) => [o.slug, { won: o.won, about: o.about, used: o.used }]))}
      shelf={shelf.map((o) => ({
        slug: o.slug, name: o.name, won: o.won, month: o.month, monthsLeft: o.monthsLeft,
        said: `${o.model}, ${Number(o.week.slice(5, 7))}/${Number(o.week.slice(8))} 주`, url: o.entity ? links.entity(o.entity) : links.question(o.question.slug),
      }))}
      quote={said && <p className="src">{said.model}가 말한 값이에요. 질문: <a href={links.question(said.question.slug)}>{said.question.text}</a>. 출처: GenRank.com, {weekLabel(said.week)}</p>}
    >
      <PhoneOptions />
    </Cost>
  );
}
