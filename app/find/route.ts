import { phoneByCode } from '@/lib/codes';
import { findPhone } from '@/lib/phones';

/** 고르기 양식과 기종 코드를 기종 페이지로 잇는다. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const phone = findPhone(url.searchParams.get('phone') ?? '') ?? phoneByCode(url.searchParams.get('model'));
  // 첫 화면은 옮겨 가지 않고 기종만 묻는다.
  if (url.searchParams.get('as') === 'slug') return new Response(phone?.slug ?? '', { headers: { 'Cache-Control': 'no-store' } });
  return new Response(null, { status: 307, headers: { Location: phone ? `/phone/${phone.slug}` : '/my?m=none', 'Cache-Control': 'no-store' } });
}
