'use client';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { bargain, judge, type Shelf } from '@/lib/cost-rules';
import { josa, left, yearMonth } from '@/lib/format';
import { keep, lineUp, parseKept } from '@/lib/kept';
import { readKept, subscribeKept, writeKept } from './keptStore';
import Share from './Share';

export type Fact = { name: string; end: string | null; monthsLeft: number; ended: boolean; estimated: boolean };
export type ShelfPhone = Shelf & { said: string; url: string };
type Said = Record<string, { won: number; about: boolean; used: boolean }>;
type Props = { facts: Record<string, Fact>; shelf: ShelfPhone[]; said: Said; start: { slug: string; won: number }; children: ReactNode; quote?: ReactNode };

const comma = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const man = (n: number) => `${(Math.round(n / 1000) / 10).toLocaleString('ko-KR', { maximumFractionDigits: n < 100000 ? 1 : 0 })}만 원`;

const tenth = (n: number) => String(Math.round(n / 1000) / 10);

/** 순서가 바뀔 때 줄이 제자리로 움직이게 한다. 지원하지 않는 브라우저에서는 바로 바뀐다. */
function moving(change: () => void) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => flushSync(change));
  else change();
}

function Tag({ price, month, monthly, none }: { price: string; month: string; monthly: boolean; none?: boolean }) {
  return (
    <span className={`tag${monthly ? ' turned' : ''}`}>
      <span className="face"><small>살 때</small><b>{price}</b></span>
      <span className={`face back${none ? ' none' : ''}`}><small>한 달에</small><b>{month}</b></span>
    </span>
  );
}

