import { getWeek, links } from '@/lib/genrank';

export function weekLabel(week: string) {
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 시작 주 측정`;
}

export default async function WeekFinding({ first = false }: { first?: boolean }) {
  const data = await getWeek();
  if (!data) return (
    <section className="wrap block">
      <div className="head"><h2>이번 주 추천을<br />불러오지 못했어요</h2></div>
      <p>GenRank.com이 잠시 답하지 않아요. 몇 분 뒤 다시 열어 주세요. 폰이 끝나는 때는 그대로 볼 수 있어요.</p>
    </section>
  );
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
  return <>{first ? [questions, finding] : [finding, questions]}</>;
}
