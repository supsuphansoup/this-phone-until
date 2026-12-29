import { findPhone } from '@/lib/phones';
import { siteUrl } from '@/lib/site';
import { todayKst, untilOf, yearMonth } from '@/lib/until';

/** 끝나기 석 달 전 하루짜리 일정(.ics). 석 달이 안 남았으면 내일로 잡는다. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const phone = findPhone((await params).slug);
  const u = phone && untilOf(phone);
  if (!phone || !u?.end || u.estimated || u.status === 'ended') return new Response('담을 날짜가 없는 기종입니다.', { status: 404 });
  const iso = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '');
  const [y, m, d] = u.end.split('-').map(Number);
  const tomorrow = new Date(Date.parse(todayKst()) + 86400_000);
  const early = new Date(Date.UTC(y, m - 4, Math.min(d, 28)));
  const day = early > tomorrow ? early : tomorrow;
  const next = new Date(day.getTime() + 86400_000);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//this-phone-until//KO', 'BEGIN:VEVENT',
    `UID:${phone.slug}@this-phone-until`, `DTSTAMP:${iso(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${iso(day)}`, `DTEND;VALUE=DATE:${iso(next)}`,
    `SUMMARY:${phone.name} 바꿀 때 살펴보기`,
    `DESCRIPTION:${yearMonth(u.end)}쯤 보안 업데이트가 끝날 것으로 보입니다.`,
    `URL:${siteUrl}/phone/${phone.slug}`, 'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${phone.slug}.ics"` } });
}
