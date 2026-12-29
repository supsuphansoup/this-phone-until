import { sampleOf } from '@/lib/ended';
import { getRecent, lastSaved, links } from '@/lib/genrank';
import Checker from './Checker';
import { weekLabel } from './WeekFinding';

/** 답변 검사 칸. 해 볼 답변은 최근 4주의 실제 답변에서 고른다. */
export default async function CheckAnswer({ as }: { as?: 'h1' | 'h2' }) {
  // 답이 늦으면 첫 화면을 붙잡지 않고 저장해 둔 주로 보여 준다.
  const weeks = await Promise.race([getRecent(), new Promise<(typeof lastSaved)[]>((done) => setTimeout(done, 1500, [lastSaved]))]);
  const s = sampleOf(weeks);
  return (
    <Checker as={as} sample={s && { text: s.text }} source={s && (
      <p className="src">{s.model}의 실제 답변. 질문: <a href={links.question(s.question.slug)}>{s.question.text}</a>. 출처: GenRank.com, {weekLabel(s.week)}</p>
    )} />
  );
}
