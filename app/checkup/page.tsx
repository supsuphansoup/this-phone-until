import type { Metadata } from 'next';
import CheckupPanel from '@/components/CheckupPanel';

export const metadata: Metadata = {
  title: '바꾸기 전에, 내 폰 1분 점검',
  description: '폰을 탁자에 내려놓으면 제 소리를 제가 듣고 제 떨림을 제가 느낍니다. 집어 들면 더 쓸지, 고칠지, 바꿀지 답합니다. 설치와 가입이 없습니다.',
  alternates: { canonical: '/checkup' },
};

export default function CheckupPage() {
  return <CheckupPanel path="/checkup" />;
}
