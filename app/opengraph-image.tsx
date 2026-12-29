import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '이 폰, 언제까지. 내 폰 보안 업데이트가 끝나는 때를 알려 드립니다.';
export default function Image() {
  return ogImage({ title: '내 폰 보안 업데이트,', big: '언제까지?', line: '링크를 열면 끝나는 때가 나와요' });
}
