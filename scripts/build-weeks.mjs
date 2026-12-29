// 측정이 끝난 주 가운데 아직 저장하지 않은 주를 읽어 data/weeks.json에 보탠다.
// 실행: npm run weeks   (키 한도가 분당 10회라 7초에 한 번씩 부른다)
import { readFileSync, writeFileSync } from 'node:fs';
import { shape } from '../lib/shape.ts';

const file = new URL('../data/weeks.json', import.meta.url);
const saved = JSON.parse(readFileSync(file, 'utf8'));
const get = async (path) => {
  await new Promise((r) => setTimeout(r, 7000));
  const res = await fetch(`https://www.genrank.com/api/v2${path}`, { headers: { Authorization: `Bearer ${process.env.GENRANK_API_KEY.trim()}` } });
  if (!res.ok) throw new Error(`GenRank.com API ${res.status}: ${path}`);
  return res.json();
};

const { runs } = await get('/runs?language=ko');
const weeks = [...new Set(runs.filter((r) => r.status === 'completed').map((r) => r.week_start))].filter((w) => !saved.some((s) => s.week === w)).sort();
if (weeks.length) {
  const { questions } = await get('/categories/products-electronics-phones/questions?language=ko');
  const slugs = questions.filter((q) => q.status === 'active' && !q.text.includes('태블릿')).map((q) => q.slug);
  for (const week of weeks) {
    const found = [];
    for (const s of slugs) found.push(shape(await get(`/questions/${encodeURIComponent(s)}/results?language=ko&week=${week}`)));
    saved.push({ week, questions: found });
  }
  saved.sort((a, b) => a.week.localeCompare(b.week));
  writeFileSync(file, JSON.stringify(saved, null, 1) + '\n');
}
console.log(`새로 저장한 주: ${weeks.join(', ') || '없음'}`);
