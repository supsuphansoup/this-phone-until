'use client';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { span, yearMonth } from '@/lib/format';
import { firstToChange, parseFamily, soonestFirst, whose, type FamilyPhone, type Member } from '@/lib/family';
import Share from './Share';

const KEY = 'family';
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) ?? '[]'; } catch { return '[]'; } };
const subscribe = (f: () => void) => {
  listeners.add(f);
  addEventListener('storage', f);
  return () => { listeners.delete(f); removeEventListener('storage', f); };
};
const newId = () => String(Date.now());
/** 저장이 막힌 브라우저에서는 false */
function write(list: Member[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return false; }
  listeners.forEach((f) => f());
  return true;
}

export default function Family({ phones, children }: { phones: FamilyPhone[]; children: ReactNode }) {
  const text = useSyncExternalStore(subscribe, read, () => '[]');
  const bySlug = new Map(phones.map((p) => [p.slug, p]));
  const members = parseFamily(text, (s) => bySlug.has(s));
  const list = soonestFirst(members.map((m) => ({ ...m, phone: bySlug.get(m.phone)! })));
  // 막대 길이는 가장 긴 지원 기간인 7년을 기준으로 잰다.
  const longest = Math.max(84, ...list.map((m) => m.phone.monthsLeft));
  const [said, setSaid] = useState('');
  const who = useRef<HTMLInputElement>(null);
  const phone = useRef<HTMLSelectElement>(null);

  // 기종 화면의 ‘가족 폰에 담기’로 오면 그 기종을 골라 둔다.
  useEffect(() => {
    const slug = location.hash.slice(1);
    if (slug && phone.current && [...phone.current.options].some((o) => o.value === slug)) {
      phone.current.value = slug;
      who.current?.focus();
    }
  }, []);

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = who.current!.value.trim();
    const slug = phone.current!.value;
    if (!name || !slug) return;
    if (!write([...members, { id: newId(), who: name, phone: slug }])) return setSaid('이 브라우저에는 저장할 수 없어요. 비밀 모드라면 일반 창에서 열어 주세요.');
    setSaid(`${whose(name)}을 담았어요.`);
    e.currentTarget.reset();
    history.replaceState(null, '', location.pathname);
  }

  const first = list[0];
  return (
    <>
      <div className="wrap title">
        <h1>{first ? <>{list.length > 1 && <>우리 가족 폰 중<br /></>}{firstToChange(list)}</> : <>우리 가족 폰,<br />누구 것이 먼저 끝날까요?</>}</h1>
        {!first && <p>가족 폰을 담아 두면 보안 업데이트가 먼저 끝나는 순서로 보여 드려요.</p>}
      </div>
      {first && (
        <div className="wrap table">
          <ol className="rank family">
            {list.map(({ id, who: name, phone: p }) => (
              <li key={id}>
                <div>
                  <h3>{whose(name)}<b className={p.ended || (p.end && p.monthsLeft < 12) ? 'late' : undefined}>{p.ended ? '끝났어요' : !p.end ? '받는 중' : p.monthsLeft < 1 ? '한 달 안' : span(p.monthsLeft).replace('약 ', '')}</b></h3>
                  <span className="bar" aria-hidden="true"><i className={p.monthsLeft < 12 ? 'short' : undefined} style={{ width: `${(p.monthsLeft / longest) * 100}%` }} /></span>
                  <p className="src"><a href={`/phone/${p.slug}`}>{p.name}</a>{p.end && !p.ended && <span>{yearMonth(p.end)}{p.estimated ? ' 넘게' : '쯤까지'}</span>}
                    <button type="button" className="plain" aria-label={`${whose(name)} 빼기`} onClick={() => { write(members.filter((m) => m.id !== id)); setSaid(`${whose(name)}을 뺐어요.`); }}>빼기</button></p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
      <section className="wrap block">
        <div className="head"><h2>{first ? '한 대 더 담기' : '폰 담기'}</h2><p>이 브라우저에만 저장하고 어디에도 보내지 않아요.</p></div>
        <form className="picker" onSubmit={add}>
          <label htmlFor="who">누구 폰인가요?</label>
          <div className="who">
            <input id="who" ref={who} required maxLength={8} autoComplete="off" placeholder="예: 엄마" />
            {['엄마', '아빠', '나'].map((w) => <button key={w} type="button" className="quiet" onClick={() => { who.current!.value = w; }}>{w}</button>)}
          </div>
          <label htmlFor="family-phone">기종</label>
          <div>
            <select id="family-phone" ref={phone} required defaultValue="">{children}</select>
            <button>담기</button>
          </div>
          <p role="status">{said}</p>
        </form>
      </section>
      <section className="wrap block">
        <div className="head"><h2>기종을 모르면<br />링크를 보내세요</h2></div>
        <div>
          <p>갤럭시로 열면 기종 이름과 끝나는 때가 바로 나와요. 그 결과를 돌려받아 여기에 담으면 돼요.</p>
          <Share main path="/" label="가족에게 링크 보내기" text="이 링크를 누르면 지금 쓰는 폰 기종과 언제까지 안전하게 쓸 수 있는지 나와요. 결과를 나한테 보내 줘요." />
        </div>
      </section>
    </>
  );
}
