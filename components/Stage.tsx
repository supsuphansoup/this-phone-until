'use client';
import { useEffect, useRef, useState } from 'react';

/** 폰이 돌아 나와 앞면이 보이면 화면에 날짜가 켜진다. 움직임을 줄인 기기에서는 멈춘 그림을 쓴다. */
export default function Stage({ art, off, text, note }: { art: string; off: boolean; text: string; note?: string }) {
  const img = useRef<HTMLImageElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => { if (img.current?.complete) setShown(true); }, []);
  const file = `/art/${art}${off ? 'off' : ''}`;
  return (
    <div className={`stage${off ? ' off' : ''}${shown ? ' shown' : ''}`} aria-hidden="true">
      <picture>
        <source media="(prefers-reduced-motion: no-preference)" srcSet={`${file}-turn.webp`} />
        <img ref={img} src={`${file}.webp`} width={600} height={733} alt="" fetchPriority="high" onLoad={() => setShown(true)} />
      </picture>
      {/* 그림 속 화면의 기울기에 맞춘 좌표. 원점은 화면 위쪽 1/4 */}
      <svg viewBox="0 0 600 733">
        <g transform="matrix(2.7898 .1207 -.286 2.9478 426.92 220.43)">
          <text y="4" fontSize={/\d/.test(text) ? 22.5 : 19}>{text}</text>
          {note && <text y="17" fontSize="9">{note}</text>}
        </g>
      </svg>
    </div>
  );
}
