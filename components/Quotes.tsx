import { links } from '@/lib/genrank';
import { checkAnswer } from '@/lib/check';
import type { EndedPhone } from '@/lib/ended';
import Marked from './Marked';
import { weekLabel } from './WeekFinding';

/** AI가 이미 끝난 폰을 두고 실제로 한 말 */
export default function Quotes({ phone, seen, question = true, max = Infinity }: Pick<EndedPhone, 'phone' | 'seen'> & { question?: boolean; max?: number }) {
  const all = seen.toReversed().flatMap((s) => s.says.map((say) => ({ ...say, week: s.week, question: s.question })));
  return (
    <ul className="seen">
      {all.slice(0, max).map((s) => (
        <li key={s.week + s.question.slug + s.model}>
          <blockquote><Marked only={phone.slug} parts={checkAnswer(s.line, s.week).parts} /></blockquote>
          <p className="src"><b>{s.model}</b>{s.aside && ', 곁들여 한 말'}. {weekLabel(s.week)}{question && <>. 질문: <a href={links.question(s.question.slug)}>{s.question.text}</a></>}</p>
        </li>
      ))}
    </ul>
  );
}
