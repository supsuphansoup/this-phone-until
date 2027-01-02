import Link from 'next/link';
import type { Metadata } from 'next';
import { feeSource, fees, wonText } from '@/lib/battery-fee';
import { perMonth, span } from '@/lib/format';
import { getRecent, links } from '@/lib/genrank';
import { findPhone } from '@/lib/phones';
import { picksOf, weeksText } from '@/lib/picks';
import { untilOf } from '@/lib/until';

export const revalidate = 3600;

async function read() {
  const weeks = await getRecent();
  const { main, picks } = picksOf(weeks);
  const questions = weeks.at(-1)!.questions.map(({ slug, text }) => ({
    slug, text, said: weeks.toReversed().flatMap((w) => w.questions.filter((q) => q.slug === slug).flatMap((q) => q.answers.filter((a) => a.battery).map((a) => ({ line: a.battery!, model: a.model, week: w.week })))),
  }));
  const answers = weeks.flatMap((w) => w.questions.flatMap((q) => q.answers));
  return { weeks, questions, all: answers.length, power: answers.filter((a) => a.battery).length, fixed: answers.filter((a) => a.fix).length, pick: picks.find((p) => main.has(p.slug)) };
}
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일 주`;

export async function generateMetadata(): Promise<Metadata> {
  const { all, power, fixed } = await read();
  return {
    title: '갤럭시 배터리만 갈까, 새 폰을 살까',
    description: `AI에게 폰을 물은 답 ${all}편 중 ${power}편이 배터리를 말했지만, 배터리를 갈거나 고쳐 더 쓰라는 답은 ${fixed}편입니다. 갤럭시 ${Object.keys(fees).length}종의 배터리 교체 값을 남은 업데이트 기간과 함께 봅니다.`,
    alternates: { canonical: '/battery' },
  };
}

export default async function BatteryPage() {
  const { weeks, questions, all, power, fixed, pick } = await read();
  const rows = Object.entries(fees).map(([slug, won]) => ({ phone: findPhone(slug)!, won, u: untilOf(findPhone(slug)!) }))
    .sort((a, b) => b.u.monthsLeft - a.u.monthsLeft || a.won - b.won);
  return (
    <>
      <div className="wrap title">
        <h1>AI 답 {power}편이 배터리를<br />말했는데, 갈라는 답은 {fixed}편</h1>
        <p>폰을 추천해 달라고 물은 답 {all}편을 모두 읽고 셌어요. 배터리가 빨리 닳는 폰이라면, 새 폰값을 내기 전에 배터리 가는 값부터 보세요.</p>
      </div>
      <section className="wrap block">
        <div className="head">
          <h2>배터리만 가는 값</h2>
          <p>{pick && <>AI가 추천한 <a href={pick.entity ? links.entity(pick.entity) : links.question(pick.question.slug)}>{pick.name}</a>{' '}{Math.round(pick.won / 10000).toLocaleString('ko-KR')}만 원{pick.about ? '대' : ''}과 견줘 보세요. </>}업데이트가 오래 남은 폰일수록 갈아 쓸 만해요.</p>
        </div>
        <div>
          <table className="weeks fees">
            <caption>배터리 값은 <a href={feeSource.table}>삼성전자서비스 챗봇이 {feeSource.day}에 안내한 예상 값</a>이고 공임이 들어 있어요. 한 달 값은 배터리 값을 남은 업데이트 기간으로 나눈 거예요. 표에 없는 폰은 <a href={feeSource.ask}>챗봇에 물어보세요.</a></caption>
            <thead><tr><th scope="col">폰과 남은 업데이트</th><th scope="col">배터리 값</th><th scope="col">한 달 값</th></tr></thead>
            <tbody>{rows.map(({ phone, won, u }) => (
              <tr key={phone.slug}>
                <th scope="row"><a href={`/phone/${phone.slug}`}><span>{phone.name}<small>{u.monthsLeft ? `${span(u.monthsLeft).replace('약 ', '')} 남음` : '업데이트 끝남'}</small></span></a></th>
                <td>{wonText(won)}</td>
                <td className={u.monthsLeft ? undefined : 'on'}>{u.monthsLeft ? `${perMonth(won, u.monthsLeft).toLocaleString('ko-KR')}원` : '바꿀 때'}</td>
              </tr>))}
            </tbody>
          </table>
          <Link className="btn" href="/">내 폰 1분 점검하기</Link>
        </div>
      </section>
      {questions.filter((q) => q.said.length).map((q) => (
        <section className="wrap block" key={q.slug}>
          <div className="head">
            <h2>“{q.text}”</h2>
            <p>배터리를 말한 답이 {q.said.length}편이에요. <a href={links.question(q.slug)}>GenRank.com에서 이 질문 보기</a></p>
          </div>
          <div>
            <ul className="says">{q.said.slice(0, 3).map(said)}</ul>
            {q.said.length > 3 && <details><summary>나머지 {q.said.length - 3}편 보기</summary><ul className="says">{q.said.slice(3).map(said)}</ul></details>}
          </div>
        </section>
      ))}
      <section className="wrap block">
        <div className="head"><h2>이렇게 셌어요</h2></div>
        <div>
          <p>답 원문에 ‘배터리’가 나오면 셌고, 그 문장을 그대로 옮겼어요. 새 폰의 배터리를 내세운 말이 대부분이지만, 고를 때 배터리도 보라는 말도 들어 있어요.</p>
          <p>‘배터리를 교체해서 쓰라’, ‘고쳐서 쓰라’처럼 쓰던 폰을 살려 쓰는 길을 말한 답은 {fixed ? `${fixed}편이었어요` : '찾지 못했어요'}.</p>
          <p className="src">AI 답: <a href={links.category}>GenRank.com</a>, {weeksText(weeks)}.</p>
        </div>
      </section>
    </>
  );

  function said(a: (typeof questions)[number]['said'][number], i: number) {
    return <li key={i}>{a.line}<span className="src">{a.model}, {day(a.week)}</span></li>;
  }
}
