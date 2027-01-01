// data/phones.json과 data/codes.json을 만든다. 실행: npm run phones
// 끝나는 때: endoflife.date, 기종 코드와 이름: 구글 플레이 지원 기기 목록
import fs from 'node:fs';

const getJson = async (p) => (await (await fetch(`https://endoflife.date/api/v1/products/${p}`)).json()).result.releases;
const [samsung, iphone, csv] = await Promise.all([
  getJson('samsung-mobile'),
  getJson('iphone'),
  fetch('https://storage.googleapis.com/play_public/supported_devices.csv').then((r) => r.arrayBuffer()),
]);

const slugOf = (label) =>
  label.toLowerCase().replace(/\+/g, ' plus').replace(/[()]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ko = (s) =>
  s.replace(/^Galaxy /, '갤럭시 ').replace(/^iPhone /, '아이폰 ')
    .replace(/Folder ?/, '폴더').replace(/Z Flip (?=5G)/, 'Z 플립 ').replace(/Z Flip ?/, 'Z 플립').replace(/^갤럭시 Fold/, '갤럭시 폴드').replace(/Z Fold ?/, 'Z 폴드').replace(/Z TriFold/, 'Z 트라이폴드')
    .replace('Special Edition', ' 스페셜 에디션').replace(/Note ?/, '노트').replace(/Quantum ?/, '퀀텀').replace(/Jump ?/, '점프').replace(/Buddy ?/, '버디').replace(/Wide ?/, '와이드')
    .replace('Ultra', '울트라').replace('Edge', '엣지').replace(/(\d)\+/, '$1 플러스').replace('Plus', '플러스')
    .replace('Pro Max', '프로 맥스').replace('Pro', '프로').replace('XS Max', 'XS 맥스').replace('Mini', '미니').replace('Air', '에어').replace('Duo', '듀오')
    .replace(/\((\d)\w+ generation\)/, '$1세대').replace(/\s+/g, ' ').trim();
const loose = (s) => s.toLowerCase().replace(/\b(5g|lte)\b|galaxy|\s/g, '');

const exact = new Map(samsung.map((r) => [r.label.toLowerCase(), r]));
const byLoose = new Map();
for (const r of samsung) if (!byLoose.has(loose(r.label))) byLoose.set(loose(r.label), r);

const codes = {};
const inKorea = new Set();
for (const line of new TextDecoder('utf-16le').decode(csv).split(/\r?\n/)) {
  const c = line.split('","').map((x) => x.replace(/^"|"$/g, ''));
  if (c[0] !== 'Samsung' || !/^SM-[A-Z]\d{3,4}\w*$/.test(c[3] ?? '')) continue;
  const r = exact.get(c[1].toLowerCase()) ?? byLoose.get(loose(c[1]));
  if (!r) continue;
  codes[c[3]] = slugOf(r.label);
  if (/^SM-[A-Z]\d{3,4}N$/.test(c[3])) inKorea.add(r.label);
}

// 삼성닷컴 제품 페이지에 끝나는 날이 적힌 기종은 그 날을 쓴다.
const official = { 'galaxy-a17': ['2031-09-30', 'https://www.samsung.com/sec/smartphones/galaxy-a17-a175/SM-A175NZAAKOO/'] };

const phones = [
  ...samsung.map((r) => ({ brand: 'samsung', label: r.label, kr: inKorea.has(r.label), r })),
  ...iphone.map((r) => ({ brand: 'apple', label: `iPhone ${r.label}`, kr: r.releaseDate >= '2015', r })),
].map(({ brand, label, kr, r }) => ({
  slug: slugOf(label), name: ko(label), brand, kr, release: r.releaseDate, end: r.eolFrom ?? null, ended: r.isEol,
  ...(official[slugOf(label)] && { end: official[slugOf(label)][0], page: official[slugOf(label)][1] }),
}));

const slugs = new Set(phones.map((p) => p.slug));
if (slugs.size !== phones.length) throw new Error('주소가 겹치는 기종이 있습니다');
fs.writeFileSync('data/phones.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), phones }));
fs.writeFileSync('data/codes.json', JSON.stringify(codes));
console.log('기종', phones.length, '국내', phones.filter((p) => p.kr).length, '코드', Object.keys(codes).length);
