import { endedIn } from '@/lib/ended';
import { getRecent, links } from '@/lib/genrank';
import Quotes from './Quotes';

/** 홈에 보여 주는 발견. 최근 답변에 지원이 끝난 폰이 없으면 아무것도 그리지 않는다. */
export default async function EndedFinding() {
  const weeks = await getRecent();
  const { answers, told, worst, phones } = endedIn(weeks);
  // 끝난 폰이 가장 자주 나온 질문에서, 가장 많이 나온 폰
  const top = phones.map((p) => ({ phone: p.phone, seen: p.seen.filter((s) => s.question.slug === worst?.slug) })).find((p) => p.seen.length);
  if (!worst || !top) return null;
  return (
    <section className="wrap block">
      <div className="head">
        <h2>AI 답변 {worst.answers}편 중 {worst.hit}편에<br />이미 끝난 폰이 나왔어요</h2>
        <p>최근 {weeks.length}주 동안 여러 AI에게 ‘<a href={links.question(worst.slug)}>{worst.text}</a>’라고 물은 답변이에요. 폰을 물은 답변 {answers}편을 통틀어 끝나는 때를 말한 답은 {told ? `${told}편뿐이었어요` : '하나도 없었어요'}.</p>
      </div>
      <div>
        <Quotes phone={top.phone} seen={top.seen} question={false} max={3} />
        <p className="src">출처: <a href={links.category}>GenRank.com</a> AI 답변</p>
        <a className="btn quiet" href="/ended">이미 끝난 폰과 답변 모두 보기</a>
      </div>
    </section>
  );
}
