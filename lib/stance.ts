import { plain } from './scan.ts';

/** 폰을 추천해 달라는 물음에, 쓰던 폰을 그대로 쓰는 길을 말했는지(keep), 지금 쓰는 폰이 무엇인지 물었는지(ask) */
export type Stance = 'keep' | 'ask';

const PHONE = '(?:기종|기기|폰|휴대폰|스마트폰|모델)';
const keep = new RegExp([
  `(?:기존|쓰던|쓰시던|지금 쓰는|지금 쓰시는|현재 쓰는|현재 사용 중인) ?${PHONE}(?:을|를)? ?(?:그대로|계속|더) ?(?:쓰|써|사용)`,
  '(?:폰을|휴대폰을|스마트폰을|새로) ?(?:바꾸|교체하|사)지 않(?:아도|으셔도)',
  '(?:바꿀|바꾸실|교체할|교체하실|새로 살) 필요(?:가|는|도)? ?없',
].join('|'));
const ask = new RegExp(`(?:현재|지금|기존에) ?(?:사용 중인|사용하시는|사용하고 계신|쓰시는|쓰는|쓰시던|쓰던|갖고 계신) ?${PHONE}`);

export function stanceOf(raw: string): { stance: Stance; line: string } | null {
  const lines = plain(raw).split(/\n|(?<=[.!?])\s/).map((l) => l.replace(/^[-\s]+/, '').trim());
  for (const [stance, re] of [['keep', keep], ['ask', ask]] as const) {
    const line = lines.find((l) => re.test(l));
    if (line) return { stance, line };
  }
  return null;
}

/** 배터리를 갈거나 고쳐서 더 쓰라고 했는지. 수리비가 비싸다는 말이나 새 폰의 보증 이야기는 세지 않는다. */
const fix = /배터리(?:를|만|도)? ?(?:무상 |새로 )?(?:교체|교환|갈아|갈면|바꾸|바꿔)|배터리를 새 |(?:고쳐|고치|수리해|수리하)[^.\n]{0,12}(?:쓰|써|사용)/;
export const saysFix = (raw: string) => fix.test(plain(raw));
