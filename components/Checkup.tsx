'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { advise, partName, parts, tell, type Mark, type Marks } from '@/lib/checkup';
import { josa } from '@/lib/format';
import AskCopy from './AskCopy';
import { parseKept, readKept, subscribeKept, writeKept } from './checkupStore';
import type { Fact } from './Cost';
import { writeMine } from './mineStore';
import MoveTest from './MoveTest';
import Share from './Share';
import SoundTest from './SoundTest';
import { useMine } from './useMine';
import WipeTest from './WipeTest';

type Props = { facts: Record<string, Fact>; picks: { slug: string; name: string; price: string; url: string }[]; answers: number; fixed: number; asked: number; source: { text: string; url: string }; mine?: string; iphone: boolean; outside?: string; children: ReactNode };
const steps = ['start', 'screen', 'sound', 'motion', 'buzz', 'battery', 'result'] as const;
type Step = (typeof steps)[number];

const coarse = '(pointer: coarse)';
const watch = (f: () => void) => { const m = matchMedia(coarse); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
const word: Record<Mark, string> = { ok: '멀쩡해요', bad: '이상해요', skip: '못 쟀어요' };
const day = (iso: string) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8, 10))}일`;
const today = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

/** 바꾸기 전에, 폰이 제 화면과 소리와 센서를 스스로 점검한다. */
export default function Checkup({ facts, picks, answers, fixed, asked, source, mine: found, iphone, outside, children }: Props) {
  const slug = useMine(found, iphone, (s) => Boolean(facts[s]));
  const phone = slug ? facts[slug] : undefined;
  const touch = useSyncExternalStore(watch, () => matchMedia(coarse).matches, () => true);
  const last = parseKept(useSyncExternalStore(subscribeKept, readKept, () => ''));
  const [step, setStep] = useState<Step>('start');
  const [marks, setMarks] = useState<Marks>({});
  const [full, setFull] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const buzzable = touch && typeof navigator !== 'undefined' && 'vibrate' in navigator;

  const go = useCallback((add: Marks) => {
    setMarks((m) => ({ ...m, ...add }));
    setStep((s) => steps[steps.indexOf(s) + 1]);
  }, []);
  const moved = useCallback((m: Mark) => go(buzzable ? { motion: m } : { motion: m, buzz: 'skip' }), [go, buzzable]);
  // 진동을 못 쓰는 폰은 그 단계를 건너뛴다.
  const now = step === 'buzz' && !buzzable ? 'battery' : step;
  useEffect(() => { if (now !== 'start' && now !== 'screen') { scrollTo(0, 0); top.current?.focus({ preventScroll: true }); } }, [now]);

  // 가장자리를 문지르다 '뒤로 가기'가 걸려도 점검이 꺼지지 않게 한다. 다른 단계에서는 처음으로 돌아간다.
  useEffect(() => {
    if (step === 'start') return;
    const back = () => { if (step === 'screen') history.pushState(null, ''); else setStep('start'); };
    addEventListener('popstate', back);
    return () => removeEventListener('popstate', back);
  }, [step]);
  function begin() {
    history.pushState(null, '');
    // 되는 폰에서는 전체 화면으로 열어 주소창 자리까지 잰다. 안 되면 보이는 만큼만 잰다.
    if (touch) void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {});
    setFull(false); setMarks({}); setStep('screen');
  }
  const wiped = useCallback((m: Mark) => {
    setFull(Boolean(document.fullscreenElement));
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    go({ screen: m });
  }, [go]);
  const nth = steps.indexOf(now) - (now === 'battery' && !buzzable ? 1 : 0);
  const count = `${buzzable ? 5 : 4}단계 중 ${nth}`;

  function finish(battery: Mark) {
    const all: Marks = { ...marks, battery };
    setMarks(all); setStep('result');
    writeKept({ slug, at: today(), marks: all });
  }

  if (now === 'screen') return <WipeTest count={count} onDone={wiped} under={phone?.ended ? [phone.name, '업데이트가 끝난 폰'] : phone?.monthsLeft ? [`${phone.monthsLeft}개월`, `${josa(phone.name, '이', '가')} 업데이트를 더 받아요`] : ['다 지웠어요', '화면은 멀쩡해요']} />;

  const inside = now === 'start' ? start() : now === 'sound' ? <SoundTest onDone={go} kakao={Boolean(outside)} /> : now === 'motion' ? <MoveTest onDone={moved} />
    : now === 'buzz' ? <Buzz onDone={(m) => go({ buzz: m })} /> : now === 'battery' ? battery() : result();
  return <div className={`wrap checkup at-${now}`} ref={top} tabIndex={-1}>{now !== 'start' && now !== 'result' && <p className="src count">{count}</p>}{inside}</div>;

  function start() {
    const before = last && (!last.slug || last.slug === slug) ? last : null;
    const wrong = before && parts.filter((p) => before.marks[p] === 'bad');
    return (
      <>
        <div className="title">
          <h1>바꾸기 전에<br />이 폰부터 점검하세요</h1>
          <p>화면, 소리, 움직임을 폰이 스스로 재요. 1분이면 더 쓸지, 고칠지, 바꿀지 알려 드려요.</p>
        </div>
        {before && wrong && <p className="note" role="status">지난 점검 {day(before.at)}<span>{wrong.length ? `${wrong.map((p) => partName[p]).join(', ')} 이상` : '이상 없음'}</span></p>}
        <div className="picker"><label>점검할 폰<select value={slug ?? ''} onChange={(e) => writeMine(e.target.value)}>{children}</select></label></div>
        <div className="next">
          {outside && <>
            <a className="btn" href={outside}>다른 브라우저로 열기</a>
            <p>카카오톡 안에서는 폰이 소리를 듣지 못할 수 있어요. 버튼이 안 되면 화면 아래 더보기에서 ‘다른 브라우저로 열기’를 누르세요.</p>
          </>}
          <button type="button" className={outside ? 'quiet' : undefined} onClick={begin}>{outside ? '여기서 점검하기' : touch ? '1분 점검 시작하기' : '이 컴퓨터에서 미리 해 보기'}</button>
          {!touch && <Share path="/checkup" label="폰으로 링크 보내기" text="이 링크를 폰에서 열면 폰이 스스로 점검해요." />}
          <p>재는 일은 모두 이 폰 안에서 해요. 소리를 녹음하거나 어디로 보내지 않아요.</p>
        </div>
      </>
    );
  }

  function battery() {
    return (
      <>
        <div className="title"><h1>아침에 충전하면<br />저녁까지 가나요?</h1><p>배터리가 얼마나 낡았는지는 웹에서 읽을 수 없어서 여쭤봐요.</p></div>
        <div className="next">
          <button type="button" onClick={() => finish('ok')}>저녁까지 가요</button>
          <button type="button" className="quiet" onClick={() => finish('bad')}>그 전에 꺼져요</button>
          <button type="button" className="plain" onClick={() => finish('skip')}>잘 모르겠어요</button>
        </div>
      </>
    );
  }

  function result() {
    const pick = picks.find((p) => p.slug !== slug);
    const { title, text, act } = advise(marks, phone, pick);
    const words = tell(marks, phone, pick);
    const apple = phone ? phone.name.startsWith('아이폰') : iphone;
    return (
      <>
        <div className="title">
          <h1>{phone && <span>{phone.name} 점검 결과</span>}{title[0]}<br />{title[1]}</h1>
          <p>{text}</p>
        </div>
        <ul className="marks">{parts.map((p) => <li key={p} className={marks[p] === 'bad' ? 'bad' : marks[p] === 'ok' ? undefined : 'skip'}>{partName[p]}<b>{word[marks[p] ?? 'skip']}</b></li>)}</ul>
        <div className="next">
          {act === 'fix' && <a className="btn" href={apple ? 'https://support.apple.com/ko-kr/iphone/repair' : 'https://www.samsungsvc.co.kr/'}>{apple ? 'Apple 지원에서 수리비 보기' : '삼성전자서비스에 물어보기'}</a>}
          {act === 'swap' && <Link className="btn" href="/">바꿀 폰 견줘 보기</Link>}
          <Share main={act === 'keep'} path="/checkup" label="결과 보내기" text={`${phone ? `${phone.name} ` : '내 폰 '}1분 점검 결과: ${title.join(' ')}. 이 링크를 열면 그 폰도 점검해요.`} />
          <button type="button" className="quiet" onClick={() => setStep('start')}>처음부터 다시 하기</button>
        </div>
        <div className="title why">
          <h2>AI 답변 {answers}편 중<br />고쳐 쓰라는 답은 {fixed}편이에요</h2>
          <p>지금 쓰는 폰이 무엇인지 물은 답도 {asked}편뿐이었어요. AI가 묻지 않으니, 폰 상태를 먼저 알려 주세요.</p>
        </div>
        {words && <AskCopy title="이 점검 결과로 물어보세요" text={words} />}
        <div className="title">
          <p className="src"><a href={source.url}>GenRank.com 폰 추천 답변</a>, {source.text}.{pick && <> 추천 폰 값: <a href={pick.url}>{pick.name} {pick.price}</a></>}</p>
          <p className="src">눌러 보고 들어 본 결과라 서비스센터의 점검을 대신하지 않아요. {full ? '카메라와 충전 단자는' : '주소창이 있는 맨 위와 카메라, 충전 단자는'} 재지 않아요.</p>
        </div>
      </>
    );
  }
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
