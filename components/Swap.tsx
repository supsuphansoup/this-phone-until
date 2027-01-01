'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { josa, toward, yearMonth } from '@/lib/format';
import { spell, swap } from '@/lib/swap';
import AskCopy from './AskCopy';
import type { Fact } from './Cost';
import { writeMine } from './mineStore';
import Share from './Share';
import { useMine } from './useMine';

export type Pick = { slug: string; won: number; about: boolean; main: boolean; said: string; url: string; list?: { won: number; url: string; far: boolean }; span?: { won: number; about: boolean }[] };
export type Heard = { models: { name: string; all: number; ask: number; keep: number }[]; all: number; ask: number; keep: number; fix: number; from: { text: string; url: string }; said?: { line: string; by: string; url: string } };
type Props = { facts: Record<string, Fact>; picks: Pick[]; next: string; example: string; mine?: string; iphone: boolean; heard: Heard; wide: { phones: number; all: number; none: number }; late?: string; children: ReactNode };

const comma = (n: number) => `${n.toLocaleString('ko-KR')}원`;
const man = (n: number) => `${Math.round(n / 10000).toLocaleString('ko-KR')}만 원`;
const art = (name: string, color: string) => `/art/${name.startsWith('아이폰') ? 'square' : 'row'}-${color}.webp`;

function Tag({ label, front, back, turned, tone }: { label: string; front: string; back: string; turned: boolean; tone?: string }) {
  return (
    <span className={`tag${turned ? ' turned' : ''}`}>
      <span className="face"><small>{label}</small><b>{front}</b></span>
      <span className={`face back ${tone ?? ''}`}><small>업데이트</small><b>{back}</b></span>
    </span>
  );
}

/** 답변 한 편을 폰 하나로, AI마다 한 줄씩 그린다. */
function Dots({ models, all, ask, keep }: Heard) {
  const cols = Math.max(...models.map((m) => m.all));
  return (
    <>
      <ul className="dots">
        {models.map((m) => (
          <li key={m.name}>
            <p><span>{m.name}</span><b>{[m.ask && `${m.ask}편이 물음`, m.keep && `${m.keep}편은 그대로`].filter(Boolean).join(', ') || '안 물음'}</b></p>
            <svg viewBox={`0 0 ${cols * 16 - 5} 20`} aria-hidden="true">
              {Array.from({ length: m.all }, (_, i) => <rect key={i} className={i < m.keep ? 'as-keep' : i < m.keep + m.ask ? 'as-ask' : 'as-new'} x={i * 16} width="11" height="20" rx="2.5" />)}
            </svg>
          </li>
        ))}
      </ul>
      <ul className="keys">
        <li className="as-new">다른 폰만 권한 답 <b>{all - ask - keep}편</b></li>
        <li className="as-ask">쓰는 폰을 물은 답 <b>{ask}편</b></li>
        <li className="as-keep">쓰던 폰 그대로 쓰기를 말한 답 <b>{keep}편</b></li>
      </ul>
    </>
  );
}

