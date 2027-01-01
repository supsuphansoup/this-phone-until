import type { Metadata } from 'next';
import PriceHome from '@/components/PriceHome';

export const metadata: Metadata = {
  title: '중고폰, 한 달에 얼마?',
  description: '중고폰이나 새 폰의 값을 보안 업데이트가 남은 달로 나눈 한 달 값을 알려 드립니다. 판매글을 붙이면 폰과 값을 읽고, AI가 추천한 폰과 견줘 흥정할 값도 알려 드립니다.',
  alternates: { canonical: '/price' },
};

export default async function PricePage({ searchParams }: { searchParams: Promise<{ phone?: string | string[]; won?: string | string[] }> }) {
  const { phone, won } = await searchParams;
  const price = Number(won);
  const asked = typeof phone === 'string' ? phone : undefined;
  return <PriceHome key={`${asked} ${won}`} phone={asked} won={price > 0 && price < 1e7 ? price : undefined} />;
}
