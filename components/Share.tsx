'use client';
import { useState } from 'react';

/** 폰의 보내기 창을 열고, 없으면(카카오톡 안 등) 링크를 복사한다. */
export default function Share({ path, text, label, main = false }: { path: string; text: string; label: string; main?: boolean }) {
  const [said, setSaid] = useState('');
  async function send() {
    const url = location.origin + path;
    if (navigator.share) {
      try { await navigator.share({ text, url }); return; }
      catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setSaid('복사했어요. 대화방에 붙여 넣으세요.');
    } catch {
      setSaid(`이 주소를 보내 주세요: ${url}`);
    }
  }
  return (
    <div className="share">
      <button type="button" className={main ? undefined : 'quiet'} onClick={send}>{label}</button>
      <p role="status">{said}</p>
    </div>
  );
}
