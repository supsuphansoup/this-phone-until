import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '바꾸기 전에 1분 점검. 폰이 스스로 화면, 소리, 센서를 잽니다.';
export default function Image() {
  return ogImage({ title: '폰 바꾸기 전에', big: '1분 점검', line: '폰이 스스로 화면, 소리, 센서를 재요' });
}
