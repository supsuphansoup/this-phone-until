'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { advise, partName, parts, tell, type Mark, type Marks } from '@/lib/checkup';
import { feeOf, feeSource } from '@/lib/battery-fee';
import { josa } from '@/lib/format';
import AskCopy from './AskCopy';
import BatteryBack from './BatteryBack';
import { nowBattery, pct, writeBattery } from './batteryStore';
import { parseKept, readKept, subscribeKept, writeKept } from './checkupStore';
import type { Fact } from './Cost';
import { writeMine } from './mineStore';
import MoveTest from './MoveTest';
import Share from './Share';
import SoundTest from './SoundTest';
import TableTest from './TableTest';
import { useMine } from './useMine';
import WipeTest from './WipeTest';

type Props = { facts: Record<string, Fact>; picks: { slug: string; name: string; price: string; url: string }[]; answers: number; fixed: number; asked: number; power: number; source: { text: string; url: string }; mine?: string; iphone: boolean; outside?: string; path: string; below?: ReactNode; children: ReactNode };
const steps = ['start', 'screen', 'battery', 'table', 'sound', 'motion', 'buzz', 'result'] as const;
type Step = (typeof steps)[number];

const coarse = '(pointer: coarse)';
const watch = (f: () => void) => { const m = matchMedia(coarse); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
const word: Record<Mark, string> = { ok: '멀쩡해요', bad: '이상해요', skip: '못 쟀어요' };
const day = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
const today = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

const repair = { apple: 'https://support.apple.com/ko-kr/iphone/repair', samsung: 'https://www.samsungsvc.co.kr/' };

/** 바꾸기 전에, 폰이 제 화면과 소리와 센서를 스스로 점검한다. */
export default function Checkup({ facts, picks, answers, fixed, asked, power, source, mine: found, iphone, outside, path, below, children }: Props) {
  const slug = useMine(found, iphone, (s) => Boolean(facts[s]));
  const phone = slug ? facts[slug] : undefined;
  const touch = useSyncExternalStore(watch, () => matchMedia(coarse).matches, () => true);
  const last = parseKept(useSyncExternalStore(subscribeKept, readKept, () => ''));
  const [now, setStep] = useState<Step>('start');
  const [marks, setMarks] = useState<Marks>({});
  const [full, setFull] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const buzzable = touch && typeof navigator !== 'undefined' && 'vibrate' in navigator;

  /** 이미 잰 것과 이 기기에서 잴 수 없는 것은 건너뛰고 다음으로 간다. */
  function go(add: Marks) {
    const all: Marks = { ...marks, ...add, ...(!buzzable && { buzz: 'skip' as const }) };
    const over: Partial<Record<Step, unknown>> = { table: !touch || outside, sound: all.speaker, motion: all.motion, buzz: all.buzz };
    const next = steps.slice(steps.indexOf(now) + 1).find((s) => !over[s])!;
    if (next === 'result') show(all); else { setMarks(all); setStep(next); }
  }
  function show(all: Marks) {
    setMarks(all); setStep('result');
    writeKept({ slug, at: today(), marks: all });
  }
  /** 배터리를 답했으면 폰에게 맡겨 둔 것은 지운다. */
  function told(battery: Mark) { if (battery !== 'skip') writeBattery(null); return { battery }; }
  useEffect(() => { if (now !== 'start' && now !== 'screen') { scrollTo(0, 0); top.current?.focus({ preventScroll: true }); } }, [now]);

  // 가장자리를 문지르다 '뒤로 가기'가 걸려도 점검이 꺼지지 않게 한다. 다른 단계에서는 처음으로 돌아간다.
  useEffect(() => {
    if (now === 'start') return;
    const back = () => { if (now === 'screen') history.pushState(null, ''); else setStep('start'); };
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, [now]);
  function begin() {
    history.pushState(null, '');
    // 되는 폰에서는 전체 화면으로 열어 주소창 자리까지 잰다. 안 되면 보이는 만큼만 잰다.
    if (touch) void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {});
    setFull(false); setMarks({}); setStep('screen');
  }
  function wiped(m: Mark) {
    setFull(Boolean(document.fullscreenElement));
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    go({ screen: m });
  }
  const count = `3단계 중 ${Math.min(3, steps.indexOf(now))}`;

  if (now === 'screen') return <WipeTest count={count} onDone={wiped} under={phone?.ended ? [phone.name, '업데이트가 끝난 폰'] : phone?.monthsLeft ? [`${phone.monthsLeft}개월`, `${josa(phone.name, '이', '가')} 업데이트를 더 받아요`] : ['다 지웠어요', '화면은 멀쩡해요']} />;

  if (now === 'start' && below) return <>{first()}{below}</>;
  const inside = now === 'start' ? start() : now === 'sound' ? <SoundTest onDone={go} kakao={Boolean(outside)} /> : now === 'motion' ? <MoveTest onDone={(m) => go({ motion: m })} />
    : now === 'table' ? <TableTest buzzable={buzzable} onDone={go} />
    : now === 'buzz' ? <Buzz onDone={(m) => go({ buzz: m })} /> : now === 'battery' ? <Battery onDone={(m) => go(told(m))} /> : result();
  return <div className={`wrap checkup at-${now}`} ref={top} tabIndex={-1}>{now !== 'start' && now !== 'result' && <p className="src count">{count}</p>}{inside}</div>;

  function past() {
    const before = last && (!last.slug || last.slug === slug) ? last : null;
    const wrong = before && parts.filter((p) => before.marks[p] === 'bad');
    return before && wrong && <p className="note" role="status">지난 점검 {day(before.at)}<span>{wrong.length ? `${wrong.map((p) => partName[p]).join(', ')} 이상` : '이상 없음'}</span></p>;
  }

  function buttons() {
    return (
      <>
        {outside && <>
          <a className="btn" href={outside}>다른 브라우저로 열기</a>
          <p>카카오톡 안에서는 폰이 소리를 듣지 못할 수 있어요. 버튼이 안 되면 화면 아래 더보기에서 ‘다른 브라우저로 열기’를 누르세요.</p>
        </>}
        <button type="button" className={outside ? 'quiet' : undefined} onClick={begin}>{outside ? '여기서 점검하기' : touch ? '1분 점검 시작하기' : '이 컴퓨터에서 미리 해 보기'}</button>
        {!touch && <Share path={path} label="폰으로 링크 보내기" text="이 링크를 폰에서 열면 폰이 스스로 점검해요." />}
      </>
    );
  }

  /** 첫 화면의 맨 위 */
  function first() {
    const mineSlug = phone ? slug! : iphone ? '' : 'galaxy-s25';
    const fee = feeOf(mineSlug);
    const pick = picks.find((p) => p.slug !== mineSlug);
    return (<>
      {last && <div className="wrap"><BatteryBack onResult={(ok) => { history.pushState(null, ''); show({ ...last.marks, ...told(ok ? 'ok' : 'bad') }); }} /></div>}
      <section className="wrap cost first">
        <div className="title">
          <h1><span>새 폰 사기 전에 1분</span>폰 바꿀까,<br />배터리만 갈까?</h1>
          <p><a href={source.url}>AI 답 {answers}편</a> 중 {power > 0 && `${power}편이 배터리를 말했지만, `}갈아서 더 쓰라는 답은 {fixed}편이에요. 탁자에 내려놓으면 이 폰이 제 소리를 {iphone ? '듣고' : '듣고, 제 떨림을 느껴'} 답해요.</p>
        </div>
        <div className="listen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/art/${(phone ? phone.name.startsWith('아이폰') : iphone) ? 'square' : 'row'}.webp`} width={600} height={733} alt="" fetchPriority="high" />
          {/* 폰이 듣는 세 소리. 그림 속 화면의 기울기에 맞춘 좌표 */}
          <svg viewBox="0 0 600 733" aria-hidden="true"><g transform="matrix(2.7898 .1207 -.286 2.9478 426.92 220.43)">{[-20, -4, 12].map((x) => <rect key={x} x={x} y="-14" width="9" height="34" rx="4.5" />)}</g></svg>
          <dl>
            <div><dt>배터리만 갈면</dt><dd>{fee?.text ?? '값 물어보기'}</dd></div>
            {pick && <div><dt>AI 추천 {pick.name.replace('갤럭시 ', '')}</dt><dd>{pick.price}</dd></div>}
          </dl>
        </div>
        <div className="offer one">
          <label>지금 쓰는 폰<select value={slug ?? ''} onChange={(e) => writeMine(e.target.value)}>{children}</select></label>
          {buttons()}
        </div>
        <div className="from src">
          {past()}
          {!phone && !iphone && <p>아직 기종을 몰라서 갤럭시 S25를 예로 들었어요.</p>}
          {phone?.ended && <p>{josa(phone.name, '은', '는')} 보안 업데이트가 끝나서, 배터리만 갈기보다 바꾸는 편이 나아요.</p>}
          <p>{pick && <><a href={pick.url}>{pick.name} 값</a>과 </>}AI 답은 GenRank.com, {source.text}.{power > 0 && <> <Link href="/battery">배터리를 말한 {power}편 보기</Link></>}</p>
          <p>{fee ? <>배터리 값은 <a href={feeSource.table}>삼성전자서비스 챗봇의 {feeSource.day} 안내</a>(공임 포함){fee.exact ? '예요.' : <>에서 확인된 기종들의 범위예요. 내 폰 값은 <a href={feeSource.ask}>챗봇에 물어보세요.</a></>}</> : iphone || phone?.name.startsWith('아이폰') ? <>배터리 값은 <a href={repair.apple}>Apple 지원</a>에서 기종을 고르면 나와요.</> : <>이 폰의 배터리 값은 <a href={feeSource.ask}>삼성전자서비스 챗봇</a>에 물어보세요.</>}</p>
        </div>
      </section>
    </>);
  }

  function start() {
    return (
      <>
        <div className="title">
          <h1>바꾸기 전에<br />이 폰부터 점검하세요</h1>
          <p>탁자에 내려놓으면 폰이 혼자 소리 내고 {iphone ? '들어요' : '듣고, 떨고 느껴요'}. 집어 들면 더 쓸지, 고칠지, 바꿀지 답해요.</p>
        </div>
        {past()}
        <div className="picker"><label>점검할 폰<select value={slug ?? ''} onChange={(e) => writeMine(e.target.value)}>{children}</select></label></div>
        <div className="next">
          {buttons()}
          <p>재는 일은 모두 이 폰 안에서 해요. 소리를 녹음하거나 어디로 보내지 않아요.</p>
        </div>
      </>
    );
  }

  function result() {
    const pick = picks.find((p) => p.slug !== slug);
    const fee = slug ? feeOf(slug) : undefined;
    const { title, text, act } = advise(marks, phone, pick, fee?.text);
    const only = act === 'fix' && marks.battery === 'bad' && parts.every((p) => p === 'battery' || marks[p] !== 'bad');
    const words = tell(marks, phone, pick);
    const apple = phone ? phone.name.startsWith('아이폰') : iphone;
    return (
      <>
        <div className="title">
          <h1>{phone && <span>{phone.name} 점검 결과</span>}{title[0]}<br />{title[1]}</h1>
          <p>{text}</p>
        </div>
        <ul className="marks">{parts.map((p) => <li key={p} className={marks[p] === 'bad' ? 'bad' : marks[p] === 'ok' ? undefined : 'skip'}>{partName[p]}<b>{word[marks[p] ?? 'skip']}</b></li>)}</ul>
        {marks.battery === 'skip' && <BatteryBack onResult={(ok) => show({ ...marks, ...told(ok ? 'ok' : 'bad') })} />}
        <div className="next">
          {act === 'fix' && <a className="btn" href={apple ? repair.apple : only ? feeSource.ask : repair.samsung}>{apple ? 'Apple 지원에서 수리비 보기' : only ? '삼성전자서비스에 배터리 값 물어보기' : '삼성전자서비스에 물어보기'}</a>}
          {act === 'swap' && <Link className="btn" href="/#swap" onClick={() => setStep('start')}>바꿀 폰 견줘 보기</Link>}
          <Share main={act === 'keep'} path="/checkup" label="결과 보내기" text={`${phone ? `${phone.name} ` : '내 폰 '}1분 점검 결과: ${title.join(' ')}. 이 링크를 열면 그 폰도 점검해요.`} />
          <button type="button" className="quiet" onClick={() => setStep('start')}>처음부터 다시 하기</button>
        </div>
        <div className="title why">
          <h2>AI 답 {answers}편 중<br />고쳐 쓰라는 답은 {fixed}편이에요</h2>
          <p>{power > 0 && <><Link href="/battery">배터리를 말한 답이 {power}편</Link>인데도 그래요. </>}지금 쓰는 폰을 물은 답도 {asked}편뿐이에요. AI가 묻지 않으니, 폰 상태를 먼저 알려 주세요.</p>
        </div>
        {words && <AskCopy title="이 점검 결과로 물어보세요" text={words} />}
        <div className="title">
          <p className="src"><a href={source.url}>GenRank.com 폰 추천 답변</a>, {source.text}.{pick && <> 추천 폰 값: <a href={pick.url}>{pick.name} {pick.price}</a>.</>}{fee && <> 배터리 값: <a href={feeSource.table}>삼성전자서비스 챗봇의 {feeSource.day} 안내</a>{!fee.exact && '에서 확인된 기종들의 범위'}.</>}</p>
          <p className="src">눌러 보고 들어 본 결과라 서비스센터의 점검을 대신하지 않아요. {full ? '카메라와 충전 단자는' : '주소창이 있는 맨 위와 카메라, 충전 단자는'} 재지 않아요.</p>
        </div>
      </>
    );
  }
}

/** 배터리는 한 번에 잴 수 없다. 지금 양을 적어 두고 다시 열 때 재거나, 바로 대답을 듣는다. */
function Battery({ onDone }: { onDone: (mark: Mark) => void }) {
  const [now, setNow] = useState<Awaited<ReturnType<typeof nowBattery>>>(null);
  useEffect(() => { void nowBattery().then(setNow); }, []);
  const can = now && !now.charging && now.level >= .2;
  return (
    <>
      <div className="title"><h1>아침에 충전하면<br />저녁까지 가나요?</h1>
        <p>{can ? `지금 ${pct(now.level)}예요. 잘 모르겠으면 폰에게 맡기세요. 한 시간 넘게 쓰고 다시 열면, 얼마나 줄었는지 보고 답해요.` : now?.charging ? '충전하고 있어서 지금은 폰이 잴 수 없어요.' : now ? `지금 ${pct(now.level)}라 재기에는 너무 적어요.` : '이 브라우저는 배터리 양을 알려 주지 않아서 여쭤봐요.'}</p></div>
      <div className="next">
        <button type="button" onClick={() => onDone('ok')}>저녁까지 가요</button>
        <button type="button" className="quiet" onClick={() => onDone('bad')}>그 전에 꺼져요</button>
        {can && <button type="button" className="quiet" onClick={() => { writeBattery({ level: now.level, at: Date.now() }); onDone('skip'); }}>폰에게 맡기기</button>}
        <button type="button" className="plain" onClick={() => onDone('skip')}>잘 모르겠어요</button>
      </div>
    </>
  );
}

/** 두 번에서 네 번 떨리고, 몇 번이었는지 묻는다. */
function Buzz({ onDone }: { onDone: (mark: Mark) => void }) {
  const [times, setTimes] = useState(0);
  const [missed, setMissed] = useState(false);
  function shake() {
    const n = 2 + Math.floor(Math.random() * 3);
    setTimes(n);
    navigator.vibrate(Array.from({ length: n * 2 - 1 }, (_, i) => (i % 2 ? 350 : 250)));
  }
  const answer = (n: number) => { if (n === times) onDone('ok'); else if (missed) onDone('bad'); else { setMissed(true); setTimes(0); } };
  return (
    <>
      <div className="title" aria-live="polite">
        <h1>{times ? <>몇 번<br />떨렸나요?</> : missed ? <>한 번 더<br />떨어 볼게요</> : <>폰이 몇 번 떠는지<br />세어 보세요</>}</h1>
        <p>{missed ? '설정에서 진동을 꺼 두면 떨리지 않아요. 켜고 다시 해 보세요.' : '손에 쥐고 눌러 주세요.'}</p>
      </div>
      <div className="next">
        {times ? <>
          <div className="counts">{[2, 3, 4].map((n) => <button key={n} type="button" className="quiet" onClick={() => answer(n)}>{n}번</button>)}</div>
          <button type="button" className="quiet" onClick={() => answer(0)}>안 떨렸어요</button>
        </> : <button type="button" onClick={shake}>진동 느껴 보기</button>}
        <button type="button" className="plain" onClick={() => onDone('skip')}>건너뛰기</button>
      </div>
    </>
  );
}
