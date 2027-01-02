import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '바꾸기 전에 1분 점검. 탁자에 내려놓으면 폰이 혼자 잽니다.';
export default function Image() {
  return ogImage({ title: '폰 바꾸기 전에', big: '1분 점검', line: '탁자에 내려놓으면 폰이 혼자 재요' });
}
