import type { ReactNode } from 'react';
import type { Phone } from '@/lib/phones';
import { artOf } from '@/lib/rows';
import { left, monthsBetween, stamp, yearMonth, type Until } from '@/lib/until';
import Stage from './Stage';

function headline(u: Until): [string, string] {
  if (u.status === 'ended') return ['보안 업데이트가', u.end ? `${yearMonth(u.end)}에 끝났어요` : '이미 끝났어요'];
  if (!u.end) return ['아직 보안 업데이트를', '받고 있어요'];
  if (u.estimated) return u.monthsLeft ? [`적어도 ${yearMonth(u.end)}까지는`, '받을 것 같아요'] : ['아직 업데이트를 받지만', '언제 끝날지 몰라요'];
  return ['보안 업데이트가', u.monthsLeft ? `${left(u.monthsLeft)} 남았어요` : '한 달도 안 남았어요'];
}

function Timeline({ phone, until }: { phone: Phone; until: Until }) {
  if (!until.end) return null;
  const ended = until.status === 'ended';
  const total = Math.max(1, monthsBetween(phone.release, until.end));
  const now = ended ? 100 : Math.min(98, Math.max(2, 100 - (until.monthsLeft / total) * 100));
  return (
    <div className={`timeline ${until.status}`}>
      <div className="track" aria-hidden="true">
        <i style={{ width: `${now}%` }} />
        {!ended && <b style={{ left: `${now}%` }}><span>지금</span></b>}
      </div>
      <p><span>{yearMonth(phone.release)} 출시</span><strong>{until.estimated ? `적어도 ${yearMonth(until.end)}` : `${yearMonth(until.end)}${ended ? ' 끝' : '쯤 끝'}`}</strong></p>
    </div>
  );
}

export default function Hero({ phone, until, lead, as: Name = 'h1', note, children }: { as?: 'h1' | 'h2'; phone: Phone; until: Until; lead: string; note?: ReactNode; children?: ReactNode }) {
  const [a, b] = headline(until);
  const ended = until.status === 'ended';
  return (
    <section className="wrap hero">
      <div className="say">
        <Name><span>{lead && `${lead} `}{phone.name}{until.estimated && " 보안 업데이트는"}</span> {a}<br />{b}</Name>
        {note && <p className="src">{note}</p>}
      </div>
      <Stage art={artOf(phone)} off={ended} text={until.end ? stamp(until.end) : ended ? '끝남' : '지원 중'}
        note={!until.end ? undefined : ended ? '끝남' : until.estimated ? '넘게 예상' : undefined} />
      <div className="act">
        <Timeline phone={phone} until={until} />
        {children}
      </div>
    </section>
  );
}
