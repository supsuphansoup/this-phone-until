import { phoneByName, type Phone } from './phones.ts';

/** 마크다운 표시와 주소를 걷어 내고 읽는 글만 남긴다. */
export const plain = (text: string) => text.replace(/\r/g, '')
  .replace(/\[((?:[^[\]]|\[[^[\]]*\])*)\]\([^)]*\)/g, '$1')
  .replace(/https?:\/\/[^\s)]+/g, '').replace(/\s?\[\d+(?:, ?\d+)*\]/g, '')
  .replace(/\*\*|__|`/g, '').replace(/^#+ */gm, '').replace(/^\s*\* +/gm, '- ')
  .replace(/^\s*\|?[\s|:-]*-{3}[\s|:-]*$\n?/gm, '')
  .replace(/^\s*\|(.*)\|\s*$/gm, (_, row: string) => row.split('|').map((c) => c.trim()).filter(Boolean).join(' / '))
  .replace(/\n{3,}/g, '\n\n').trim();

export type Spot = { phone: Phone; at: number; length: number };

// 이름 한 덩어리. 갤럭시를 앞에 달지 않은 "S24, A17"도 답변에 흔해서 함께 찾는다.
const MORE = '(?:\\s?(?:\\+|플러스|plus|울트라|ultra|fe\\b|엣지|edge))?';
const NET = '(?:\\s?(?:5g|lte)\\b)?';
const GALAXY = [
  `(?:z\\s?)?(?:트라이폴드|trifold)`,
  `(?:z\\s?)?(?:폴드|플립|fold|flip)\\s?\\d${MORE}${NET}`,
  `s\\s?\\d{1,2}${MORE}${NET}`,
  `a\\s?\\d{2}s?${NET}`,
  `(?:노트|note)\\s?(?:\\d{1,2}|fe)${MORE}${NET}`,
];
const NAMED = [...GALAXY, `(?:폴더|folder)\\s?2?`, `[fmjc]\\s?\\d{1,2}s?${NET}`, `(?:점프|와이드|버디|퀀텀|jump|wide|buddy|quantum|xcover|엑스커버)\\s?\\d{1,2}`];
const names = new RegExp([
  `(?:갤럭시|galaxy)\\s?(?:${NAMED.join('|')})`,
  `(?:아이폰|iphone)\\s?(?:se\\s?(?:\\d(?:세대)?)?|x[rs]?\\b|에어|air|듀오|duo|\\d{1,2}[esc]?)(?:\\s?(?:프로\\s?맥스|pro\\s?max|프로|pro|플러스|plus|미니|mini|맥스|max|에어|air))?`,
  GALAXY.join('|'),
].join('|'), 'gi');

const OTHER_DEVICE = /(?:탭|tab|워치|watch|버즈|buds|북|book)\s?$/i;
// A20 Pro, A18 칩은 폰이 아니라 애플의 칩이다.
const CHIP = /^\s?(?:프로|pro|바이오닉|bionic|칩|chip|프로세서|ap\b)/i;
const MAX_TOO = /^\s?(?:\/|·|및|와|,|&)\s?(?:프로\s?맥스|pro\s?max)/i;

/** 글에 나온 갤럭시와 아이폰을 나온 순서대로 찾는다. 기종을 하나로 정할 수 없는 이름은 unknown에 담는다. */
export function scanPhones(text: string) {
  const galaxy = text.length < 40 || /갤럭시|galaxy|삼성|samsung/i.test(text);
  const spots: Spot[] = [];
  const unknown = new Map<string, string>();
  for (const m of text.matchAll(names)) {
    const name = m[0].trim();
    const at = m.index;
    const branded = /^(?:갤럭시|galaxy|아이폰|iphone)/i.test(name);
    const before = text.slice(Math.max(0, at - 12), at);
    const after = text.slice(at + m[0].length, at + m[0].length + 12);
    if (!branded && (!galaxy || /[a-z0-9-]$/i.test(before) || OTHER_DEVICE.test(before))) continue;
    if (/^\d/.test(after) || /^\s?시리즈/.test(after)) continue;
    if (!branded && /^a/i.test(name) && CHIP.test(after)) continue;
    if (/^(?:fold|flip)/i.test(name) && /[a-z]\s?$/i.test(before)) continue; // 비보 X Fold 등
    const body = name.replace(/^(?:갤럭시|galaxy)\s?/i, '');
    const full = /^(?:폴드|플립|fold|flip|트라이폴드|trifold)/i.test(body) ? `Z ${body}` : name.replace(/(se)\s?(\d)(?:세대)?$/i, '$1 $2세대');
    const phone = phoneByName(full);
    if (phone) spots.push({ phone, at, length: name.length });
    else if (branded) unknown.set(name.replace(/\s/g, ''), name);
    // "아이폰 18 프로 / 프로 맥스"
    const max = /^(?:아이폰|iphone).*(?:프로|pro)$/i.test(name) && MAX_TOO.test(after) && phoneByName(`${name} max`);
    if (max) spots.push({ phone: max, at, length: name.length });
  }
  return { spots, unknown: [...unknown.values()] };
}

const ASIDE = /(?:과거|예전|이전|지난|구형|옛)\s?(?:모델|기종|제품|폰)/;

/** 답변이 그 폰을 말한 문장과, "과거 모델 중에서는"처럼 곁들인 말인지. text는 plain()을 거친 글 */
export function sayOf(text: string, slug: string): { line: string; aside: boolean } | null {
  const spot = scanPhones(text).spots.find((s) => s.phone.slug === slug);
  if (!spot) return null;
  const start = text.lastIndexOf('\n', spot.at) + 1;
  const row = text.slice(start).split('\n', 1)[0];
  const name = text.slice(spot.at, spot.at + spot.length);
  // 긴 문단은 폰 이름이 든 문장만 남긴다.
  const sentence = (row.split(/(?<=[.!?])\s/).find((s) => s.includes(name)) ?? row).replace(/^[-\s]+|[:\s]+$/g, '');
  const from = sentence.length <= 100 ? 0 : Math.max(0, Math.min(sentence.indexOf(name) - 30, sentence.length - 100));
  const line = `${from ? '…' : ''}${sentence.slice(from, from + 100).trim()}${from + 100 < sentence.length ? '…' : ''}`;
  return { line, aside: ASIDE.test(sentence) };
}
