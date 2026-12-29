import Link from 'next/link';
import type { Metadata } from 'next';
import EndedTable from '@/components/EndedTable';
import Share from '@/components/Share';
import { weekLabel } from '@/components/WeekFinding';
import { endedIn } from '@/lib/ended';
import { getRecent, links } from '@/lib/genrank';
import { featured } from '@/lib/rows';
import { yearMonth } from '@/lib/until';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const weeks = await getRecent();
  const { answers, hit, phones } = endedIn(weeks);
  return {
    title: 'AI가 알려 준 폰, 이미 지원이 끝난 폰',
    description: phones.length
      ? `최근 ${weeks.length}주 폰 추천 답변 ${answers}편 중 ${hit}편에 보안 업데이트가 끝난 폰이 나왔습니다. ${phones.slice(0, 3).map((p) => p.phone.name).join(', ')}. 어느 AI가 어떤 질문에 답했는지 봅니다.`
      : `최근 ${weeks.length}주 폰 추천 답변 ${answers}편에서 보안 업데이트가 끝난 폰이 있는지 매주 확인합니다.`,
    alternates: { canonical: '/ended' },
  };
}

export default async function EndedPage() {
  const weeks = await getRecent();
  const { answers, told, hit, phones } = endedIn(weeks);
  const q = featured(weeks.at(-1)!);
  return (
    <>
      <div className="wrap title">
        <h1>{phones.length ? <>AI가 알려 준 폰인데,<br />업데이트가 끝나 있었어요</> : <>최근 답변에는 지원이<br />끝난 폰이 없었어요</>}</h1>
        <p>최근 {weeks.length}주 동안 폰을 추천해 달라고 물은 답변 {answers}편 중 {hit}편에 보안 업데이트가 끝난 폰이 나왔어요.</p>
      </div>
      {phones.length > 0 && (
        <div className="wrap table"><EndedTable phones={phones} weeks={weeks.map((w) => w.week)} /></div>
      )}
      {phones.map(({ phone, seen }) => (
        <section className="wrap block" key={phone.slug}>
          <div className="head">
            <h2>{phone.name}</h2>
            <p>{yearMonth(phone.release)}에 나왔고, 보안 업데이트는 {phone.end ? `${yearMonth(phone.end)}에` : '이미'} 끝났어요.</p>
          </div>
          <ul className="seen">
            {seen.toReversed().map((s) => (
              <li key={s.week + s.question.slug}>
                <b>{s.models.join(', ')}</b>
                <a href={links.question(s.question.slug)}>{s.question.text}</a>
                <span className="src">{weekLabel(s.week)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section className="wrap block">
        <div className="head"><h2>끝나는 때를 말한<br />답은 {told ? `${told}편이었어요` : '없었어요'}</h2></div>
        <div>
          <p>답변 {answers}편을 모두 살펴본 결과예요. AI가 권한 폰도 사기 전에 끝나는 때를 따로 확인하세요.</p>
          <a className="btn" href={q ? `/pick/${q.slug}` : '/pick'}>오래 남은 폰 보기</a>
          <Share path="/ended" label="이 내용 보내기" text="AI가 알려 준 폰인데, 보안 업데이트가 이미 끝난 폰이 있어요." />
        </div>
      </section>
      <section className="wrap block">
        <div className="head"><h2>이렇게 셌어요</h2></div>
        <div>
          <p>갤럭시와 아이폰만 확인했어요. 답변을 받은 주에 이미 업데이트가 끝나 있던 폰만 셌어요.</p>
          <p>답변에 이름이 나온 폰을 모두 세서, 권한 폰뿐 아니라 ‘예전 모델 중에서는’처럼 곁들여 말한 폰도 들어 있어요.</p>
          <p className="src">AI 답변 출처: <a href={links.category}>GenRank.com</a>. <Link href="/pick">이번 주 추천 폰 보기</Link></p>
        </div>
      </section>
    </>
  );
}
