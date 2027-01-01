// 데이터 없이 쓰는 계산과 표기. 브라우저로 가는 화면은 이 파일만 불러온다.
export const parse = (iso: string) => iso.split('-').map(Number);

/** a에서 b까지 가장 가까운 달 수. 지났으면 0 */
export function monthsBetween(a: string, b: string) {
  const [ay, am, ad] = parse(a);
  const [by, bm, bd] = parse(b);
  return Math.max(0, Math.round((by - ay) * 12 + (bm - am) + (bd - ad) / 30.4));
}

export const span = (months: number) => {
  if (months < 1) return '한 달이 안 되게';
  const y = Math.floor(months / 12);
  const m = months % 12;
  return `약 ${[y && `${y}년`, m && `${m}개월`].filter(Boolean).join(' ')}`;
};
/** 문장에 쓰는 남은 기간: 두 달쯤, 4년 8개월쯤 */
export const left = (months: number) => `${['', '한 달', '두 달', '석 달', '넉 달'][months] || span(months).replace('약 ', '')}쯤`;
export const yearMonth = (iso: string) => `${Number(iso.slice(0, 4))}년 ${Number(iso.slice(5, 7))}월`;
export const stamp = (iso: string) => `${iso.slice(0, 4)}.${iso.slice(5, 7)}`;

/** 받침에 맞는 조사: josa('갤럭시 A18', '과', '와') */
export function josa(word: string, closed: string, open: string) {
  const c = word.at(-1)!;
  const batchim = /[가-힣]/.test(c) ? (c.charCodeAt(0) - 0xac00) % 28 > 0 : /(?:[013678lmnbkp]|ng)$/i.test(word);
  return word + (batchim ? closed : open);
}

/** 산 가격을 남은 달로 나눈 값(원), 100원 단위 */
export const perMonth = (won: number, months: number) => Math.round(won / Math.max(1, months) / 100) * 100;

type Priced = { price: number; monthsLeft: number };
/** 두 폰을 한 달 값으로 견준다. better는 덜 드는 쪽(0, 1), flipped는 살 때 싼 쪽이 오히려 더 드는 경우 */
export function compareCost(a: Priced, b: Priced) {
  const [x, y] = [perMonth(a.price, a.monthsLeft), perMonth(b.price, b.monthsLeft)];
  const better = x === y ? null : x < y ? 0 : 1;
  return { months: [x, y], better, gap: Math.abs(x - y), flipped: better !== null && (better === 0 ? a.price > b.price : b.price > a.price) };
}

export type Row = {
  slug: string; name: string; image: string; entityUrl: string; by: number; end: string | null;
  estimated: boolean; ended: boolean; monthsLeft: number; total: number;
};

/** AI 두 곳 이상이 추천한 폰. 둘이 안 되면 모두 */
export function popular(rows: Row[]) {
  const many = rows.filter((r) => r.by > 1);
  return many.length > 1 ? many : rows;
}

/** 처음 견줄 두 폰: 여러 AI가 추천한 폰 중 가장 짧게 남은 폰과 가장 많이 추천된 폰 */
export function pairOf(rows: Row[]): [Row, Row] | null {
  const alive = popular(rows.filter((r) => r.monthsLeft > 0));
  const sure = alive.filter((r) => !r.estimated);
  const pool = sure.length > 1 ? sure : alive;
  const short = pool.at(-1);
  const other = pool.filter((r) => r !== short).sort((a, b) => b.by - a.by || b.monthsLeft - a.monthsLeft)[0];
  return short && other ? [short, other] : null;
}

/** 'S26 FE로', 'S23으로'. ㄹ 받침은 '로'를 쓴다. */
export const toward = (name: string) => (/[178]$/.test(name) ? `${name}로` : josa(name, '으로', '로'));
