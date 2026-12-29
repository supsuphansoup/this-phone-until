import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { phoneByName } from './phones.ts';
import { supportTalk, type Talk } from './talk.ts';

const API = 'https://www.genrank.com/api/v2';
const SITE = 'https://www.genrank.com/ko-kr';
const CATEGORY = 'products-electronics-phones';

export const links = {
  category: `${SITE}/c/${CATEGORY}`,
  question: (slug: string) => `${SITE}/q/${encodeURIComponent(slug)}`,
  entity: (slug: string) => `${SITE}/e/${encodeURIComponent(slug)}`,
};

export type Pick = { phone: string; entity: string; models: string[] };
export type Other = { name: string; entity: string };
export type Answer = { model: string; talk: Talk; quote: string };
export type Question = { slug: string; text: string; answers: Answer[]; picks: Pick[]; others: Other[] };
export type Week = { week: string; questions: Question[] };

type RawEntity = { slug: string; name: string };
type RawResult = {
  week_start: string;
  question: { slug: string; text: string };
  models: { model_id: string; name: string }[];
  responses: { model_id: string; status: string; response_text: string | null; entities: RawEntity[] }[];
};

async function call<T>(path: string, revalidate: number): Promise<T> {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key) throw new Error('GENRANK_API_KEY가 없습니다');
  const res = await fetch(API + path, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(8000),
    next: { revalidate },
  });
  if (!res.ok) throw new Error(`GenRank.com API ${res.status}`);
  return res.json() as Promise<T>;
}

export function shape(r: RawResult): Question {
  const nameOf = new Map(r.models.map((m) => [m.model_id, m.name]));
  const picks = new Map<string, Pick>();
  const others = new Map<string, Other>();
  const answers: Answer[] = [];
  for (const a of r.responses) {
    if (a.status !== 'ok') continue;
    const model = nameOf.get(a.model_id) ?? a.model_id;
    answers.push({ model, ...supportTalk(a.response_text ?? '') });
    for (const e of a.entities) {
      const phone = phoneByName(e.name);
      if (!phone) { others.set(e.slug, { name: e.name, entity: e.slug }); continue; }
      const p = picks.get(phone.slug) ?? { phone: phone.slug, entity: e.slug, models: [] };
      if (!p.models.includes(model)) p.models.push(model);
      picks.set(phone.slug, p);
    }
  }
  return { slug: r.question.slug, text: r.question.text, answers, picks: [...picks.values()], others: [...others.values()] };
}

// 답변 원문은 측정 주를 열쇠로 저장한다. 새 주가 끝나면 열쇠가 바뀌어 다시 읽는다.
const readWeek = unstable_cache(
  async (week: string): Promise<{ week: string; results: RawResult[] }> => {
    const list = await call<{ questions: { slug: string; text: string; status: string }[] }>(
      `/categories/${CATEGORY}/questions?language=ko`, 0);
    const slugs = list.questions.filter((q) => q.status === 'active' && !q.text.includes('태블릿')).map((q) => q.slug);
    const { results } = await call<{ results: RawResult[] }>(
      `/questions/results?language=ko&slugs=${slugs.map(encodeURIComponent).join(',')}`, 0);
    return { week: results[0]?.week_start ?? week, results };
  },
  ['week-raw'],
  { revalidate: 60 * 60 * 24 * 7 },
);

// 저장된 답이 없을 때 여러 화면이 한꺼번에 읽어도 API는 한 번만 부른다.
const reading = new Map<string, ReturnType<typeof readWeek>>();
function readOnce(week: string) {
  const now = reading.get(week) ?? readWeek(week).finally(() => reading.delete(week));
  reading.set(week, now);
  return now;
}

/** 이번 주 폰 추천 답변. 읽지 못하면 null을 돌려주고 화면이 그 사실을 알린다. 한 화면에서는 한 번만 읽는다. */
export const getWeek = cache(async (): Promise<Week | null> => {
  try {
    const { runs } = await call<{ runs: { week_start: string; status: string }[] }>('/runs?language=ko', 3600);
    const done = runs.filter((r) => r.status === 'completed').map((r) => r.week_start).sort().at(-1);
    if (!done) return null;
    const { week, results } = await readOnce(done);
    return { week, questions: results.map(shape) };
  } catch (e) {
    console.error('[genrank]', e instanceof Error ? e.message : e);
    return null;
  }
});
