import Link from 'next/link';
import type { EndedPhone } from '@/lib/ended';

const day = (week: string) => `${Number(week.slice(5, 7))}/${Number(week.slice(8))}`;

/** 지원이 끝난 폰이 주마다 답변 몇 편에 나왔는지 */
export default function EndedTable({ phones, weeks }: { phones: EndedPhone[]; weeks: string[] }) {
  return (
    <table className="weeks">
      <caption>주마다 나온 답변 수. 날짜는 측정을 시작한 날이에요.</caption>
      <thead><tr><th scope="col">이미 끝난 폰</th>{weeks.map((w) => <th scope="col" key={w}>{day(w)}</th>)}</tr></thead>
      <tbody>
        {phones.map(({ phone, seen }) => (
          <tr key={phone.slug}>
            <th scope="row"><Link href={`/phone/${phone.slug}`}>{phone.name}</Link></th>
            {weeks.map((w) => {
              const n = seen.filter((s) => s.week === w).reduce((sum, s) => sum + s.models.length, 0);
              return <td key={w} className={n ? 'on' : undefined}>{n ? `${n}편` : <span aria-label="없음">-</span>}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
