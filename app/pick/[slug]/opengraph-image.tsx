import { getWeek } from '@/lib/genrank';
import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'AI가 추천한 폰을 남은 기간으로 견주기';
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = (await getWeek())?.questions.find((x) => x.slug === slug);
  return ogImage({ title: q?.text ?? 'AI가 추천한 폰', big: '얼마나 남았나', line: q ? `추천된 폰 ${q.picks.length}종을 오래 남은 순서로 봐요` : '추천된 폰을 오래 남은 순서로 봐요' });
}
