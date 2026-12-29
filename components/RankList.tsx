import Link from 'next/link';
import { span, yearMonth, type Row } from '@/lib/format';

export default function RankList({ rows, asked }: { rows: Row[]; asked: number }) {
  const longest = Math.max(1, ...rows.map((r) => r.monthsLeft));
  return (
    <>
      <ol className="rank">
        {rows.map((r) => (
          <li key={r.slug}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="thumb"><img src={r.image} width={118} height={240} alt="" loading="lazy" /></span>
            <div>
              <h3><Link href={`/phone/${r.slug}`}>{r.name}</Link><b>{r.ended ? '끝났어요' : !r.end ? '알려지지 않음' : r.monthsLeft < 1 ? '한 달 안' : span(r.monthsLeft).replace('약 ', '')}</b></h3>
              <span className="bar" aria-hidden="true"><i className={r.monthsLeft < 36 ? 'short' : undefined} style={{ width: `${(r.monthsLeft / longest) * 100}%` }} /></span>
              <p className="src"><a href={r.entityUrl}>AI {asked}곳 중 {r.by}곳 추천</a>{r.end && !r.ended && <span>{r.estimated ? `${yearMonth(r.end)} 넘게` : `${yearMonth(r.end)}쯤까지`}</span>}</p>
            </div>
          </li>
        ))}
      </ol>
      {rows.some((r) => r.monthsLeft > 0 && r.monthsLeft < 36) && <p className="src">빨간 막대는 3년이 채 남지 않은 폰이에요.</p>}
    </>
  );
}
