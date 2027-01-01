'use client';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { josa, yearMonth } from '@/lib/format';
import { spell, swap } from '@/lib/swap';
import type { Fact } from './Cost';
import { readMine, subscribeMine, writeMine } from './mineStore';
import Share from './Share';

export type Pick = { slug: string; won: number; about: boolean; main: boolean; said: string; url: string };
type Props = { facts: Record<string, Fact>; picks: Pick[]; next: string; example: string; mine?: string; iphone: boolean; children: ReactNode };
type UAData = { getHighEntropyValues(hints: string[]): Promise<{ model?: string }> };

const comma = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const man = (n: number) => `${Math.round(n / 10000).toLocaleString('ko-KR')}만 원`;
/** 'S26 FE로', 'S23으로'. ㄹ 받침은 '로'를 쓴다. */
const toward = (name: string) => (/[178]$/.test(name) ? `${name}로` : josa(name, '으로', '로'));
const art = (name: string, color: string) => `/art/${name.startsWith('아이폰') ? 'square' : 'row'}-${color}.webp`;

function Tag({ label, front, back, turned, tone }: { label: string; front: string; back: string; turned: boolean; tone?: string }) {
  return (
    <span className={`tag${turned ? ' turned' : ''}`}>
      <span className="face"><small>{label}</small><b>{front}</b></span>
      <span className={`face back ${tone ?? ''}`}><small>업데이트</small><b>{back}</b></span>
    </span>
  );
}

