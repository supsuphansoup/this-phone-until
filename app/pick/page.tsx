import type { Metadata } from 'next';
import Featured from '@/components/Featured';
import WeekFinding from '@/components/WeekFinding';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: '갈아탈 폰, 남은 기간으로 견주기',
  description: '이번 주 AI가 추천한 폰에 보안 업데이트가 끝나는 때를 붙였습니다. 효도폰, 가성비폰, 카메라폰 질문별로 봅니다.',
  alternates: { canonical: '/pick' },
};

export default function PickIndex() {
  return (
    <>
      <div className="wrap title"><h1>갈아탈 폰, 얼마나<br />오래 쓸지부터 보세요</h1></div>
      <Featured />
      <WeekFinding />
    </>
  );
}
