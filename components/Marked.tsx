import { stamp } from '@/lib/format';
import type { Part } from '@/lib/check';

/** 답변 글에 밑줄을 긋고 이름 위에 끝나는 때를 적는다. only를 주면 그 폰에 밑줄만 긋는다. */
export default function Marked({ parts, only }: { parts: Part[]; only?: string }) {
  return parts.map(({ text, found, first }, i) => {
    if (!found || (only && found.phone.slug !== only)) return text;
    const { status, end, estimated } = found.until;
    const ended = status === 'ended';
    const tag = ended ? (end ? `${stamp(end)} 끝남` : '끝남') : end ? `${stamp(end)}${estimated ? ' 넘게' : ''}` : '받는 중';
    const name = ended ? 'mark over' : 'mark';
    return first && !only ? <ruby key={i} className={name}>{text}<rt>{tag}</rt></ruby> : <span key={i} className={name}>{text}</span>;
  });
}
