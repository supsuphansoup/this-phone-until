import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'AI가 알려 준 폰인데, 보안 업데이트는 이미 끝난 폰이 있습니다.';
export default function Image() {
  return ogImage({ title: 'AI가 알려 준 폰인데,', big: '이미 끝난 폰', line: '보안 업데이트가 끝난 폰이 답변에 나왔어요', red: true });
}
