import { plain } from './scan.ts';

/**
 * 갤럭시 폴더2에서 카카오톡이 된다고 말한 문장.
 * 카카오톡은 2026년 4월 13일부터 안드로이드 9 이상이 필요한데, 폴더2는 안드로이드 6으로 나와 9를 받지 못했다.
 */
const FOLDER = /(?:갤럭시|galaxy)\s?(?:폴더|folder)\s?2/i;
const WORKS = /카(?:카오)?톡[^\n.]{0,24}?(?:가능|지원|쓸 수 있|사용할 수 있|무리가 없)/;
const NOT = /(?:불가|안 되|안 돼|어렵|못|않)/;

export function kakaoClaim(raw: string): string | null {
  const rows = plain(raw).split('\n').map((r) => r.replace(/^[-\s]+/, '').trim()).filter(Boolean);
  for (const [i, row] of rows.entries()) {
    if (!FOLDER.test(row)) continue;
    // 폰 이름 줄과 그 아래 설명 네 줄까지. 다른 폰을 다루는 줄이 나오면 멈춘다.
    for (const next of rows.slice(i, i + 5)) {
      if (next !== row && /갤럭시|아이폰|galaxy|iphone|LG/i.test(next)) break;
      const line = next.split(/(?<=[.!?])\s/).find((s) => WORKS.test(s) && !NOT.test(s));
      if (line) return line;
    }
  }
  return null;
}
