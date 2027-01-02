import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import CheckupPanel from '@/components/CheckupPanel';
import FamilyNote from '@/components/FamilyNote';
import KakaoFinding from '@/components/KakaoFinding';
import PriceFinding from '@/components/PriceFinding';
import Share from '@/components/Share';
import SwapHome from '@/components/SwapHome';
import WeekFinding from '@/components/WeekFinding';
import { phoneByCode } from '@/lib/codes';
import { detect } from '@/lib/detect';

export const metadata: Metadata = {
  title: { absolute: '폰 바꿀까, 배터리만 갈까? | 이 폰, 언제까지' },
  description: '폰을 탁자에 내려놓으면 제 소리를 듣고 제 떨림을 느껴, 더 쓸지, 배터리만 갈지, 바꿀지 답합니다. 내 폰의 배터리 교체 값과 AI가 추천한 폰값, 남은 업데이트 기간을 견줍니다. 설치와 가입이 없습니다.',
  alternates: { canonical: '/' },
};

export default async function Home() {
  const { model, iphone } = detect(await headers());
  return (
    <CheckupPanel path="/" below={<>
      <FamilyNote />
      <SwapHome mine={phoneByCode(model)?.slug} iphone={iphone} />
      <Suspense><PriceFinding /></Suspense>
      <Suspense fallback={<p className="wrap block" role="status">이번 주 AI 답변을 불러오고 있어요.</p>}><KakaoFinding /></Suspense>
      <section className="wrap block">
        <div className="head">
          <h2>부모님 폰은<br />언제까지일까요?</h2>
          <p>링크만 보내세요. 갤럭시로 열면 고르지 않아도 그 폰의 날짜가 나와요.</p>
        </div>
        <div><Share main path="/my" label="부모님께 링크 보내기" text="이 링크를 누르면 지금 쓰는 폰을 언제까지 안전하게 쓸 수 있는지 나와요." /></div>
      </section>
      <Suspense><WeekFinding home /></Suspense>
    </>} />
  );
}
