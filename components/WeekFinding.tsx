import { getWeek, links } from '@/lib/genrank';

export function weekLabel(week: string) {
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 시작 주 측정`;
}

export default async function WeekFinding({ first = false, home = false }: { first?: boolean; home?: boolean }) {
  const data = await getWeek();
  const all = data.questions.flatMap((q) => q.answers);
  const end = all.filter((a) => a.talk === 'end').length;
  const years = all.filter((a) => a.talk === 'years').length;
  const finding = (
    <section className="wrap block" key="finding">
      <div className="head"><h2>언제 끝나는지 말한 AI는<br />{end === 0 ? '하나도 없었어요' : `${all.length}편 중 ${end}편이었어요`}</h2></div>
      <div className="box">
        <p>이번 주 폰 추천 답변 {all.length}편을 읽어 보니 ‘몇 년 지원’을 말한 답이 {years}편, 끝나는 때를 말한 답이 {end}편이었어요. 그 몇 년도 산 날이 아니라 출시한 때부터 세요. 그래서 추천된 폰마다 끝나는 때를 붙였어요.</p>
        <p className="src"><a href={links.category}>GenRank.com 답변 원문</a>, {weekLabel(data.week)}. 표현을 규칙으로 찾아 센 값이에요.</p>
      </div>
    </section>
  );
  const questions = (
    <section className="wrap block" key="questions">
      <div className="head"><h2>{first ? <>이번 주 AI에게<br />물은 질문이에요</> : <>다른 폰을<br />찾고 계세요?</>}</h2></div>
      <ul className="questions">
        {data.questions.map((q) => <li key={q.slug}><a href={`/pick/${q.slug}`}>{q.text}</a></li>)}
      </ul>
    </section>
  );
  // 홈에서는 같은 발견을 위에서 이미 보여 준다.
  if (home) return questions;
  return <>{first ? [questions, finding] : [finding, questions]}</>;
}
