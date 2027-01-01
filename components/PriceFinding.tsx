import { josa } from '@/lib/format';
import { getRecent, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import { cheapSaid, weeksText } from '@/lib/picks';

const man = (n: number) => `${Math.floor(n / 10000).toLocaleString('ko-KR')}만 ${n % 10000 ? (n % 10000).toLocaleString('ko-KR') : ''}원`;

/** AI가 삼성 출고가보다 훨씬 싸게 말한 새 폰 값. 그런 값이 없으면 그리지 않는다. */
export default async function PriceFinding() {
  const weeks = await getRecent();
  const { all, low, worst } = cheapSaid(weeks);
  if (!low) return null;
  return (
    <section className="wrap block">
      <div className="head">
        <h2>AI가 말한 새 폰 값 {all}개 중<br />{low}개는 출고가보다 훨씬 싸요</h2>
        <p>삼성 출고가보다 20% 넘게 쌌어요. 할인한 값이거나 오래된 값일 수 있으니, 예산을 잡기 전에 그 값에 파는 곳이 있는지 확인하세요.</p>
      </div>
      <div>
        <ol className="rank gain">
          {worst.slice(0, 3).map((p) => (
            <li key={p.phone}><div>
              <h3><a href={`/phone/${p.phone}`}>{phones.find((x) => x.slug === p.phone)!.name}</a><b>{man(p.won)}{p.about ? '대' : ''}</b></h3>
              <span className="bar" aria-hidden="true"><i style={{ width: `${(p.won / p.list.won) * 100}%` }} /></span>
              <p className="src"><span>삼성 <a href={p.list.url}>출고가</a> {man(p.list.won)}</span><a href={links.question(p.slug)}>{josa(p.model, '이', '가')} {Number(p.week.slice(5, 7))}월 {Number(p.week.slice(8))}일 주에 말한 값</a></p>
            </div></li>
          ))}
        </ol>
        <p className="src">막대는 출고가를 100으로 본 AI의 값이에요. 출고가를 기사로 확인한 폰만 셌어요. AI 답변: <a href={links.category}>GenRank.com</a>, {weeksText(weeks)}.</p>
      </div>
    </section>
  );
}
