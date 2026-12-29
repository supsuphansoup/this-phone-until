import { getWeek } from '@/lib/genrank';
import { pairOf, popular } from '@/lib/format';
import { featured, rowsOf } from '@/lib/rows';
import Duel from './Duel';
import RankList from './RankList';

/** 이번 주 효도폰 질문에서 추천된 폰. 답변을 읽지 못하면 WeekFinding이 그 사실을 알린다. */
export default async function Featured() {
  const week = await getWeek();
  const q = week && featured(week);
  if (!q) return null;
  const rows = rowsOf(q);
  const pair = pairOf(rows);
  const shown = popular(rows);
  if (!rows.length) return null;
  return (
    <>
      {pair && <Duel rows={rows} first={[pair[0].slug, pair[1].slug]} />}
      <section className="wrap block">
        <div className="head"><h2>AI가 추천한 폰,<br />오래 남은 순서예요</h2><p>질문: <a href={`/pick/${q.slug}`}>{q.text}</a></p></div>
        <div>
          <RankList rows={shown} asked={q.answers.length} />
          {shown.length < rows.length && <a className="btn quiet" href={`/pick/${q.slug}`}>한 곳만 추천한 폰까지 {rows.length}종 모두 보기</a>}
        </div>
      </section>
    </>
  );
}
