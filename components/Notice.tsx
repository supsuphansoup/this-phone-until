import { getTrouble, lastSaved } from '@/lib/genrank';

export const savedWeek = `${Number(lastSaved.week.slice(5, 7))}월 ${Number(lastSaved.week.slice(8))}일 주`;

/** GenRank.com을 읽지 못했을 때만 나온다. */
export default async function Notice() {
  const trouble = await getTrouble();
  if (!trouble) return null;
  return (
    <p className="wrap notice" role="status">
      {trouble === 'empty' ? 'GenRank.com의 새 측정에 아직 답변이 없어요.' : 'GenRank.com이 지금 답하지 않아요.'} 저장해 둔 {savedWeek} 답변으로 보여 드리고, 5분 뒤에 다시 읽어요.
    </p>
  );
}
