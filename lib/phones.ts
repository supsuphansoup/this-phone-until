import data from '../data/phones.json' with { type: 'json' };

export type Phone = {
  slug: string; name: string; brand: 'samsung' | 'apple';
  kr: boolean; release: string; end: string | null; ended: boolean;
  /** 삼성이 끝나는 날을 적어 둔 제품 페이지 */
  page?: string;
};

export const phones = data.phones as Phone[];
export const dataUpdated: string = data.updated;
const bySlug = new Map(phones.map((p) => [p.slug, p]));

export const findPhone = (slug: string) => bySlug.get(slug);

// 한글·영문·띄어쓰기가 제각각인 이름을 한 모양으로 맞춘다.
const norm = (s: string) =>
  s.toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/삼성전자|삼성|samsung|갤럭시|galaxy|애플|apple/g, ' ')
    .replace(/아이폰/g, 'iphone').replace(/플립/g, 'flip').replace(/폴드/g, 'fold').replace(/폴더/g, 'folder')
    .replace(/울트라/g, 'ultra').replace(/플러스|plus/g, '+').replace(/엣지/g, 'edge').replace(/노트/g, 'note')
    .replace(/프로/g, 'pro').replace(/맥스/g, 'max').replace(/에어/g, 'air').replace(/미니/g, 'mini').replace(/듀오/g, 'duo')
    .replace(/\blte\b/g, ' ')
    .replace(/[^a-z0-9가-힣+]/g, '');
const no5g = (key: string) => key.replace(/5g$/, '');

const byName = new Map<string, Phone>();
const byLoose = new Map<string, Phone>();
for (const p of phones) {
  const key = norm(p.name);
  byName.set(key, p);
  const had = byLoose.get(no5g(key));
  if (!had || (!had.kr && p.kr)) byLoose.set(no5g(key), p);
}

/** AI 답변에 나온 이름으로 찾는다. "갤럭시 A 시리즈"처럼 한 기종이 아니면 undefined. */
export const phoneByName = (name: string) => {
  const key = norm(name);
  // LG 폴더2와 스타일폴더2도 있어서, 갤럭시라고 적지 않은 "폴더2"는 정하지 않는다.
  if (key.startsWith('folder') && !/갤럭시|galaxy|삼성|samsung/i.test(name)) return undefined;
  // A06과 A06 5G는 지원 기간이 다르다. 똑같은 이름이 없을 때만 5G 표기를 무시한다.
  return key ? byName.get(key) ?? byLoose.get(no5g(key)) : undefined;
};
