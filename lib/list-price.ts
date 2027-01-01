/** 삼성이 국내에 낸 출고가. 저장 용량이 가장 작은 모델 기준이고, S26 시리즈는 2026년 10월 1일에 오른 값이다. */
const prices: Record<string, [won: number, url: string]> = {
  'galaxy-a17': [319000, 'https://biz.sbs.co.kr/amp/article/20000270677'],
  'galaxy-a18': [425700, 'https://kbmaeil.com/article/20261030500019'],
  'galaxy-a25-5g': [449900, 'https://www.smarttoday.co.kr/ko-kr/articles/41094'],
  'galaxy-a35-5g': [499400, 'https://ceoscoredaily.com/page/view/2024062010012546692'],
  'galaxy-a36-5g': [499400, 'https://biz.newdaily.co.kr/site/data/html/2025/06/11/2025061100044.amp.html'],
  'galaxy-a37-5g': [598400, 'https://www.inews24.com/view/1977522'],
  'galaxy-s24': [1155000, 'https://zdnet.co.kr/view/?no=20240118103530'],
  'galaxy-s26': [1403600, 'https://biz.sbs.co.kr/amp/article/20000337856'],
  'galaxy-s26-plus': [1601600, 'https://biz.sbs.co.kr/amp/article/20000337856'],
  'galaxy-s26-ultra': [1947000, 'https://biz.sbs.co.kr/amp/article/20000337856'],
  'galaxy-s26-fe': [1045000, 'https://www.ddaily.co.kr/page/view/2026090308480840900'],
};
export const listPrice = (slug: string) => { const p = prices[slug]; return p && { won: p[0], url: p[1] }; };

/** 출고가보다 20% 넘게 싸게 말했는지. '20만 원대'처럼 범위로 말했으면 그 범위의 가장 높은 값으로 견준다. */
export function farBelow(said: { won: number; about: boolean }, list: number) {
  const top = said.about ? said.won + (said.won % 100000 ? 9999 : 99999) : said.won;
  return top < list * .8;
}
