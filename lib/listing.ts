import { plain, scanPhones } from './scan.ts';

// 28만, 28.5만원, 280,000원, 280000. 이어진 숫자(전화번호 등)의 일부는 읽지 않는다.
const VALUE = /(?<![\d.,-])(?:(\d{1,3}(?:\.\d)?)\s?만|(\d{1,3}(?:,\d{3})+|\d{5,7})(?=\s?원|\s|$))(?![\d-])/g;
const OTHER_BEFORE = /(?:출고가|정가|새\s?(?:제품|상품|폰)|구매가|구입가|택배비?|배송비?|할인|(?:네고|에눌)(?!\s?(?:없|불가|안|x))|케이스|수리비?|보다|월)[^\n\d]{0,8}$/;
const OTHER_AFTER = /^\s?원?\s?(?:할인|깎|빼|이상|mah)/i;

/** 중고 판매글에서 폰과 파는 값을 찾는다. 찾지 못한 것은 비워 둔다. */
export function readListing(raw: string): { phone?: string; name?: string; won?: number } {
  const text = plain(raw);
  // 판매글은 "S23 울트라 팝니다"처럼 갤럭시를 자주 빼고 적는다.
  const spot = scanPhones(text).spots[0] ?? scanPhones(`갤럭시\n${text}`).spots[0];
  const m = [...text.matchAll(VALUE)].find((v) => (Number(v[1]) >= 3 || !v[1]) && !OTHER_BEFORE.test(text.slice(0, v.index)) && !OTHER_AFTER.test(text.slice(v.index + v[0].length)));
  const won = m && (m[1] ? Math.round(Number(m[1]) * 10000) : Number(m[2].replace(/,/g, '')));
  return { phone: spot?.phone.slug, name: spot?.phone.name, won: won && won >= 30000 && won < 10_000_000 ? won : undefined };
}
