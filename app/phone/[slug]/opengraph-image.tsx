import { ogImage, ogSize } from '@/lib/og';
import { findPhone } from '@/lib/phones';
import { artOf } from '@/lib/rows';
import { left, stamp, untilOf } from '@/lib/until';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '이 폰의 보안 업데이트가 끝나는 때';
export const revalidate = 86400;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const phone = findPhone((await params).slug);
  if (!phone) return new Response(null, { status: 404 });
  const u = untilOf(phone);
  const ended = u.status === 'ended';
  return ogImage({
    title: phone.name, art: artOf(phone), red: u.status === 'ended' || u.status === 'soon',
    big: u.end ? stamp(u.end) : ended ? '이미 끝남' : '지원 중',
    line: ended ? '보안 업데이트가 끝났어요' : u.estimated ? '적어도 이때까지는 받을 것 같아요' : u.monthsLeft ? `보안 업데이트가 ${left(u.monthsLeft)} 남았어요` : '아직 보안 업데이트를 받고 있어요',
  });
}
