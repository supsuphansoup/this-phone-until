import { useEffect, useState, useSyncExternalStore } from 'react';
import { readMine, subscribeMine } from './mineStore';

type UAData = { getHighEntropyValues(hints: string[]): Promise<{ model?: string }> };

/** 내 폰: 직접 고른 폰, 서버가 알아본 폰, 브라우저에 한 번 더 물어 알아낸 폰 순서 */
export function useMine(found: string | undefined, iphone: boolean, has: (slug: string) => boolean) {
  const saved = useSyncExternalStore(subscribeMine, readMine, () => '');
  const [asked, setAsked] = useState('');
  useEffect(() => {
    if (found || iphone) return;
    (navigator as Navigator & { userAgentData?: UAData }).userAgentData?.getHighEntropyValues(['model'])
      .then(async ({ model }) => { if (model) setAsked(await (await fetch(`/find?as=slug&model=${encodeURIComponent(model)}`)).text()); })
      .catch(() => {});
  }, [found, iphone]);
  return [saved, found, asked].find((s) => s && has(s));
}
