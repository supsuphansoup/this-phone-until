import { plain, scanPhones } from './scan.ts';

/** AI가 답변에서 말한 폰 값. about은 "30만 원대"처럼 범위로 말한 값이고, won은 그 범위의 가장 낮은 값이다. */
export type Price = { phone: string; model: string; won: number; about: boolean; used: boolean; line: string };

const WON = /(?:(\d{1,3})\s?만(?:\s?(\d)천)?(?:\s?(\d{1,2},?\d{3}|\d{3}))?\s?원?|(\d{1,3}(?:,\d{3})+)\s?원?)(\s?원?\s?대)?/g;
// "출고가보다 50만 원 낮은", "100만 원 이하", "76,000원 더"는 그 폰의 값이 아니다.
const NOT_PRICE_AFTER = /^\s?(?:원\s?)?(?:이상\s?(?:저렴|낮|싸)|이하|미만|아래|안팎|더\s|차이|할인|저렴|~|화소)/;
const NOT_PRICE_BEFORE = /(?:대비|보다|월|할인|차이는?)\s?(?:약\s?)?$/;

/** 문장 하나에 폰이 하나만 나올 때, 그 문장에 적힌 값을 읽는다. */
export function pricesIn(raw: string, model = ''): Price[] {
  const text = plain(raw);
  const { spots } = scanPhones(text);
  const found: Price[] = [];
  // 줄과 문장으로 나눈다. 괄호로 시작하는 문장은 앞 문장의 폰을 말하는 때가 많아 읽지 않는다.
  for (const m of text.matchAll(/[^\n]+?(?:[.!?](?=\s)|$)/gm)) {
    const line = m[0];
    if (/^\s*\(/.test(line)) continue;
    const here = spots.filter((s) => s.at >= m.index && s.at < m.index + line.length);
    if (new Set(here.map((s) => s.phone.slug)).size !== 1) continue;
    const at = here[0].at - m.index;
    const values = [...line.matchAll(WON)].flatMap((v) => {
      if (!/원/.test(v[0]) || NOT_PRICE_AFTER.test(line.slice(v.index + v[0].length)) || NOT_PRICE_BEFORE.test(line.slice(0, v.index))) return [];
      const num = (s?: string) => Number((s ?? '0').replace(/,/g, ''));
      const won = v[4] ? num(v[4]) : num(v[1]) * 10000 + num(v[2]) * 1000 + num(v[3]);
      return won >= 50000 ? [{ won, about: !!v[5], far: Math.abs(v.index - at) }] : [];
    });
    // 정확한 값이 있으면 그중 낮은 값을, 범위뿐이면 폰 이름에 가장 가까운 값을 쓴다.
    const [best] = values.sort((a, b) => Number(a.about) - Number(b.about) || (a.about ? a.far - b.far : a.won - b.won));
    if (best) found.push({ phone: here[0].phone.slug, model, won: best.won, about: best.about, used: /중고|리퍼/.test(line), line: line.replace(/^[-•\s]+|[:\s]+$/g, '') });
  }
  return found;
}
