'use client';
import { useState, type ReactNode } from 'react';

/** AI에게 건넬 말과 복사 버튼 */
export default function AskCopy({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const [note, setNote] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(text); setNote('복사했어요. AI 대화창에 붙여 넣으세요.'); }
    catch { setNote('복사하지 못했어요. 위의 글을 길게 눌러 복사해 주세요.'); }
  }
  return (
    <div className="back">
      <h3>{title}</h3>
      <blockquote>{text}</blockquote>
      <button type="button" onClick={copy}>물어볼 말 복사하기</button>
      <p role="status">{note}</p>
      {children}
    </div>
  );
}
