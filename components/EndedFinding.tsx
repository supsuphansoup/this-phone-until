import { endedIn } from '@/lib/ended';
import { getRecent, links } from '@/lib/genrank';
import EndedTable from './EndedTable';

/** 홈에 보여 주는 발견. 최근 답변에 지원이 끝난 폰이 없으면 아무것도 그리지 않는다. */
export default async function EndedFinding() {
  const weeks = await getRecent();
  const { answers, hit, phones } = endedIn(weeks);
  if (!phones.length) return null;
  return (
    <section className="wrap block">
      <div className="head">
        <h2>AI가 알려 준 폰인데,<br />업데이트가 끝나 있었어요</h2>
        <p>최근 {weeks.length}주 동안 폰을 추천해 달라고 물은 답변 {answers}편 중 {hit}편에 보안 업데이트가 끝난 폰이 나왔어요.</p>
      </div>
      <div>
        <EndedTable phones={phones.slice(0, 3)} weeks={weeks.map((w) => w.week)} />
        <p className="src">출처: <a href={links.category}>GenRank.com</a> AI 답변</p>
        <a className="btn quiet" href="/ended">어느 AI가 어떤 질문에 답했는지 보기</a>
      </div>
    </section>
  );
}
