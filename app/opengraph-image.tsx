import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '폰 바꿀까, 배터리만 갈까? 폰이 직접 재서 답합니다.';
export default function Image() {
  return ogImage({ title: '폰 바꿀까,', big: '배터리만 갈까?', line: '폰이 1분 만에 직접 재서 답해요' });
}
