/** 삼성전자서비스 챗봇이 2026년 11월 30일에 안내한 배터리 교체 예상 값(공임 포함). 표로 옮긴 글에서 가져왔다. 표에 없는 기종은 비워 둔다. */
export const feeSource = { table: 'https://3line.co.kr/%EA%B0%A4%EB%9F%AD%EC%8B%9C-%EB%B0%B0%ED%84%B0%EB%A6%AC-%EA%B5%90%EC%B2%B4-%EB%B9%84%EC%9A%A9/', ask: 'https://www.samsungsvc.co.kr/consult/chatbot', day: '2026년 11월 30일' };
export const fees: Record<string, number> = {
  'galaxy-s26': 79000, 'galaxy-s26-plus': 79000, 'galaxy-s26-ultra': 95500,
  'galaxy-s25': 76000, 'galaxy-s25-plus': 76000, 'galaxy-s25-ultra': 81000,
  'galaxy-s24': 76000, 'galaxy-s24-plus': 79000, 'galaxy-s24-ultra': 76000,
  'galaxy-s23': 68500, 'galaxy-s23-plus': 76000, 'galaxy-s23-ultra': 79000,
  'galaxy-s22-plus': 79500, 'galaxy-s21-5g': 69500,
  'galaxy-z-fold7': 134000, 'galaxy-z-fold6': 135000, 'galaxy-z-flip7': 146000, 'galaxy-z-flip6': 149000,
  'galaxy-a36-5g': 63000, 'galaxy-a15': 59000, 'galaxy-a32': 69500,
};
export const wonText = (n: number) => `${Math.floor(n / 10000)}만\u00a0${n % 10000 ? (n % 10000).toLocaleString('ko-KR') : ''}원`;
const bars = Object.entries(fees).filter(([s]) => !/-z-/.test(s)).map(([, n]) => n);
const man = (n: number) => Math.floor(n / 10000);
/** 그 기종 값(exact), 없으면 확인된 일반 갤럭시의 범위. 아이폰과 접는 폰은 범위도 말하지 않는다. */
export function feeOf(slug: string): { text: string; exact: boolean } | undefined {
  if (fees[slug]) return { text: wonText(fees[slug]), exact: true };
  return /^galaxy-/.test(slug) && !/-z-|fold/.test(slug) ? { text: `${man(Math.min(...bars))}만~${man(Math.max(...bars))}만 원대`, exact: false } : undefined;
}

export type Level = { level: number; at: number };
/** 하루: 아침 8시부터 밤 10시 */
export const DAY = 14;
type Drain = { kind: 'again' | 'wait' } | { kind: 'done'; hours: number; full: number; ok: boolean };
/** 두 번 잰 배터리로, 가득 채웠을 때 몇 시간 가는지 어림한다. 늘었거나 하루가 지났으면 처음부터, 한 시간이 안 됐거나 5%도 안 줄었으면 더 기다린다. */
export function drain(from: Level, to: Level): Drain {
  const hours = (to.at - from.at) / 3600_000;
  const used = Math.round((from.level - to.level) * 100) / 100;
  if (used < 0 || hours < 0 || hours > 24) return { kind: 'again' };
  if (hours < 1 || used < .05) return { kind: 'wait' };
  const full = hours / used;
  return { kind: 'done', hours, full, ok: full >= DAY };
}
