'use client';
import { useEffect } from 'react';

type UAData = { getHighEntropyValues(hints: string[]): Promise<{ model?: string }> };

/** 서버 헤더로 기종이 오지 않은 브라우저에서 한 번 더 물어본다. */
export default function AskModel() {
  useEffect(() => {
    const ua = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
    ua?.getHighEntropyValues(['model'])
      .then(({ model }) => { if (model) location.replace(`/find?model=${encodeURIComponent(model)}`); })
      .catch(() => {});
  }, []);
  return null;
}
