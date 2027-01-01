'use client';
import { useEffect, useRef, useState } from 'react';
import { heardTones, toneAt, tones, type Marks } from '@/lib/checkup';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Step = 'idle' | 'mic' | 'running' | 'miss' | 'ask' | 'nomic';

/** 스피커로 소리를 내고 마이크로 듣는다. 녹음하지 않고 크기만 잰다. */
export default function SoundTest({ onDone, kakao }: { onDone: (marks: Marks) => void; kakao: boolean }) {
  const [step, setStep] = useState<Step>('idle');
  const [level, setLevel] = useState([0, 0, 0]);
  const [on, setOn] = useState(-1);
  const tries = useRef(0);
  const stop = useRef(() => {});
  const turn = useRef(0);
  const [denied, setDenied] = useState(false);
  const quit = () => { turn.current += 1; stop.current(); };
  useEffect(() => quit, []);

  async function run() {
    const me = ++turn.current;
    // 건너뛰거나 다시 시작하면 앞서 재던 것은 버린다.
    const gone = () => me !== turn.current;
    setStep('mic'); setLevel([0, 0, 0]);
    const ctx = new AudioContext();
    let stream: MediaStream | null = null;
    stop.current = () => { stream?.getTracks().forEach((t) => t.stop()); if (ctx.state !== 'closed') void ctx.close(); };
    try {
      await ctx.resume();
      try {
        const opening = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        // 앱 안의 브라우저는 답 없이 멈추기도 한다. 20초를 기다리고, 늦게 열린 마이크는 바로 끈다.
        stream = await Promise.race([opening, wait(20000).then(() => null)]);
        if (!stream) void opening.then((s) => s.getTracks().forEach((t) => t.stop()), () => {});
      } catch (e) { /* 마이크를 못 쓰면 소리만 내고 사람에게 묻는다 */ setDenied((e as Error).name === 'NotAllowedError'); }
      if (gone()) return;
      setStep('running');
      const ear = ctx.createAnalyser();
      ear.fftSize = 4096; ear.smoothingTimeConstant = 0;
      if (stream) ctx.createMediaStreamSource(stream).connect(ear);
      const buf = new Float32Array(ear.frequencyBinCount);
      const at = (hz: number) => {
        ear.getFloatFrequencyData(buf);
        return toneAt(buf, Math.round((hz * ear.fftSize) / ctx.sampleRate));
      };
      const quiet = tones.map(() => -120);
      for (let i = 0; i < 10; i++) { await wait(50); tones.forEach((hz, k) => { quiet[k] = Math.max(quiet[k], at(hz).level); }); }
      const loud = tones.map(() => -120), times = tones.map(() => 0);
      // 소리가 늦게 나오는 폰도 있어, 어느 때든 세 소리를 모두 듣는다.
      const listen = async (turns: number) => {
        for (let i = 0; i < turns && !gone(); i++) {
          await wait(50);
          // 잠깐 튄 소리는 세지 않는다.
          tones.forEach((hz, n) => { const now = at(hz); if (now.alone && ++times[n] > 2) loud[n] = Math.max(loud[n], now.level); });
          if (!gone()) setLevel(loud.map((v, n) => Math.max(0, Math.min(1, (v - quiet[n]) / 40))));
        }
      };
      for (const [k, hz] of tones.entries()) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(.8, ctx.currentTime + .03);
        gain.gain.setValueAtTime(.8, ctx.currentTime + .55); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .6);
        osc.connect(gain).connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + .62); setOn(k);
        await listen(17);
        if (gone()) return;
      }
      setOn(-1);
      if (stream && !heardTones(quiet, loud)) await listen(12);
      if (gone()) return;
      if (!stream) { setStep('nomic'); return; }
      if (heardTones(quiet, loud)) { await wait(900); if (!gone()) onDone({ speaker: 'ok', mic: 'ok' }); return; }
      tries.current += 1;
      setStep(tries.current > 1 ? 'ask' : 'miss');
    } catch { if (!gone()) setStep('nomic'); } finally { stream?.getTracks().forEach((t) => t.stop()); if (ctx.state !== 'closed') void ctx.close(); }
  }

  const mic = step === 'nomic' ? 'skip' : 'bad';
  return (
    <>
      <div className="title" aria-live="polite">
        <h1>{step === 'miss' ? <>소리를<br />듣지 못했어요</> : step === 'ask' || step === 'nomic' ? <>방금 소리가<br />들렸나요?</> : <>폰이 낸 소리를<br />폰이 들어요</>}</h1>
        <p>{step === 'miss' ? '음량을 끝까지 올리고, 이어폰을 뺀 뒤 다시 해 보세요.'
          : step === 'ask' ? '마이크가 두 번 다 듣지 못했어요. 들렸다면 마이크를, 안 들렸다면 스피커를 살펴봐야 해요.'
          : step === 'nomic' ? `${kakao ? '카카오톡 안에서는 마이크가 막힐 수 있어서' : denied ? '마이크를 허용하지 않아서' : '이 브라우저에서는 마이크를 쓸 수 없어서'} 대신 여쭤봐요. 안 들렸다면 음량부터 올려 보세요.`
          : '음량을 올리고 눌러 주세요. 마이크를 써도 되는지 물으면 허용해 주세요. 녹음하지 않고 크기만 재요.'}</p>
      </div>
      <div className="ears" aria-hidden="true">{level.map((v, i) => <i key={i} className={on === i ? 'on' : undefined} style={{ '--v': v } as React.CSSProperties} />)}</div>
      <div className="next">
        {step === 'ask' || step === 'nomic' ? <>
          <button type="button" onClick={() => onDone({ speaker: 'ok', mic })}>들렸어요</button>
          <button type="button" className="quiet" onClick={() => onDone({ speaker: 'bad', mic: 'skip' })}>안 들렸어요</button>
          <button type="button" className="quiet" onClick={run}>다시 소리 내기</button>
        </> : <button type="button" disabled={step === 'mic' || step === 'running'} onClick={run}>{step === 'mic' ? '마이크를 여는 중이에요' : step === 'running' ? '듣고 있어요' : step === 'miss' ? '다시 소리 내기' : '소리 내기'}</button>}
        <button type="button" className="plain" onClick={() => { quit(); onDone({ speaker: 'skip', mic: 'skip' }); }}>건너뛰기</button>
      </div>
    </>
  );
}
