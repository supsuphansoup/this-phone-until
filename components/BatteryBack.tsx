'use client';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { drain } from '@/lib/battery-fee';
import { nowBattery, parseBattery, pct, readBattery, subscribeBattery, writeBattery } from './batteryStore';

type Now = Awaited<ReturnType<typeof nowBattery>>;
const time = (h: number) => (h < 1 ? `${Math.max(1, Math.round(h * 60))}분` : `${Math.round(h)}시간`);

/** 폰에게 맡긴 배터리를, 다시 열었을 때 얼마나 줄었는지 알려 준다. */
export default function BatteryBack({ onResult }: { onResult: (ok: boolean) => void }) {
  const from = parseBattery(useSyncExternalStore(subscribeBattery, readBattery, () => ''));
  const [now, setNow] = useState<Now>(null);
  useEffect(() => {
    const read = () => { if (!document.hidden) void nowBattery().then(setNow); };
    read(); document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, []);
  if (!from || !now) return null;
  const d = now.charging ? { kind: 'again' as const } : drain(from, now);
  const restart = () => { const at = Date.now(); writeBattery({ level: now.level, at }); setNow({ ...now, at }); };
  return (
    <div className="drained" role="status">
      {d.kind === 'done' ? <>
        <p><b>{time(d.hours)} 만에 {pct(from.level)}에서 {pct(now.level)}</b>가득 채우면 {time(d.full)}쯤 가요. {d.ok ? '하루는 버텨요.' : '하루를 못 버텨요.'}</p>
        <button type="button" className="quiet" onClick={() => onResult(d.ok)}>이 결과로 답 보기</button>
        <button type="button" className="plain" onClick={restart}>그 사이 충전했어요</button>
      </> : d.kind === 'wait' ? <p><b>배터리를 재고 있어요, 지금 {pct(now.level)}</b>{time((now.at - from.at) / 3600_000)} 전에는 {pct(from.level)}였어요. 충전하지 말고 쓰다가 다시 열어 주세요.</p>
        : <>
          <p><b>{now.charging ? '충전하고 있어요' : '그 사이 충전했네요'}</b>{now.charging ? '충전기를 뽑고 다시 열면 그때부터 재요.' : `지금 ${pct(now.level)}부터 다시 잴 수 있어요.`}</p>
          {!now.charging && <button type="button" className="quiet" onClick={restart}>지금부터 다시 재기</button>}
        </>}
    </div>
  );
}
