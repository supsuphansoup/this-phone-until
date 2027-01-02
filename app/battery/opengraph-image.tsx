import { ogImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = '새 폰을 사기 전에, 배터리만 가는 값을 보세요.';
export default function Image() {
  return ogImage({ title: '새 폰 말고', big: '배터리만 갈까?', line: '갤럭시 배터리 값과 남은 업데이트 기간' });
}
