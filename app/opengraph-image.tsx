import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '폰 바꿀까, 더 쓸까? AI가 추천한 폰으로 바꾸면 업데이트를 몇 달 더 받는지 알려 드립니다.';
export default function Image() {
  return ogImage({ title: '폰 바꿀까,', big: '더 쓸까?', line: '바꾸면 몇 달을 더 얻는지 나와요' });
}