/** 폰 값을 보안 업데이트가 남은 달로 나눠, AI가 권한 폰과 한 달 값으로 견준다. */
export default function Cost({ facts, shelf, said, start, children, quote }: Props) {
  const [slug, setSlug] = useState(start.slug);
  const [typed, setTyped] = useState(start.won ? tenth(start.won) : '');
  const [edited, setEdited] = useState(said[start.slug]?.won !== start.won);
  const [monthly, setMonthly] = useState(false);
  const [all, setAll] = useState(false);
  const [note, setNote] = useState('');
  const [told, setTold] = useState('');
  const [pasting, setPasting] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const top = useRef<HTMLDivElement>(null);
  // 한 번에 여러 글자가 늘면 붙여 넣은 것으로 보고 바로 읽는다. 직접 쓰는 동안에는 기다린다.
  const before = useRef(0);
  const known = (s: string) => !!facts[s];
  const kept = parseKept(useSyncExternalStore(subscribeKept, readKept, () => '[]'), known);
  const lined = lineUp(kept, (s) => facts[s].monthsLeft);

  // 산 값을 읽을 틈을 준 뒤 가격표를 한 번 뒤집는다.
  useEffect(() => {
    const t = setTimeout(() => setMonthly(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1500);
    return () => clearTimeout(t);
  }, []);

  const phone = facts[slug];
  const asSaid = edited ? undefined : said[slug];
  const won = asSaid?.won ?? (Math.round(Number(typed) * 10000) || 0);
  const alive = phone.monthsLeft > 0;
  const v = won && alive ? judge(won, phone.monthsLeft, slug, shelf) : null;
  const deal = v && !phone.estimated ? bargain(v.month, phone.monthsLeft, slug, shelf) : null;
  const facing = v?.other;
  const price = won ? `${man(won)}${asSaid?.about ? '대' : ''}` : '';
  const used = asSaid?.used ? '중고 ' : '';

  let title: [string, string] = ['얼마에 사시는지', '값을 넣어 주세요'];
  if (!alive) title = phone.ended ? ['업데이트가 끝나서', '나눌 달이 없어요'] : ['업데이트가 끝나는 때를', '아직 몰라요'];
  else if (v && phone.estimated) title = ['한 달에 많아야', `${comma(v.month)}꼴이에요`];
  else if (v?.kind === 'same') title = ['한 달로 치면', `${man(facing!.won)} 폰과 비슷해요`];
  else if (v?.kind === 'over') title = ['한 달로 치면', `${man(facing!.won)} 폰보다 비싸요`];
  else if (v?.kind === 'low') title = [`한 달에 ${comma(v.month)},`, '견준 폰 중 가장 싸요'];
  else if (v) title = ['한 달에', `${comma(v.month)}꼴이에요`];

  function choose(next: string) {
    setSlug(next);
    setTyped(said[next] ? tenth(said[next].won) : '');
    setEdited(false);
    setTold('');
    setNote('');
  }

  function open(next: string, value: number) {
    setSlug(next);
    setTyped(tenth(value));
    setEdited(true);
    setNote('');
    top.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  async function readText(text: string) {
    const { readListing } = await import('@/lib/listing');
    const l = readListing(text.slice(0, 5000));
    if (!l.phone || !facts[l.phone]) { setPasting(true); setTold('갤럭시나 아이폰 이름을 찾지 못했어요. 폰 이름이 든 판매글을 붙이거나, 위에서 폰을 골라 주세요.'); return; }
    choose(l.phone);
    if (l.won) { setTyped(tenth(l.won)); setEdited(true); }
    setPasting(false);
    setTold(l.won ? `판매글에서 ${facts[l.phone].name}, ${man(l.won)}을 읽었어요. 다르면 고쳐 주세요.` : `판매글에서 ${josa(facts[l.phone].name, '을', '를')} 찾았어요. ${said[l.phone] ? '값은 AI가 말한 값이니 파는 값으로 고쳐 주세요.' : '파는 값을 넣어 주세요.'}`);
  }
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) throw new Error('빈 글');
      await readText(text);
    } catch { before.current = 0; setPasting(true); setTold('아래 칸을 길게 눌러 판매글을 붙여 넣어 주세요.'); setTimeout(() => box.current?.focus()); }
  }
  function store() {
    if (!v) return;
    setTold(writeKept(keep(kept, { phone: slug, won, month: v.month })) ? '담았어요. 아래에서 다른 매물과 견줘 보세요.' : '이 브라우저에는 저장할 수 없어요. 비밀 모드라면 일반 창에서 열어 주세요.');
  }

  const mine = v && { slug, name: phone.name, won, month: v.month, monthsLeft: phone.monthsLeft, said: '', url: '', mine: true };
  const rows = [...(mine ? [mine] : []), ...shelf.filter((o) => o.slug !== slug).map((o) => ({ ...o, mine: false }))];
  const byMonth = rows.toSorted((a, b) => a.month - b.month);
  const few = new Set([slug, facing?.slug, deal?.other.slug, ...byMonth.slice(0, 1).map((o) => o.slug), ...rows.toSorted((a, b) => a.won - b.won).slice(0, 2).map((o) => o.slug)]);
  const shown = (monthly ? byMonth : rows.toSorted((a, b) => a.won - b.won)).filter((o) => all || few.has(o.slug));
  const most = Math.max(...shown.map((o) => (monthly ? o.month : o.won)), 1);

  const ask = deal && `이 폰은 보안 업데이트가 ${yearMonth(phone.end!)}쯤 끝나서 ${left(phone.monthsLeft)} 남았더라고요. ${man(deal.won)}에 가능할까요?`;
  async function copy() {
    try { await navigator.clipboard.writeText(ask!); setNote('복사했어요. 판매자와의 대화창에 붙여 넣으세요.'); }
    catch { setNote('위 글을 길게 눌러 복사해 주세요.'); }
  }

  return (
    <>
      <section className="wrap cost">
        <div className="title" aria-live="polite" ref={top}>
          <h1><span>{price} {used}{phone.name}</span>{title[0]}<br />{title[1]}</h1>
          <p>{alive || !phone.ended ? '폰 값을 보안 업데이트가 남은 달로 나눴어요. 사려는 폰과 값을 넣거나 판매글을 붙여 보세요.' : '이 폰에는 새 보안 업데이트가 오지 않아요. 다른 폰을 골라 보세요.'}</p>
        </div>
        <button type="button" className={facing ? 'shelf' : 'shelf one'} onClick={() => moving(() => setMonthly(!monthly))} aria-label={monthly ? '가격표를 살 때 값으로 뒤집기' : '가격표를 한 달 값으로 뒤집기'}>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/${phone.name.startsWith('아이폰') ? 'square' : 'row'}-graphite.webp`} width={118} height={240} alt="" />
            <Tag price={price || '값은?'} month={v ? comma(v.month) : alive ? '값은?' : phone.ended ? '끝남' : '모름'} monthly={monthly} none={!alive} />
            <strong>{phone.name}</strong>
            <small>{v ? `${man(won)} ÷ ${phone.monthsLeft}개월` : alive ? `${left(phone.monthsLeft)} 남음` : phone.ended ? '업데이트 끝남' : '끝나는 때 모름'}</small>
          </span>
          {facing && (
            <span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/art/row-sand.webp" width={118} height={240} alt="" />
              <Tag price={man(facing.won)} month={comma(facing.month)} monthly={monthly} />
              <strong>{facing.name}</strong>
              <small>{man(facing.won)} ÷ {facing.monthsLeft}개월</small>
            </span>
          )}
          <em>{monthly ? '눌러서 살 때 값 보기' : '눌러서 한 달 값 보기'}</em>
        </button>
        <form className="offer" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); setMonthly(true); }}>
          <label>사려는 폰<select value={slug} onChange={(e) => choose(e.target.value)}>{children}</select></label>
          <label>값<span><input inputMode="decimal" autoComplete="off" enterKeyHint="done" value={typed} onChange={(e) => { setEdited(true); setTyped(e.target.value.replace(/[^\d.]/g, '').slice(0, 5)); }} />만 원</span></label>
          <button type="button" className="quiet" onClick={paste}>판매글 붙여넣기</button>
          <button type="button" className="quiet" onClick={store} disabled={!v}>이 매물 담기</button>
          {pasting && <textarea ref={box} rows={3} aria-label="중고 판매글" placeholder="예: 갤럭시 S23 256GB 팝니다. 28만원" onChange={(e) => { const now = e.target.value; if (now.length - before.current > 5) readText(now); before.current = now.length; }}
            onBlur={(e) => { if (e.target.value.trim()) readText(e.target.value); }} />}
          <p role="status">{told}</p>
        </form>
        {asSaid && quote && slug === start.slug && <div className="from">{quote}</div>}
      </section>

      {lined.length > 0 && (
        <section className="wrap block">
          <div className="head"><h2>담아 둔 매물 {lined.length}개,<br />한 달로 싼 순서예요</h2><p>남은 달이 줄면 한 달 값이 올라요. 사기 전에 다시 열어 보세요. 목록은 이 브라우저에만 남아요.</p></div>
          <ol className="rank kept">
            {lined.map((k) => (
              <li key={`${k.phone} ${k.won}`}><div>
                <h3><button type="button" className="plain" onClick={() => open(k.phone, k.won)}>{facts[k.phone].name}</button><b>{k.months ? comma(k.now) : '끝났어요'}</b></h3>
                <p className="src"><span>{man(k.won)}{k.months ? ` ÷ ${k.months}개월` : ''}{k.rose > 0 && <>, <b>담은 날보다 {comma(k.rose)} 올랐어요</b></>}</span>
                  <button type="button" className="plain" aria-label={`${facts[k.phone].name} ${man(k.won)} 빼기`} onClick={() => writeKept(kept.filter((o) => o.phone !== k.phone || o.won !== k.won))}>빼기</button></p>
              </div></li>
            ))}
          </ol>
        </section>
      )}

      {deal && (
        <section className="wrap block deal">
          <div className="head"><h2>{man(deal.won)}이면 한 달 값이<br />{josa(deal.other.name, '과', '와')} 같아요</h2><p>새 {josa(deal.other.name, '은', '는')} {man(deal.other.won)}이지만 {left(deal.other.monthsLeft)} 남아서 한 달에 {comma(deal.other.month)}이에요.</p></div>
          <div className="back">
            <h3>흥정할 때 이렇게 말해 보세요</h3>
            <blockquote>{ask}</blockquote>
            <button type="button" onClick={copy}>흥정할 말 복사하기</button>
            <p role="status">{note}</p>
            <Share path={`/price?phone=${slug}&won=${won}`} label="이 결과 보내기" text={`${price} ${phone.name}, 한 달로 치면 ${comma(v!.month)}이에요.`} />
          </div>
        </section>
      )}

      <section className="wrap block">
        <div className="head"><h2>{monthly ? <>한 달로 싼 순서로<br />다시 세웠어요</> : <>살 때 싼<br />순서예요</>}</h2><p>AI가 답변에서 말한 값이에요. 지금 파는 값과 다를 수 있어요.</p></div>
        <div>
          <div className="turn" role="group" aria-label="줄 세우는 기준">
            <button type="button" aria-pressed={!monthly} onClick={() => moving(() => setMonthly(false))}>살 때 값</button>
            <button type="button" aria-pressed={monthly} onClick={() => moving(() => setMonthly(true))}>한 달 값</button>
          </div>
          <ol className="rank priced">
            {shown.map((o) => (
              <li key={o.slug} className={o.mine ? 'mine' : undefined} style={{ viewTransitionName: `p-${o.slug}` }}><div>
                <h3><a href={`/phone/${o.slug}`}>{o.name}</a><b>{monthly ? comma(o.month) : man(o.won)}</b></h3>
                <span className="bar" aria-hidden="true"><i style={{ width: `${((monthly ? o.month : o.won) / most) * 100}%` }} /></span>
                <p className="src">{o.url ? <a href={o.url}>{o.said}</a> : <span>넣으신 폰</span>}<span>{monthly ? `${man(o.won)}, ${left(o.monthsLeft)}` : `한 달에 ${comma(o.month)}`}</span></p>
              </div></li>
            ))}
          </ol>
          {rows.length > few.size && <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? '줄여서 보기' : `AI가 값을 말한 폰 ${shelf.length}종 모두 보기`}</button>}
          <p className="src">업데이트가 끝나도 폰은 켜지고 되팔 수도 있어요. 이 셈에는 넣지 않았어요. ‘30만 원대’라고 말한 값은 30만 원으로 셈했어요. 접는 폰과, 끝나는 때를 어림해야 하는 아이폰은 줄에서 뺐어요.</p>
          <p><a className="textlink" href="/checkup">중고폰을 받기 전에 그 폰으로 1분 점검하기</a></p>
        </div>
      </section>
    </>
  );
}
