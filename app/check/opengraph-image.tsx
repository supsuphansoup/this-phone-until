import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'AI가 추천한 폰, 이미 보안 업데이트가 끝난 폰은 없는지 확인해 보세요.';
export default function Image() {
  return ogImage({ title: 'AI가 추천한 폰,', big: '사도 될까요?', line: '답변을 붙여 넣으면 이미 끝난 폰을 찾아요' });
}
