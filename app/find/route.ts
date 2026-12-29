import { phoneByCode } from '@/lib/codes';
import { findPhone } from '@/lib/phones';

/** 고르기 양식과 기종 코드를 기종 페이지로 잇는다. */
export function GET(req: Request) {
  const url = new URL(req.url);
  const phone = findPhone(url.searchParams.get('phone') ?? '') ?? phoneByCode(url.searchParams.get('model'));
  return new Response(null, { status: 307, headers: { Location: phone ? `/phone/${phone.slug}` : '/?m=none', 'Cache-Control': 'no-store' } });
}
