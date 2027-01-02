import { plain } from './scan.ts';

const PRAISE = /mAh|오래|넉넉|대용량|긴 |길|든든|충분|최고|강점|장점|우수|뛰어|좋/;
/** 답변이 배터리를 두고 한 말 한 줄. 새 폰의 배터리를 내세운 문장을 먼저 고른다. */
export function batteryLine(raw: string): string | undefined {
  const lines = plain(raw).split(/\n|(?<=[.!?])\s/).map((l) => l.replace(/^[-\s]+|[:\s]+$/g, '')).filter((l) => l.includes('배터리'));
  const line = lines.find((l) => PRAISE.test(l)) ?? lines[0];
  if (!line) return undefined;
  const from = line.length <= 100 ? 0 : Math.max(0, Math.min(line.indexOf('배터리') - 50, line.length - 100));
  return `${from ? '…' : ''}${line.slice(from, from + 100).trim()}${from + 100 < line.length ? '…' : ''}`;
}
