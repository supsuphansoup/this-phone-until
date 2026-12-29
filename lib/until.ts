import { monthsBetween, parse } from './format.ts';
import { phones, type Phone } from './phones.ts';

export * from './format.ts';

export type Status = 'long' | 'soon' | 'ended' | 'unknown';
export type Until = {
  status: Status;
  /** 끝나는 달. 애플처럼 정해진 날이 없으면 앞선 기종에서 어림한 달 */
  end: string | null;
  estimated: boolean;
  monthsLeft: number;
};

const addMonths = (iso: string, n: number) => {
  const [y, m, d] = parse(iso);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-${String(Math.min(d, 28)).padStart(2, '0')}`;
};

/** 2015년부터 나온 아이폰 중 지원이 끝난 기종이 가장 짧게 받은 기간(달). 초기 아이폰은 훨씬 짧아 어림에 맞지 않는다. */
export const appleShortest = Math.min(
  ...phones.filter((p) => p.brand === 'apple' && p.ended && p.end && p.release >= '2015').map((p) => monthsBetween(p.release, p.end!)),
);

export const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

export function untilOf(p: Phone, today = todayKst()): Until {
  const estimated = p.brand === 'apple' && !p.end;
  const end = estimated && !p.ended ? addMonths(p.release, appleShortest) : p.end;
  if (p.ended || (end && end <= today && !estimated)) return { status: 'ended', end, estimated: false, monthsLeft: 0 };
  if (!end) return { status: 'unknown', end: null, estimated: false, monthsLeft: 0 };
  const monthsLeft = monthsBetween(today, end);
  return { status: monthsLeft < 12 ? 'soon' : 'long', end, estimated, monthsLeft };
}

/** 가족 폰 화면으로 넘기는 값 */
export function familyPhoneOf(p: Phone) {
  const u = untilOf(p);
  return { slug: p.slug, name: p.name, end: u.end, ended: u.status === 'ended', estimated: u.estimated, monthsLeft: u.monthsLeft };
}
