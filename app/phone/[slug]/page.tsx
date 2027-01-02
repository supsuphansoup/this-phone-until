import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Basis from '@/components/Basis';
import Hero from '@/components/Hero';
import NextStep from '@/components/NextStep';
import Picker from '@/components/Picker';
import { weekLabel } from '@/components/WeekFinding';
import { feeSource, fees, wonText } from '@/lib/battery-fee';
import { getWeek, links } from '@/lib/genrank';
import { findPhone, phones } from '@/lib/phones';
import { span, untilOf, yearMonth } from '@/lib/until';

export const revalidate = 3600;
// GenRank.com이 느려도 끝나는 때는 바로 보이도록 미리 만들어 둔다.
export const generateStaticParams = () => phones.map((p) => ({ slug: p.slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const phone = findPhone((await params).slug);
  if (!phone) return {};
  const u = untilOf(phone);
  const when = u.status === 'ended' ? (u.end ? `${yearMonth(u.end)}에 끝났습니다` : '이미 끝났습니다')
    : !u.end ? '아직 이어지고 있습니다' : u.estimated ? `적어도 ${yearMonth(u.end)}까지로 어림합니다` : `${yearMonth(u.end)}쯤 끝날 것으로 보입니다`;
  return {
    title: `${phone.name} 보안 업데이트 언제까지`,
    description: `${phone.name} 보안 업데이트는 ${when}.${u.monthsLeft ? ` 앞으로 ${span(u.monthsLeft)} 남았습니다.` : ''} 근거와 갈아탈 폰도 함께 봅니다.`,
    alternates: { canonical: `/phone/${phone.slug}` },
  };
}

export default async function PhonePage({ params }: Props) {
  const phone = findPhone((await params).slug);
  if (!phone) notFound();
  const until = untilOf(phone);
  const week = await getWeek();
  const found = week.questions.flatMap((q) => q.picks.filter((p) => p.phone === phone.slug).map((p) => ({ q, p })));
  return (
    <>
      <Hero phone={phone} until={until} lead=""><NextStep phone={phone} until={until} mine={false} /></Hero>
      <Basis phone={phone} until={until} />
      {fees[phone.slug] && until.status !== 'ended' && (
        <section className="wrap block">
          <div className="head"><h2>배터리만 갈면<br />{wonText(fees[phone.slug])}</h2></div>
          <div>
            <p>빨리 닳는 것만 문제라면 새 폰보다 이쪽이 싸요. 다른 곳도 멀쩡한지 먼저 점검해 보세요.</p>
            <Link className="btn quiet" href="/">1분 점검하기</Link>
            <p className="src"><a href={feeSource.table}>삼성전자서비스 챗봇의 {feeSource.day} 안내</a>, 공임 포함. <a href="/battery">다른 폰의 배터리 값</a></p>
          </div>
        </section>
      )}
      <section className="wrap block">
        <div className="head"><h2>이번 주 AI가<br />이 폰을 추천한 질문</h2></div>
        <div>
        {found.length === 0 ? <p>이번 주 폰 추천 질문 {week.questions.length}개에서는 이 폰을 추천한 AI가 없었어요. <Link href="/pick">추천된 폰 보기</Link></p>
          : <ul className="questions">{found.map(({ q, p }) => (
              <li key={q.slug}>
                <a href={`/pick/${q.slug}`}>{q.text}</a>
                <span className="src">AI {q.answers.length}곳 중 {p.models.length}곳: {p.models.join(', ')}. <a href={links.question(q.slug)}>답변 원문</a>, <a href={links.entity(p.entity)}>GenRank.com의 이 폰</a></span>
              </li>))}
            </ul>}
        <p className="src">출처: <a href={links.category}>GenRank.com</a>, {weekLabel(week.week)}</p>
        </div>
      </section>
      <div className="wrap block"><div className="head"><h2>다른 폰도<br />확인해 보세요</h2></div><Picker label="확인할 폰" /></div>
    </>
  );
}
