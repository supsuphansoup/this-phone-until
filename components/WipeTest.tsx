'use client';
import { useEffect, useRef, useState } from 'react';
import { carry, type Mark } from '@/lib/checkup';

/** 까맣게 덮은 화면을 손가락으로 지운다. 안 지워진 칸은 눌리지 않는 곳이다. */
export default function WipeTest({ count, under, onDone }: { count: string; under: [string, string]; onDone: (mark: Mark) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stuck, setStuck] = useState(0);
  const again = useRef(() => {});
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; }, [onDone]);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const font = getComputedStyle(document.body).fontFamily;
    let left = new Set<number>();
    const last = new Map<number, [number, number]>();
    let [w, h, cols, rows, cw, ch] = [0, 0, 1, 1, 1, 1];
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms = 5000) => { clearTimeout(timer); timer = setTimeout(() => setStuck(left.size), ms); };
    const finish = () => { clearTimeout(timer); timer = setTimeout(() => done.current('ok'), 1100); };
    // 전체 화면이 풀리거나 폰이 돌아가 크기가 바뀌면 새 크기로 다시 덮는다. 높이만 바뀌면 지운 곳은 그대로 둔다.
    const cover = () => {
      const box = el.getBoundingClientRect();
      if (!box.width || (box.width === w && box.height === h)) return;
      const old = { w, h, cols, rows };
      [w, h] = [box.width, box.height];
      const dpr = Math.min(devicePixelRatio || 1, 3);
      [cols, rows] = [Math.round(w / 44), Math.round(h / 44)];
      [cw, ch] = [w / cols, h / rows];
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#17191c'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = `700 28px ${font}`;
      ctx.fillText('손가락으로 문질러', w / 2, h / 2 - 30); ctx.fillText('모두 지우세요', w / 2, h / 2 + 8);
      ctx.font = `400 17px ${font}`; ctx.fillStyle = '#c9ccd0';
      ctx.fillText('안 지워지는 곳이 안 눌리는 곳이에요', w / 2, h / 2 + 46);
      ctx.fillText(count, w / 2, 44);

      left = carry(left, old, { w, h, cols, rows });
      for (let i = 0; i < cols * rows; i++) if (!left.has(i)) clear(i % cols, Math.floor(i / cols));
      // 안내를 읽는 동안에는 재촉하지 않는다.
      last.clear(); setStuck(0);
      if (left.size) wait(left.size < cols * rows ? 5000 : 12000); else finish();
    };
    const clear = (c: number, r: number) => ctx.clearRect(c * cw - .5, r * ch - .5, cw + 1, ch + 1);
    const wipe = (x: number, y: number) => {
      const [c, r] = [Math.floor(x / cw), Math.floor(y / ch)];
      if (c < 0 || r < 0 || c >= cols || r >= rows || !left.delete(r * cols + c)) return;
      clear(c, r);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !e.buttons) return;
      e.preventDefault();
      const before = left.size;
      for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
        const [px, py] = last.get(e.pointerId) ?? [p.clientX, p.clientY];
        // 빠르게 문질러도 지나간 길을 빠뜨리지 않는다.
        const n = Math.max(1, Math.ceil(Math.hypot(p.clientX - px, p.clientY - py) / 12));
        for (let i = 1; i <= n; i++) wipe(px + ((p.clientX - px) * i) / n, py + ((p.clientY - py) * i) / n);
        last.set(e.pointerId, [p.clientX, p.clientY]);
      }
      if (left.size === before) return;
      if (left.size) wait(); else finish();
    };
    const up = (e: PointerEvent) => { last.delete(e.pointerId); };
    // 빠르게 문지른 뒤 브라우저가 미끄러지는 중으로 여기면, 다음 화면의 첫 누름이 먹히지 않는다.
    const still = (e: TouchEvent) => e.preventDefault();
    el.addEventListener('touchmove', still, { passive: false });
    el.addEventListener('pointerdown', move); el.addEventListener('pointermove', move);
    for (const t of ['pointerup', 'pointercancel'] as const) el.addEventListener(t, up);
    again.current = () => { setStuck(0); wait(); };
    const size = new ResizeObserver(cover);
    size.observe(el);
    return () => { clearTimeout(timer); size.disconnect(); el.removeEventListener('touchmove', still); el.removeEventListener('pointerdown', move); el.removeEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel'] as const) el.removeEventListener(t, up); };
  }, [count]);

  return (
    <div className="wipe" role="dialog" aria-modal="true" aria-label="화면 터치 점검">
      <p aria-hidden="true"><b>{under[0]}</b><span>{under[1]}</span></p>
      <canvas ref={canvas} />
      {stuck > 0 && (
        <div className="stuck">
          <strong>아직 안 지워진 곳이 있어요</strong>
          <button type="button" autoFocus onClick={() => again.current()}>더 문질러 볼게요</button>
          <button type="button" className="quiet" onClick={() => onDone('bad')}>문질러도 안 지워져요</button>
          <button type="button" className="plain" onClick={() => onDone('skip')}>건너뛰기</button>
        </div>
      )}
    </div>
  );
}
