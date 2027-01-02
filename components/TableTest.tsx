'use client';
import { useEffect, useRef, useState } from 'react';
import { felt, poseOf, type Marks, type Sample } from '@/lib/checkup';
import { earOf, hearSelf, openMic, wait } from './ear';

type Asking = { requestPermission?: () => Promise<string> };
type Step = 'idle' | 'mic' | 'down' | 'sound' | 'buzz' | 'lift';
const head: Record<Step, [string, string]> = {
  idle: ['폰을 탁자에', '내려놓으세요'], mic: ['폰을 탁자에', '내려놓으세요'], down: ['이제 탁자에', '내려놓으세요'],
  sound: ['제가 낸 소리를', '제가 듣고 있어요'], buzz: ['제 떨림을', '제가 느끼고 있어요'], lift: ['다 쟀어요', '이제 집어 드세요'],
};

/** 탁자에 내려놓으면 폰이 혼자 소리 내고 듣고, 떨고 느낀다. 집어 들면 끝난다. 못 잰 것은 비워 두어 다음 단계에서 묻는다. */
export default function TableTest({ buzzable, onDone }: { buzzable: boolean; onDone: (marks: Marks) => void }) {
  const [step, setStep] = useState<Step>('idle');
  const [level, setLevel] = useState([0, 0, 0]);
  const [on, setOn] = useState(-1);
  const [got, setGot] = useState<Marks>({});
  const turn = useRef(0);
  const stop = useRef(() => {});
  const quit = () => { turn.current += 1; stop.current(); };
  useEffect(() => quit, []);

  async function run() {
    const me = ++turn.current;
    const gone = () => me !== turn.current;
    const marks: Marks = {};
    const mark = (add: Marks) => { Object.assign(marks, add); setGot({ ...marks }); };
    const ctx = new AudioContext();
    let stream: MediaStream | null = null;
    let g: { x: number; y: number; z: number } | null = null;
    let moved = performance.now();
    const shakes: Sample[] = [];
    const move = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x === null || a.y === null || a.z === null) return;
      const t = performance.now(), now = { x: a.x, y: a.y, z: a.z };
      if (g) shakes.push({ t, v: Math.hypot(now.x - g.x, now.y - g.y, now.z - g.z) });
      g = now;
      if (poseOf(now.x, now.y, now.z) !== 'flat' || (shakes.at(-1)?.v ?? 0) > .6) moved = t;
    };
    stop.current = () => { window.removeEventListener('devicemotion', move); navigator.vibrate?.(0); stream?.getTracks().forEach((t) => t.stop()); if (ctx.state !== 'closed') void ctx.close(); };
    try {
      // 아이폰은 누른 바로 그때 물어야 허락을 받을 수 있다.
      const ask = (window.DeviceMotionEvent as Asking | undefined)?.requestPermission;
      const ready = ctx.resume(), allowed = ask?.call(window.DeviceMotionEvent).catch(() => 'denied');
      setStep('mic');
      await Promise.race([ready, wait(1500)]);
      const may = !allowed || (await allowed) === 'granted';
      ({ stream } = await openMic());
      if (gone()) { stream?.getTracks().forEach((t) => t.stop()); return; }
      if (may) window.addEventListener('devicemotion', move);
      setStep('down');
      for (let i = 0; i < 25 && !g && !gone(); i++) await wait(100);
      // 움직임을 못 읽으면 내려놓은 줄도 모른다. 하나씩 묻는 점검으로 넘긴다.
      if (!gone() && !g) { onDone({}); return; }
      while (!gone() && performance.now() - moved < 800) await wait(100);
      if (gone()) return;

      const ear = earOf(ctx, stream);
      if (stream) {
        setStep('sound');
        if (await hearSelf(ctx, ear, false, gone, setLevel, setOn)) mark({ speaker: 'ok', mic: 'ok' });
        if (gone()) return;
        await wait(500);
      }
      if (buzzable) {
        setStep('buzz'); setLevel([0, 0, 0]);
        const bins = new Float32Array(ear.frequencyBinCount), hz = ctx.sampleRate / ear.fftSize;
        for (let turns = 0; turns < 2 && !marks.buzz && !gone(); turns++) {
          await wait(300);
          // 쉬는 길이를 매번 바꿔, 우연히 흔들린 것을 떨림으로 여기지 않는다.
          const rest = [250, 400, 600].sort(() => Math.random() - .5);
          const from = performance.now() + 250, pulses = [0, 1, 2].map((i) => ({ at: from + i * 350 + (i > 0 ? rest[0] : 0) + (i > 1 ? rest[1] : 0), ms: 350 }));
          const hum: Sample[] = [];
          setTimeout(() => { if (!gone()) navigator.vibrate([350, rest[0], 350, rest[1], 350]); }, 250);
          while (performance.now() < pulses[2].at + 900 && !gone()) {
            await wait(30);
            // 탁자가 함께 울리는 낮은 소리도 떨림의 증거다.
            ear.getFloatFrequencyData(bins);
            const low = bins.slice(Math.round(110 / hz), Math.round(360 / hz)).reduce((a, b) => Math.max(a, b), -120);
            hum.push({ t: performance.now(), v: 10 ** (low / 20) });
            const v = Math.min(1, Math.max(0, ...shakes.slice(-4).map((s) => s.v)) / 1.5);
            if (!gone()) setLevel([v, v, v]);
          }
          if (felt(shakes, pulses, .06) || (stream && felt(hum, pulses, .0003))) mark({ buzz: 'ok' });
        }
        if (gone()) return;
      }
      setStep('lift'); setLevel([0, 0, 0]);
      while (!gone()) {
        const now = g as { x: number; y: number; z: number } | null;
        if (now && Math.abs(now.z) < 8.5 && Math.hypot(now.x, now.y) > 4) { mark({ motion: 'ok' }); break; }
        await wait(60);
      }
      if (!gone()) onDone(marks);
    } catch { if (!gone()) onDone(marks); } finally { if (!gone()) stop.current(); }
  }

  const rows: [string, boolean, boolean][] = [['스피커와 마이크', Boolean(got.speaker), step === 'sound'], ...(buzzable ? [['진동', Boolean(got.buzz), step === 'buzz'] as [string, boolean, boolean]] : []), ['집어 들기', Boolean(got.motion), step === 'lift']];
  const bars = <div className="ears" aria-hidden="true">{level.map((v, i) => <i key={i} className={on === i || v > .3 ? 'on' : undefined} style={{ '--v': v } as React.CSSProperties} />)}</div>;
  const alone = <button type="button" className="plain" onClick={() => { quit(); onDone(got); }}>하나씩 직접 하기</button>;
  const h1 = <h1>{head[step][0]}<br />{head[step][1]}</h1>;
  if (step === 'idle' || step === 'mic') return (
    <>
      <div className="title">
        {h1}
        <p>내려놓으면 10초 동안 혼자 소리 내고 {buzzable ? '듣고, 떨고 느껴요' : '들어요'}. 음량을 올려 주세요. 마이크는 크기만 재고 녹음하지 않아요.</p>
      </div>
      {bars}
      <div className="next">
        <button type="button" disabled={step === 'mic'} onClick={run}>{step === 'mic' ? '마이크를 여는 중이에요' : '내려놓을게요'}</button>
        {alone}
      </div>
    </>
  );
  // 내려놓은 폰은 위에서 내려다본다. 멀리서도 보이게 화면을 다 쓰고, 다 재면 색을 뒤집는다.
  return (
    <div className={step === 'lift' ? 'alone lift' : 'alone'} role="dialog" aria-modal="true" aria-label="폰이 혼자 하는 점검">
      <div aria-live="polite">{h1}<p>{step === 'down' ? '화면이 위로 오게 놓고 손을 떼면 시작해요.' : step === 'lift' ? '집어 들면 답이 나와요.' : '그대로 두세요.'}</p></div>
      {bars}
      <ul>{rows.map(([name, did, doing]) => <li key={name} className={did || doing ? 'did' : undefined}>{name}<span>{did ? '됐어요' : doing ? (step === 'lift' ? '기다려요' : '재고 있어요') : ''}</span></li>)}</ul>
      {alone}
    </div>
  );
}
