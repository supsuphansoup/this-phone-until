import Link from 'next/link';
import type { Phone } from '@/lib/phones';
import type { Until } from '@/lib/until';
import Share from './Share';

/** 남은 기간에 따라 지금 할 일을 하나로 좁힌다. */
export default function NextStep({ phone, until, mine }: { phone: Phone; until: Until; mine: boolean }) {
  const result = <Share path={`/phone/${phone.slug}`} label="이 결과 보내기" text={`${phone.name}, 언제까지 쓸 수 있는지 확인한 결과예요.`} />;
  const invite = (main: boolean) => <Share main={main} path="/my" label="부모님 폰도 확인하기" text="이 링크를 누르면 지금 쓰는 폰을 언제까지 안전하게 쓸 수 있는지 나와요." />;
  const calendar = until.monthsLeft > 3 && !until.estimated && (
    <p><a className="textlink" href={`/phone/${phone.slug}/calendar`}>끝나기 석 달 전 알림을 캘린더에 담기</a></p>
  );
  const keep = phone.kr && <p><a className="textlink" href={`/family#${phone.slug}`}>가족 폰에 담기</a></p>;
  if (until.status === 'ended') return (
    <div className="next">
      <p>폰은 그대로 켜지지만 새로 드러난 보안 구멍은 막아 주지 않아요. 모르는 문자의 링크는 열지 말고, 은행 일은 다른 기기로 보는 편이 안전해요.</p>
      <Link className="btn" href="/pick">갈아탈 폰 비교하기</Link>{result}{keep}
    </div>
  );
  if (until.status === 'soon') return <div className="next"><Link className="btn" href="/pick">갈아탈 폰 비교하기</Link>{mine ? invite(false) : result}{calendar}{keep}</div>;
  return <div className="next">{until.status === 'long' && mine && <p>서둘러 바꾸지 않아도 돼요.</p>}{invite(true)}{result}{calendar}{keep}</div>;
}
