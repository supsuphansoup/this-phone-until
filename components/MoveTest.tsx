'use client';
import { useEffect, useRef, useState } from 'react';
import { poseOf, type Mark } from '@/lib/checkup';

type Asking = { requestPermission?: () => Promise<string> };
const poses = [['stand', '세우기'], ['side', '옆으로 눕히기'], ['flat', '바닥에 놓기']] as const;

/** 폰을 세우고, 눕히고, 놓아 보며 움직임 센서를 잰다. 그림 속 물은 늘 수평이다. */
export default function MoveTest({ onDone }: { onDone: (mark: Mark) => void }) {
  const [seen, setSeen] = useState<string[]>([]);
  const [live, setLive] = useState<'idle' | 'on' | 'none'>('idle');
  const water = useRef<SVGGElement>(null);
  const stop = useRef(() => {});
  const got = seen.length === poses.length;
  useEffect(() => () => stop.current(), []);
  useEffect(() => { if (!got) return; stop.current(); const t = setTimeout(() => onDone('ok'), 900); return () => clearTimeout(t); }, [got, onDone]);

  async function start() {
    const ask = (window.DeviceMotionEvent as Asking | undefined)?.requestPermission;
    if (ask && (await ask.call(window.DeviceMotionEvent).catch(() => 'denied')) !== 'granted') { setLive('none'); return; }
    let heard = false;
    // 사파리는 중력의 부호를 거꾸로 알려 준다.
    const sign = /iPhone|iPad/.test(navigator.userAgent) ? -1 : 1;
    const move = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x === null || g.y === null || g.z === null) return;
      heard = true;
      // 눕혀서 화면이 따라 돌아갔으면 돌아간 만큼 뺀다.
      if (Math.hypot(g.x, g.y) > 2) water.current?.setAttribute('transform', `rotate(${(Math.atan2(sign * g.x, sign * g.y) * 180) / Math.PI - (screen.orientation?.angle ?? 0)} 60 110)`);
      const pose = poseOf(g.x, g.y, g.z);
      if (pose) setSeen((s) => (s.includes(pose) ? s : [...s, pose]));
    };
    window.addEventListener('devicemotion', move);
    const t = setTimeout(() => { if (!heard) setLive('none'); }, 2500);
    stop.current = () => { clearTimeout(t); window.removeEventListener('devicemotion', move); };
    setLive('on');
  }

  return (
    <>
      <div className="title" aria-live="polite">
        <h1>{live === 'none' ? <>움직임을<br />읽지 못했어요</> : <>폰을 천천히<br />움직여 보세요</>}</h1>
        <p>{live === 'none' ? '이 브라우저가 움직임을 알려 주지 않아요. 크롬이나 삼성 인터넷에서 열면 잴 수 있어요.' : '세웠다가, 옆으로 눕혔다가, 바닥에 놓으면 돼요. 그림 속 물이 따라 움직여요.'}</p>
      </div>
      <svg className="level" viewBox="0 0 120 220" aria-hidden="true">
        <clipPath id="glass"><rect x="6" y="6" width="108" height="208" rx="16" /></clipPath>
        <rect x="3" y="3" width="114" height="214" rx="19" fill="#fff" stroke="#17191c" strokeWidth="4" />
        <g clipPath="url(#glass)"><g ref={water}><rect x="-200" y="110" width="520" height="400" fill="#c9ccd0" /></g></g>
      </svg>
      {live === 'on' && <ul className="poses">{poses.map(([k, name]) => <li key={k} className={seen.includes(k) ? 'did' : undefined}>{name}{seen.includes(k) && <span>됐어요</span>}</li>)}</ul>}
      <div className="next">
        {live === 'idle' && <button type="button" onClick={start}>움직임 재기</button>}
        {live === 'on' && !got && <button type="button" className="quiet" onClick={() => onDone('bad')}>움직여도 안 돼요</button>}
        <button type="button" className={live === 'none' ? undefined : 'plain'} onClick={() => onDone('skip')}>건너뛰기</button>
      </div>
    </>
  );
}
