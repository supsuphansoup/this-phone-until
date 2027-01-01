import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import FamilyNote from '@/components/FamilyNote';
import KakaoFinding from '@/components/KakaoFinding';
import PriceFinding from '@/components/PriceFinding';
import Share from '@/components/Share';
import SwapHome from '@/components/SwapHome';
import WeekFinding from '@/components/WeekFinding';
import { phoneByCode } from '@/lib/codes';
import { detect } from '@/lib/detect';

export const metadata: Metadata = {
  title: { absolute: '폰 바꿀까, 더 쓸까? | 이 폰, 언제까지' },
  description: 'AI에게 폰을 물으면 거의 늘 새 폰을 권합니다. 지금 쓰는 폰을 그 폰으로 바꾸면 보안 업데이트를 몇 달 더 받는지, 그 돈을 낼 만한지 알려 드립니다. 갤럭시는 열면 기종을 알아봅니다.',
  alternates: { canonical: '/' },
};

export default async function Home() {
  const { model, iphone } = detect(await headers());
  return (
    <>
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
    </>
  );
}
