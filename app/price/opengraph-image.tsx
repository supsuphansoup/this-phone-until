import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '30만 원 중고폰, 한 달에 얼마일까요? 보안 업데이트가 남은 달로 나눠 봅니다.';
export default function Image() {
  return ogImage({ title: '30만 원 중고폰,', big: '한 달에?', line: '업데이트가 남은 달로 값을 나눠 봐요' });
}
