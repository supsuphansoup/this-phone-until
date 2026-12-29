'use client';
import { useState } from 'react';
import { compareCost, left, type Row } from '@/lib/format';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const read = (s: string) => Number(s) * 10000 || 0;

/** 두 폰을 나란히 놓고 한 달 값을 견준다. */
export default function Duel({ rows, first }: { rows: Row[]; first: [string, string] }) {
  const [picked, setPicked] = useState(first);
  const [typed, setTyped] = useState(['25', '32']);
  const [touched, setTouched] = useState(false);
  const alive = rows.filter((r) => r.monthsLeft > 0);
  const two = picked.map((s) => alive.find((r) => r.slug === s)!);
  const prices = typed.map(read);
  const ready = prices.every((p) => p > 0);
  const { months, better, gap, flipped } = compareCost({ ...two[0], price: prices[0] }, { ...two[1], price: prices[1] });
  const swap = <T,>(list: T[], i: number, v: T) => list.map((x, j) => (j === i ? v : x));

  let title = ['두 폰의 가격을', '모두 넣어 주세요'];
  let detail = '한 달에 얼마꼴인지 견줘 드려요.';
  if (ready && better === null) { title = ['한 달로 치면', '두 폰이 비슷해요']; detail = '그렇다면 오래 남은 쪽이 나아요.'; }
  if (ready && better !== null) {
    title = flipped ? [`${typed[1 - better]}만 원짜리가`, '한 달로 치면 더 비싸요'] : ['한 달로 쳐도', `${two[better].name} 쪽이 싸요`];
    detail = `안전하게 쓰는 한 달마다 ${two[better].name} 쪽이 약\u00a0${won(gap)} 덜 들어요.`;
  }

  return (
    <section className="wrap block">
      <div className="head" aria-live="polite"><h2>{title[0]}<br />{title[1]}</h2><p>{detail}</p></div>
      <div>
        <div className="duel">
          {two.map((r, i) => (
            <div key={i} className={ready && better === i ? 'better' : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.image.replace(/-\w+\.webp$/, i ? '-silver.webp' : '-sand.webp')} width={118} height={240} alt="" loading="lazy" />
              <select aria-label={`${i + 1}번째 폰`} value={r.slug} onChange={(e) => setPicked(swap(picked, i, e.target.value) as [string, string])}>
                {alive.map((o) => <option key={o.slug} value={o.slug} disabled={o.slug === two[1 - i].slug}>{o.name}</option>)}
              </select>
              <p>{r.estimated ? '적어도 ' : ''}{left(r.monthsLeft)} 남음</p>
              <label>
                <input aria-label={`${r.name} 가격, 만 원`} inputMode="decimal" autoComplete="off" value={typed[i]}
                  onChange={(e) => { setTouched(true); setTyped(swap(typed, i, e.target.value.replace(/[^\d.]/g, '').slice(0, 5))); }} />
                만 원
              </label>
              <p>한 달에</p>
              <strong>{prices[i] > 0 ? won(months[i]) : '가격을 넣어 주세요'}</strong>
            </div>
          ))}
        </div>
        <p className="src">{touched ? '한 달 값은 넣으신 가격을 남은 달로 나눈 값이에요.' : '25만 원과 32만 원은 예시예요. 보신 가격으로 고쳐 보세요. 폰 이름을 누르면 다른 폰으로 바꿀 수 있어요.'}</p>
      </div>
    </section>
  );
}
