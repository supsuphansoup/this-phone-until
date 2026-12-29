import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Duel from '@/components/Duel';
import RankList from '@/components/RankList';
import { weekLabel } from '@/components/WeekFinding';
import { getWeek, links } from '@/lib/genrank';
import { pairOf, span } from '@/lib/format';
import { rowsOf } from '@/lib/rows';

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const q = (await getWeek())?.questions.find((x) => x.slug === slug);
  if (!q) return { title: '갈아탈 폰 견주기' };
  const [top] = rowsOf(q);
  return {
    title: `${q.text} 남은 기간으로 다시 보기`,
    description: `AI ${q.answers.length}곳이 추천한 폰 ${q.picks.length}종을 보안 업데이트가 남은 순서로 세웠습니다.${top ? ` 가장 오래 남은 폰은 ${top.name}, ${span(top.monthsLeft)}입니다.` : ''}`,
    alternates: { canonical: `/pick/${slug}` },
  };
}

export default async function PickPage({ params }: Props) {
  const { slug } = await params;
  const week = await getWeek();
  if (!week) return (
    <div className="wrap title">
      <h1>이번 주 답변을 읽지 못했어요</h1>
      <p>GenRank.com이 잠시 답하지 않아요. 몇 분 뒤 다시 열어 주세요.</p>
      <p><Link href="/">내 폰이 끝나는 때 보기</Link></p>
    </div>
  );
  const q = week.questions.find((x) => x.slug === slug);
  if (!q) notFound();
  const rows = rowsOf(q);
  const pair = pairOf(rows);
  const said = q.answers.filter((a) => a.talk !== 'none');
  return (
    <>
      <div className="wrap title"><h1>{q.text}</h1><p>AI {q.answers.length}곳에 이렇게 물었더니 추천한 폰이에요.</p></div>
      {pair && <Duel rows={rows} first={[pair[0].slug, pair[1].slug]} />}
      <section className="wrap block">
        <div className="head"><h2>추천된 폰,<br />오래 남은 순서예요</h2></div>
        <div>{rows.length === 0
          ? <p>이번 주에는 끝나는 때를 계산할 수 있는 폰이 추천되지 않았어요. <Link href="/pick">다른 질문 보기</Link></p>
          : <RankList rows={rows} asked={q.answers.length} />}</div>
      </section>
      <section className="wrap block">
        <div className="head"><h2>AI는 지원 기간을<br />이렇게 말했어요</h2></div>
        <div className="box">
          {said.length === 0
            ? <p>답변 {q.answers.length}편 모두 지원 기간도, 끝나는 때도 말하지 않았어요.</p>
            : <ul className="says">{said.map((a) => <li key={a.model}><b>{a.model}</b>{a.quote}</li>)}</ul>}
          {said.length > 0 && !q.answers.some((a) => a.talk === 'end') && <p>‘몇 년’은 출시한 때부터 센 기간이라, 지금 사면 그보다 짧아요. 끝나는 때를 말한 답은 없었어요.</p>}
          <p className="src"><a href={links.question(q.slug)}>GenRank.com 답변 원문</a>, {weekLabel(week.week)}. 추천 여부는 품질이나 판매 순위가 아니에요.</p>
        </div>
      </section>
      {q.others.length > 0 && (
        <section className="wrap block">
          <div className="head"><h2>날짜를 붙이지 못한<br />이름이에요</h2></div>
          <div>
            <p>갤럭시와 아이폰이 아니거나 한 기종을 가리키지 않는 이름이에요. 사기 전에 제조사에 지원 기간을 물어보세요.</p>
            <p>{q.others.map((o, i) => <span key={o.entity}>{i > 0 && ', '}<a href={links.entity(o.entity)}>{o.name}</a></span>)}</p>
          </div>
        </section>
      )}
    </>
  );
}
