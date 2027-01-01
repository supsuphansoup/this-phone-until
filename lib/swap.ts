import { perMonth, span } from './format.ts';

/** 바꾸면 업데이트를 받는 기간이 얼마나 달라지는지. each는 늘어나는 한 달에 드는 값 */
export function swap(mineLeft: number, nextLeft: number, won: number) {
  const gain = nextLeft - mineLeft;
  return { gain, each: gain > 0 && won ? perMonth(won, gain) : null };
}

/** 문장에 넣는 달 수: 두 달, 5개월, 1년 2개월 */
export const spell = (months: number) => ['', '한 달', '두 달', '석 달', '넉 달'][months] || span(months).replace('약 ', '');