/** 지금 폰을 AI가 추천한 폰으로 바꾸면 업데이트를 몇 달 더 받는지 보여 준다. */
export default function Swap({ facts, picks, next, example, mine: found, iphone, children }: Props) {
  const saved = useSyncExternalStore(subscribeMine, readMine, () => '');
  const [asked, setAsked] = useState('');
  const [target, setTarget] = useState(next);
  const [turned, setTurned] = useState(false);
  const [all, setAll] = useState(false);

  // 산 값을 읽을 틈을 준 뒤 가격표를 한 번 뒤집는다.
  useEffect(() => {
    const t = setTimeout(() => setTurned(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1800);
    return () => clearTimeout(t);
  }, []);
  // 서버가 기종을 받지 못한 브라우저에서는 한 번 더 물어본다.
  useEffect(() => {
    if (found || iphone) return;
    (navigator as Navigator & { userAgentData?: UAData }).userAgentData?.getHighEntropyValues(['model'])
      .then(async ({ model }) => { if (model) setAsked(await (await fetch(`/find?as=slug&model=${encodeURIComponent(model)}`)).text()); })
      .catch(() => {});
  }, [found, iphone]);

  const known = [saved, found, asked].find((s) => s && facts[s]);
  const slug = known ?? example;
  const mine = facts[slug];
  const options = picks.filter((p) => p.slug !== slug);
  const pick = options.find((p) => p.slug === target) ?? options.find((p) => p.main) ?? options[0];
  const to = facts[pick.slug];
  const { gain } = swap(mine.monthsLeft, to.monthsLeft, pick.won);
  const rough = mine.estimated || to.estimated;
  const price = man(pick.won) + (pick.about ? '대' : '');
  const unknown = !mine.end && !mine.ended;

  const title: [string, string] = unknown ? ['지금 폰이 언제 끝나는지', '아직 몰라요']
    : [josa(price, '을', '를') + ' 내고', gain > 0 ? `${spell(gain)}을 더 얻어요` : gain < 0 ? `${spell(-gain)}을 잃어요` : '얻는 기간은 없어요'];
  const months = (f: Fact) => (f.monthsLeft ? `${f.monthsLeft}개월` : f.ended ? '끝남' : '모름');

  const rows = options.filter((p) => p.main).map((p) => ({ ...p, name: facts[p.slug].name, left: facts[p.slug].monthsLeft, ...swap(mine.monthsLeft, facts[p.slug].monthsLeft, p.won) })).sort((a, b) => a.gain - b.gain);
  const worse = rows.filter((r) => r.gain <= 0).length;
  const most = Math.max(mine.monthsLeft, ...rows.map((r) => r.left), 1);
  const shown = all ? rows : rows.filter((r, i) => i < 3 || r.slug === pick.slug || i === rows.length - 1);
  const hold = mine.monthsLeft >= 12;

  return (
    <>
      <section className="wrap cost">
        <div className="title" aria-live="polite">
          <h1><span>{mine.name}에서 {toward(to.name)} 바꾸면</span>{title[0]}<br />{title[1]}</h1>
          <p>{mine.ended ? '지금 폰은 보안 업데이트가 끝났어요. 바꿀 때가 됐어요.' : `${gain > 0 ? '보안 업데이트를 받는 기간이 그만큼 늘어요.' : gain < 0 ? '보안 업데이트를 받는 기간이 그만큼 줄어요.' : '보안 업데이트를 받는 기간이 똑같아요.'}${rough ? ' 아이폰은 어림한 기간이에요.' : ''}`}</p>
        </div>
        <button type="button" className="shelf" onClick={() => setTurned(!turned)} aria-label={turned ? '가격표를 드는 돈으로 뒤집기' : '가격표를 남은 기간으로 뒤집기'}>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art(mine.name, 'graphite')} width={118} height={240} alt="" />
            <Tag label="그대로 쓰면" front="0원" back={months(mine)} turned={turned} tone={mine.ended ? 'none' : undefined} />
            <strong>{mine.name}</strong>
            <small>{known ? '지금 쓰는 폰' : '예시로 고른 폰'}</small>
          </span>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art(to.name, 'sand')} width={118} height={240} alt="" />
            <Tag label="바꾸면" front={price} back={months(to)} turned={turned} tone={gain < 0 ? 'none' : undefined} />
            <strong>{to.name}</strong>
            <small>AI가 추천한 폰</small>
          </span>
          <em>{turned ? '눌러서 드는 돈 보기' : '눌러서 남은 기간 보기'}</em>
        </button>
        <form className="offer two" onSubmit={(e) => e.preventDefault()}>
          <label>지금 쓰는 폰<select value={known ?? ''} onChange={(e) => writeMine(e.target.value)}>{children}</select></label>
          <label>바꿀 폰<select value={pick.slug} onChange={(e) => setTarget(e.target.value)}>
            {options.map((p) => <option key={p.slug} value={p.slug}>{facts[p.slug].name}</option>)}
          </select></label>
        </form>
        <p className="src from">{price}은 {pick.said}에 말한 값이에요. <a href={pick.url}>GenRank.com에서 보기</a></p>
      </section>

      {!unknown && (
        <section className="wrap block">
          <div className="head">
            <h2>{mine.ended ? <>이제는<br />바꾸는 편이 나아요</> : hold ? <>아직 안 바꿔도<br />괜찮아요</> : <>슬슬<br />알아볼 때예요</>}</h2>
            <p>{mine.ended ? '폰은 켜지지만 새로 드러난 보안 구멍을 막아 주지 않아요.' : `${josa(mine.name, '은', '는')} ${mine.estimated ? '적어도 ' : ''}${yearMonth(mine.end!)}${mine.estimated ? '까지' : '쯤까지'} 보안 업데이트를 받아요. 느려지거나 고장 나지 않았다면 그때 바꿔도 늦지 않아요.`}</p>
          </div>
          <div className="next">
            {!mine.ended && !mine.estimated && <a className="btn" href={`/phone/${slug}/calendar`}>끝나기 석 달 전 알림 담기</a>}
            <Share path={`/phone/${slug}`} label="이 결과 보내기" text={unknown ? '' : `${mine.name}에서 ${toward(to.name)} 바꾸면, ${title[0]} ${title[1]}.`} main={mine.ended || mine.estimated} />
          </div>
        </section>
      )}

      {!unknown && rows.length > 0 && (
        <section className="wrap block">
          <div className="head">
            <h2>{worse ? <>AI가 추천한 폰 {rows.length}종 중 {worse}종은<br />바꿔도 얻는 기간이 없어요</> : <>AI가 추천한 폰으로<br />바꾸면 이만큼 늘어나요</>}</h2>
            <p>{mine.ended ? '막대는 업데이트가 남은 기간이에요.' : `세로줄이 ${mine.name}의 남은 기간이에요. 막대가 줄에 못 미치면 지금 폰보다 먼저 끝나요.`}</p>
          </div>
          <div>
            <ol className="rank gain" style={{ '--mine': `${(mine.monthsLeft / most) * 100}%` } as React.CSSProperties}>
              {shown.map((r) => (
                <li key={r.slug} className={r.gain <= 0 ? 'less' : undefined}><div>
                  <h3><a href={`/phone/${r.slug}`}>{r.name}</a><b>{r.gain > 0 ? `${spell(r.gain)} 더` : r.gain < 0 ? `${spell(-r.gain)} 덜` : '똑같음'}</b></h3>
                  <span className={mine.ended ? 'bar' : 'bar lined'} aria-hidden="true"><i style={{ width: `${(r.left / most) * 100}%` }} /></span>
                  <p className="src"><span>{man(r.won)}{r.about ? '대' : ''}{r.each && !mine.ended ? `, 한 달 느는 데 ${comma(r.each)}` : ''}</span><a href={r.url}>{r.said}에 말한 값</a></p>
                </div></li>
              ))}
            </ol>
            {shown.length < rows.length || all ? <button type="button" className="quiet" onClick={() => setAll(!all)}>{all ? '줄여서 보기' : `${rows.length}종 모두 보기`}</button> : null}
            <p className="src">매주 새 AI 답변이 나오면 다시 세워요. AI가 값을 말한 갤럭시만 세웠어요. 접는 폰과, 끝나는 때를 어림해야 하는 아이폰은 뺐어요. 값은 AI가 말한 값이라 지금 파는 값과 다를 수 있고, 카메라나 배터리는 따지지 않았어요.</p>
            <p><a className="textlink" href="/price">중고로 사려면 한 달 값 따져 보기</a></p>
          </div>
        </section>
      )}
    </>
  );
}
