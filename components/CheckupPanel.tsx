import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { phoneByCode } from '@/lib/codes';
import { factsOf } from '@/lib/cost';
import { detect, outside } from '@/lib/detect';
import { getSoon, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import { picksOf, weeksText } from '@/lib/picks';
import Checkup from './Checkup';
import { savedWeek } from './Notice';
import PhoneOptions from './PhoneOptions';

const facts = () => Object.fromEntries(phones.filter((p) => p.kr).map((p) => { const { slug, ...f } = factsOf(p); return [slug, f]; }));

/** 1분 점검. 첫 화면에서는 below에 나머지 화면을 받아, 점검하는 동안 접어 둔다. */
export default async function CheckupPanel({ path, below }: { path: string; below?: ReactNode }) {
  const h = await headers();
  const { model, iphone, kakao } = detect(h);
  const { weeks, late } = await getSoon();
  const { main, picks } = picksOf(weeks);
  const answers = weeks.flatMap((w) => w.questions.flatMap((q) => q.answers));
  return <>
    {late && <p className="wrap notice" role="status">GenRank.com이 늦게 답하고 있어요. 저장해 둔 {savedWeek}까지의 답변을 먼저 보여 드려요.</p>}
    <Checkup
      facts={facts()} path={path} below={below}
      mine={phoneByCode(model)?.slug} iphone={iphone} outside={kakao ? outside(h.get('host') ?? '', path) : undefined}
      answers={answers.length} fixed={answers.filter((a) => a.fix).length} asked={answers.filter((a) => a.stance === 'ask').length} power={answers.filter((a) => a.battery).length}
      source={{ text: weeksText(weeks), url: links.category }}
      picks={picks.filter((p) => main.has(p.slug)).slice(0, 2).map((p) => ({ slug: p.slug, name: p.name, price: `${Math.round(p.won / 10000).toLocaleString('ko-KR')}만 원${p.about ? '대' : ''}`, url: p.entity ? links.entity(p.entity) : links.question(p.question.slug) }))}
    >
      <PhoneOptions />
    </Checkup>
  </>;
}