/** 지금 폰을 AI가 추천한 폰으로 바꾸면 업데이트를 몇 달 더 받는지 보여 준다. */
export default function Swap({ facts, picks, next, example, mine: found, iphone, heard, wide, late, children }: Props) {
  const known = useMine(found, iphone, (s) => Boolean(facts[s]));
  const [target, setTarget] = useState(next);
  const [turned, setTurned] = useState(false);
  const [all, setAll] = useState(false);

  // 산 값을 읽을 틈을 준 뒤 가격표를 한 번 뒤집는다.
  useEffect(() => {
    const t = setTimeout(() => setTurned(true), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1800);
    return () => clearTimeout(t);
  }, []);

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
  const until = (f: Fact) => `${f.estimated ? '적어도 ' : ''}${yearMonth(f.end!)}${f.estimated ? '' : '쯤'}까지`;
  const ask = unknown ? '' : `나는 지금 ${josa(mine.name, '을', '를')} 쓰고 있어. ` + (mine.ended
    ? `보안 업데이트가 이미 끝났어. ${josa(to.name, '은', '는')} ${until(to)} 받는대. 이 폰으로 바꾸면 될까? 더 오래 받으면서 값이 싼 폰도 있으면 알려 줘.`
    : `보안 업데이트는 ${until(mine)} 받아. ${josa(to.name, '은', '는')} ${until(to)}라서 ${gain > 0 ? `${spell(gain)} 늘어나` : gain < 0 ? `오히려 ${spell(-gain)} 줄어들어` : '기간이 똑같아'}. 느려지거나 고장 나지 않았는데도 바꿀 까닭이 있을까? 더 써도 되면 그렇다고 말해 줘.`);
  const months = (f: Fact) => (f.monthsLeft ? `${f.monthsLeft}개월` : f.ended ? '끝남' : '모름');

  const rows = options.filter((p) => p.main).map((p) => ({ ...p, name: facts[p.slug].name, left: facts[p.slug].monthsLeft, ...swap(mine.monthsLeft, facts[p.slug].monthsLeft, p.won) })).sort((a, b) => a.gain - b.gain);
  const worse = rows.filter((r) => r.gain <= 0).length;
  const most = Math.max(mine.monthsLeft, ...rows.map((r) => r.left), 1);
  const shown = all ? rows : rows.filter((r, i) => i < 3 || r.slug === pick.slug || i === rows.length - 1);
  const hold = mine.monthsLeft >= 12;
  const first = heard.models[0];
  const silent = heard.models.filter((m) => !m.ask).length;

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
        <a className="btn go" href="/checkup">바꾸기 전에 1분 점검하기</a>
        <p className="src from">{josa(price, '은', '는')} {pick.said}에 말한 값이에요. <a href={pick.url}>GenRank.com에서 보기</a>.{pick.list && <> 삼성 <a href={pick.list.url}>출고가</a>는 {comma(pick.list.won)}부터예요.{pick.list.far && ' 이 값에 파는 곳이 정말 있는지 먼저 확인하세요.'}</>}{pick.span && <> AI마다 {man(pick.span[0].won)}{pick.span[0].about ? '대' : ''}에서 {man(pick.span[1].won)}{pick.span[1].about ? '대' : ''}까지 다르게 말했어요.</>}{late && <span role="status"> {late}</span>}</p>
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

      <section className="wrap block heard">
        <div className="head">
          <h2>{heard.keep ? <>AI 답변 {heard.all}편 중<br />‘쓰던 폰 그대로’는 {heard.keep}편뿐이에요</> : <>AI 답변 {heard.all}편 중<br />‘쓰던 폰 그대로’는 없었어요</>}</h2>
          <p>폰을 추천해 달라고 하면 AI는 거의 늘 새 폰부터 권해요. 지금 쓰는 폰이 무엇인지 물은 답도 {heard.ask}편뿐이었어요.{first.ask * 2 > heard.ask && ` 그중 ${first.ask}편은 ${josa(first.name, '이', '가')} 한 답이에요.`}{silent > 0 && ` AI ${heard.models.length}개 가운데 ${silent}개는 한 번도 묻지 않았어요.`} {heard.fix ? `배터리를 갈거나 고쳐 쓰라는 답은 ${heard.fix}편이었어요.` : '배터리를 갈거나 고쳐 쓰라는 답은 한 편도 없었어요.'}</p>
        </div>
        <div>
          <Dots {...heard} />
          <p className="src"><a href={heard.from.url}>GenRank.com 폰 추천 답변 {heard.all}편</a>, {heard.from.text}</p>
          {heard.said && <figure><blockquote>{heard.said.line}</blockquote><figcaption className="src"><a href={heard.said.url}>{heard.said.by}</a></figcaption></figure>}
          {ask && (
            <AskCopy title="그래서 이렇게 물어보세요" text={ask}>
              <p><a className="textlink" href="/check">받은 답변에 끝난 폰이 있는지 확인하기</a></p>
            </AskCopy>
          )}
        </div>
      </section>

      {!unknown && rows.length > 0 && (
        <section className="wrap block">
          <div className="head">
            <h2>{worse ? <>AI가 추천한 폰 {rows.length}종 중 {worse}종은<br />바꿔도 얻는 기간이 없어요</> : <>AI가 추천한 폰으로<br />바꾸면 이만큼 늘어나요</>}</h2>
            <p>{mine.ended ? '막대는 업데이트가 남은 기간이에요.' : `세로줄이 ${mine.name}의 남은 기간이에요. 막대가 줄에 못 미치면 지금 폰보다 먼저 끝나요.`}</p>
            <p>2024년부터 나온 갤럭시 {wide.phones}종을 이 폰들로 바꾸는 {wide.all}가지 가운데 {wide.none}가지는 돈을 내도 기간이 늘지 않아요.</p>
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
            <p className="src">매주 새 AI 답변이 나오면 다시 세워요. AI가 값을 말한 갤럭시만 세웠어요. 접는 폰과, 끝나는 때를 어림해야 하는 아이폰은 뺐어요. 카메라나 배터리는 따지지 않았어요.</p>
            <p><a className="textlink" href="/price">중고로 사려면 한 달 값 따져 보기</a></p>
          </div>
        </section>
      )}
    </>
  );
}
