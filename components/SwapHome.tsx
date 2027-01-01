import { factsOf } from '@/lib/cost';
import { josa } from '@/lib/format';
import { getRecent, lastSaved, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import { farBelow, listPrice } from '@/lib/list-price';
import { byModel, picksOf, wasted, weeksText } from '@/lib/picks';
import type { Fact } from './Cost';
import { savedWeek } from './Notice';
import PhoneOptions from './PhoneOptions';
import Swap from './Swap';

const EXAMPLE = 'galaxy-s25';

/** 첫 화면: 지금 폰과 AI가 추천한 폰을 견준다. */
export default async function SwapHome({ mine, iphone }: { mine?: string; iphone: boolean }) {
  // 답이 늦으면 첫 화면을 붙잡지 않고 저장해 둔 주로 보여 준다.
  const ready = await Promise.race([getRecent(), new Promise<null>((done) => setTimeout(done, 1500, null))]);
  const weeks = ready ?? [lastSaved];
  const found = picksOf(weeks);
  const { offers, main, picks } = found;
  const facts: Record<string, Fact> = Object.fromEntries(phones.filter((p) => p.kr || offers.some((o) => o.slug === p.slug)).map((p) => { const { slug, ...f } = factsOf(p); return [slug, f]; }));
  if (!picks.some((p) => main.has(p.slug))) return (
    <section className="wrap title">
      <h1>이번에는 폰 값을 말한<br />AI 답변이 없어요</h1>
      <p>견줄 값이 없어서 내 폰이 언제 끝나는지만 알려 드려요. 새 측정은 매주 나와요.</p>
      <a className="btn" href="/my">내 폰 보기</a>
    </section>
  );
  const answers = weeks.flatMap((w) => w.questions.flatMap((q) => q.answers.map((a) => ({ ...a, week: w.week, slug: q.slug }))));
  const kept = answers.filter((a) => a.stance === 'keep');
  // 새 폰 값을 AI마다 얼마나 다르게 말했는지
  const span = (slug: string) => {
    const all = weeks.flatMap((w) => w.questions.flatMap((q) => (q.prices ?? []).filter((p) => p.phone === slug && !p.used))).sort((a, b) => a.won - b.won);
    return all.length > 1 && all.at(-1)!.won > all[0].won * 1.1 ? [all[0], all.at(-1)!].map((p) => ({ won: p.won, about: p.about })) : undefined;
  };
  const listOf = (o: (typeof picks)[number]) => { const list = listPrice(o.slug); return list && { ...list, far: farBelow(o, list.won) }; };
  return (
    <Swap
      facts={facts} iphone={iphone} mine={mine} example={EXAMPLE}
      late={ready ? undefined : `GenRank.com이 늦게 답하고 있어요. 저장해 둔 ${savedWeek} 답변을 먼저 보여 드려요.`}
      heard={{ models: byModel(weeks), all: answers.length, ask: answers.filter((a) => a.stance === 'ask').length, from: { text: weeksText(weeks), url: links.category }, keep: kept.length, fix: answers.filter((a) => a.fix).length, said: kept.slice(-1).map((a) => ({ line: a.line!, by: `${josa(a.model, '이', '가')} ${Number(a.week.slice(5, 7))}월 ${Number(a.week.slice(8))}일 주에 한 답`, url: links.question(a.slug) }))[0] }}
      wide={wasted(found)}
      next={picks.find((p) => main.has(p.slug))!.slug}
      picks={picks.map((o) => ({
        slug: o.slug, won: o.won, about: o.about, main: main.has(o.slug), span: span(o.slug), list: listOf(o),
        said: `${josa(o.model, '이', '가')} ${Number(o.week.slice(5, 7))}월 ${Number(o.week.slice(8))}일 주`, url: o.entity ? links.entity(o.entity) : links.question(o.question.slug),
      }))}
    >
      <PhoneOptions />
    </Swap>
  );
}
