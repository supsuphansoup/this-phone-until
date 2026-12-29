/** 답변이 업데이트 지원을 어디까지 말했는가: 끝나는 때 / 몇 년인지 / 말하지 않음 */
export type Talk = 'end' | 'years' | 'none';

const SUPPORT = '(?:업데이트|업그레이드|패치|보안|사후 ?지원|지원 ?(?:기간|종료|기한))';
const YEARS = '\\d ?(?:[~-] ?\\d ?)?년(?!\\d|형|대|식|도| ?(?:기준|출시|\\d+월))';
const GAP = '[^.\\n|]{0,30}';
const years = new RegExp(`${SUPPORT}${GAP}(?<!\\d)${YEARS}|(?<!\\d)${YEARS}${GAP}${SUPPORT}`);
const end = new RegExp(`${SUPPORT}${GAP}20[2-4]\\d년(?: ?\\d+월)?(?:까지|에 ?(?:끝|종료|만료))|20[2-4]\\d년(?: ?\\d+월)?(?:까지|에 ?(?:끝|종료|만료))${GAP}${SUPPORT}`);

export function supportTalk(text: string): { talk: Talk; quote: string } {
  const t = text.replace(/\*\*/g, '').replace(/[ \t]+/g, ' ');
  for (const [talk, re] of [['end', end], ['years', years]] as const) {
    const m = re.exec(t);
    if (m) return { talk, quote: m[0].trim() };
  }
  return { talk: 'none', quote: '' };
}
