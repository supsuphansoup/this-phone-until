import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import savedWeeks from '../data/weeks.json' with { type: 'json' };
import { recentWeeks } from './ended.ts';
import { shape, type Question, type RawResult, type Week } from './shape.ts';

export type { Question, Week } from './shape.ts';

const API = 'https://www.genrank.com/api/v2';
const SITE = 'https://www.genrank.com/ko-kr';
const CATEGORY = 'products-electronics-phones';

export const links = {
  category: `${SITE}/c/${CATEGORY}`,
  question: (slug: string) => `${SITE}/q/${encodeURIComponent(slug)}`,
  entity: (slug: string) => `${SITE}/e/${encodeURIComponent(slug)}`,
};

// 끝난 주의 답변은 바뀌지 않으므로 저장해 두고 쓴다(npm run weeks). API는 새 주가 나왔을 때만 읽는다.
const saved = savedWeeks as Week[];
export const lastSaved = saved.at(-1)!;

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

const EMPTY = 'GenRank.com 답변이 비어 있습니다';
const MONTH = 60 * 60 * 24 * 30;

// 측정 주를 열쇠로 저장한다. 새 주가 끝나면 열쇠가 바뀌어 다시 읽는다.
const readLatest = unstable_cache(async (week: string): Promise<Week> => {
  const list = await call<{ questions: { slug: string; text: string; status: string }[] }>(
    `/categories/${CATEGORY}/questions?language=ko`, 0);
  const slugs = list.questions.filter((q) => q.status === 'active' && !q.text.includes('태블릿')).map((q) => q.slug);
  const { results } = await call<{ results: RawResult[] }>(
    `/questions/results?language=ko&slugs=${slugs.map(encodeURIComponent).join(',')}`, 0);
  if (!results.length) throw new Error(EMPTY);
  return { week: results[0].week_start ?? week, questions: results.map(shape) };
}, ['week-latest'], { revalidate: MONTH });

const readPast = unstable_cache(async (week: string, slugs: string[]): Promise<Week> => {
  const results = await Promise.all(slugs.map((s) =>
    call<RawResult>(`/questions/${encodeURIComponent(s)}/results?language=ko&week=${week}`, 0)));
  return { week, questions: results.map(shape) };
}, ['week-past'], { revalidate: MONTH });

// 한꺼번에 들어온 요청은 한 번의 호출을 나눠 쓰고, 실패하면 5분 동안 다시 부르지 않는다(키 한도: 분당 10회, 하루 100회).
const reading = new Map<string, Promise<Week>>();
let failedAt = 0;
let failedFor: 'empty' | 'error' = 'error';
function once(key: string, read: () => Promise<Week>) {
  if (Date.now() - failedAt < 5 * 60_000) return Promise.reject(new Error('GenRank.com을 잠시 쉬었다 다시 읽습니다'));
  const now = reading.get(key) ?? read().finally(() => reading.delete(key));
  reading.set(key, now);
  return now;
}
const failed = (e: unknown) => {
  if (Date.now() - failedAt >= 5 * 60_000) {
    failedAt = Date.now();
    // 쉬는 5분 동안에도 처음 실패한 까닭을 알려 준다.
    failedFor = e instanceof Error && e.message === EMPTY ? 'empty' : 'error';
  }
  console.error('[genrank]', e instanceof Error ? e.message : e);
};

const read = cache(async (): Promise<{ week: Week; trouble?: 'empty' | 'error' }> => {
  try {
    return { week: await once('latest', async () => {
      const { runs } = await call<{ runs: { week_start: string; status: string }[] }>('/runs?language=ko', 60 * 60 * 6);
      const done = runs.filter((r) => r.status === 'completed').map((r) => r.week_start).sort().at(-1);
      return !done || done <= lastSaved.week ? lastSaved : readLatest(done);
    }) };
  } catch (e) {
    failed(e);
    return { week: lastSaved, trouble: failedFor };
  }
});

/** 가장 최근에 측정이 끝난 주의 답변. API를 읽지 못하면 저장해 둔 마지막 주를 쓴다. */
export const getWeek = async () => (await read()).week;
/** 읽지 못했다면 그 까닭. 화면에서 알려 줄 때 쓴다. */
export const getTrouble = async () => (await read()).trouble;

/** 최근 4주의 답변, 오래된 주부터. 저장하지 않은 주만 읽고, 읽지 못한 주는 뺀다. */
export const getRecent = cache(async (): Promise<Week[]> => {
  const latest = await getWeek();
  const slugs = latest.questions.map((q: Question) => q.slug);
  const found = await Promise.all(recentWeeks(latest.week).map((week) =>
    week === latest.week ? latest : saved.find((w) => w.week === week)
      ?? once(week, () => readPast(week, slugs)).catch((e) => { failed(e); return null; })));
  return found.filter((w): w is Week => w !== null);
});

/** 첫 화면용. 1.5초 안에 답이 없으면 화면을 붙잡지 않고 저장해 둔 4주를 준다. 한 화면에서는 한 번만 기다린다. */
export const getSoon = cache(async (): Promise<{ weeks: Week[]; late: boolean }> => {
  const ready = await Promise.race([getRecent(), new Promise<null>((done) => setTimeout(done, 1500, null))]);
  return { weeks: ready ?? saved.slice(-4), late: !ready };
});
