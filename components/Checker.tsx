'use client';
import { useEffect, useRef, useState } from 'react';
import type { Check } from '@/lib/check';
import type { Sample } from '@/lib/ended';
import { span, yearMonth } from '@/lib/format';
import Marked from './Marked';

type Result = Check & { title: [string, string]; ask: string; sample: boolean };

/** AI 답변을 붙여넣으면 폰마다 끝나는 때를 표시한다. 글은 브라우저 밖으로 보내지 않는다. */
export default function Checker({ sample, source, as: Name = 'h1' }: { sample?: Pick<Sample, 'text'>; source?: React.ReactNode; as?: 'h1' | 'h2' }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [said, setSaid] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const note = useRef<HTMLDivElement>(null);

  // 결과가 나오면 제목으로 옮기고, 답변은 끝난 폰이 나온 자리부터 보여 준다.
  useEffect(() => {
    if (!result) return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: 'nearest' });
    const mark = note.current?.querySelector<HTMLElement>('.over');
    if (mark && note.current) note.current.scrollTop = mark.offsetTop - 80;
  }, [result]);

  async function check(raw: string, isSample = false) {
    if (!raw.trim()) { setSaid('AI가 준 답변을 먼저 붙여 넣어 주세요.'); box.current?.focus(); return; }
    try {
      const { askBack, checkAnswer, verdict } = await import('@/lib/check');
      const c = checkAnswer(raw.slice(0, 20000));
      if (!c.found.length) {
        setSaid(c.unknown.length ? `${c.unknown.join(', ')}: 끝나는 때를 아직 모르는 폰이에요.` : '갤럭시나 아이폰 이름을 찾지 못했어요. ‘갤럭시 A17’처럼 기종 이름이 든 답변을 넣어 주세요.');
        return;
      }
      setSaid('');
      setResult({ ...c, title: verdict(c), ask: askBack(c), sample: isSample });
    } catch { setSaid('불러오지 못했어요. 연결을 확인하고 다시 눌러 주세요.'); }
  }
  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      setText(t);
      await check(t);
    } catch { setSaid('위 칸을 길게 눌러 붙여 넣어 주세요.'); box.current?.focus(); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(result!.ask); setSaid('복사했어요. AI 대화창에 붙여 넣으세요.'); }
    catch { setSaid('위 글을 길게 눌러 복사해 주세요.'); }
  }

  if (!result) return (
    <section className="wrap block ask" id="check">
      <div className="head">
        <Name>AI가 추천한 폰,<br />언제까지 쓸 수 있을까요?</Name>
        <p>ChatGPT나 Gemini가 준 답변을 붙여 넣으면, 이미 보안 업데이트가 끝난 폰을 찾아 드려요.</p>
      </div>
      <form className="picker paste" onSubmit={(e) => { e.preventDefault(); if (text.trim()) check(text); else paste(); }}>
        <label htmlFor="answer">AI가 준 답변</label>
        <textarea id="answer" ref={box} rows={5} value={text} placeholder="예: 부모님께는 갤럭시 A17이나 갤럭시 폴더2를 추천해요."
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => { if (text.trim()) return; const t = e.clipboardData.getData('text'); e.preventDefault(); setText(t); check(t); }} />
        <button>{text.trim() ? '끝나는 때 확인하기' : '복사한 답변 붙여넣기'}</button>
        {sample && <button type="button" className="quiet" onClick={() => check(sample.text, true)}>실제 AI 답변으로 해 보기</button>}
        <p role="status">{said}</p>
        <p className="src">붙여 넣은 글은 이 브라우저에서만 읽고 어디에도 보내지 않아요.</p>
      </form>
    </section>
  );

  const longest = Math.max(84, ...result.found.map((f) => f.until.monthsLeft));
  const ended = result.found.some((f) => f.until.status === 'ended');
  return (
    <section className="wrap checked" id="check">
      <div className="title">
        <Name ref={top} tabIndex={-1}>{result.title[0]}<br />{result.title[1]}</Name>
        <p>{result.talk === 'end' ? '이 답변은 업데이트가 끝나는 때를 말했어요. 아래 날짜와 맞는지 보세요.' : result.talk === 'years' ? '이 답변은 몇 년 지원하는지만 말했어요. 그 기간은 산 날이 아니라 출시한 때부터 세요.' : '이 답변은 업데이트가 끝나는 때를 말하지 않았어요.'}</p>
      </div>
      <div className="answer">
        <div className="box" ref={note} tabIndex={0} role="group" aria-label="표시한 답변"><Marked parts={result.parts} /></div>
        {result.sample && source}
      </div>
      <div className="results">
        <ol className="rank family">
          {result.found.map(({ phone: p, until: u }) => (
            <li key={p.slug}><div>
              <h3>{p.name}<b className={u.status === 'ended' || u.status === 'soon' ? 'late' : undefined}>{u.status === 'ended' ? '끝났어요' : !u.end ? '받는 중' : u.monthsLeft < 1 ? '한 달 안' : span(u.monthsLeft).replace('약 ', '')}</b></h3>
              <span className="bar" aria-hidden="true"><i className={u.monthsLeft < 12 ? 'short' : undefined} style={{ width: `${(u.monthsLeft / longest) * 100}%` }} /></span>
              <p className="src"><a href={`/phone/${p.slug}`}>자세히 보기</a><span>{u.end ? `${yearMonth(u.end)}${u.status === 'ended' ? '에 끝남' : u.estimated ? ' 넘게' : '쯤까지'}` : `${yearMonth(p.release)} 출시`}</span></p>
            </div></li>
          ))}
        </ol>
        {result.unknown.length > 0 && <p className="src">{result.unknown.join(', ')}: 끝나는 때를 아직 모르는 폰이에요.</p>}
        <div className="back">
          <h3>{ended ? 'AI에게 이렇게 되물어 보세요' : '더 오래 쓸 폰을 찾는다면'}</h3>
          <blockquote>{result.ask}</blockquote>
          <button type="button" onClick={copy}>되물을 말 복사하기</button>
          <p role="status">{said}</p>
          <button type="button" className="quiet" onClick={() => { setResult(null); setText(''); setSaid(''); }}>다른 답변 확인하기</button>
        </div>
      </div>
    </section>
  );
}
