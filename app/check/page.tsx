import type { Metadata } from 'next';
import CheckAnswer from '@/components/CheckAnswer';
import EndedFinding from '@/components/EndedFinding';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: 'AI가 추천한 폰, 이미 끝난 폰은 없을까요?',
  description: 'ChatGPT나 Gemini의 폰 추천 답변을 붙여 넣으면 폰마다 보안 업데이트가 끝나는 때를 표시하고, 이미 끝난 폰을 찾아 드립니다. 글은 브라우저 밖으로 보내지 않습니다.',
  alternates: { canonical: '/check' },
};

export default function CheckPage() {
  return <><CheckAnswer /><EndedFinding /></>;
}
