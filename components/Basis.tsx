import type { Phone } from '@/lib/phones';
import { appleShortest, monthsBetween, span, yearMonth, type Until } from '@/lib/until';

/** 날짜가 어디서 나왔는지 */
export default function Basis({ phone, until }: { phone: Phone; until: Until }) {
  const link = phone.page ?? (phone.brand === 'apple' ? 'https://endoflife.date/iphone' : 'https://endoflife.date/samsung-mobile');
  return (
    <section className="wrap block">
      <div className="head"><h2>이 날짜는<br />이렇게 나왔어요</h2></div>
      <div>
      <p>
        {phone.name} 출시는 {yearMonth(phone.release)}이에요.{' '}
        {until.estimated
          ? `애플은 끝나는 날을 미리 정해 알리지 않아요. 2015년부터 나온 아이폰 가운데 업데이트가 끝난 기종은 아무리 짧아도 출시 후 ${span(appleShortest)} 동안 받았어요. 그 기간을 출시한 때에 더해 어림했어요.`
          : phone.page
            ? `삼성이 제품 페이지에 ${yearMonth(phone.end!)} ${Number(phone.end!.slice(8))}일까지 보안 업데이트를 지원한다고 적었어요. 출시부터 ${span(monthsBetween(phone.release, phone.end!))} 동안이에요. 지원 기간은 산 날이 아니라 출시한 때부터 세요.`
          : until.end
            ? `출시부터 ${span(monthsBetween(phone.release, until.end))} 동안 받는 셈이에요. 지원 기간은 산 날이 아니라 출시한 때부터 세요. 실제로는 몇 달 다를 수 있어요.`
            : '정확한 날짜는 공개된 자료에서 찾지 못했어요.'}
      </p>
      <p><a href={link}>{phone.page ? '삼성닷컴에서 보기' : '기종별 날짜 원본 보기'}</a></p>
      </div>
    </section>
  );
}
