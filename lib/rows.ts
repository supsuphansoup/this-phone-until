import type { Row } from './format.ts';
import { links, type Question, type Week } from './genrank.ts';
import { findPhone, type Phone } from './phones.ts';
import { monthsBetween, untilOf } from './until.ts';

/** 폰 그림은 실제 기종이 아니라 카메라 모양만 다른 공통 그림이다. */
export const artOf = (p: Phone) => (p.brand === 'apple' ? 'square' : 'row');
const tints = ['ink', 'silver', 'sage', 'graphite', 'sand'];

/** 한 질문에서 추천된 폰을 오래 남은 순서로 */
export const rowsOf = (q: Question): Row[] =>
  q.picks.map((p) => {
    const f = findPhone(p.phone)!;
    const u = untilOf(f);
    return {
      slug: f.slug, name: f.name, image: artOf(f), entityUrl: links.entity(p.entity), by: p.models.length, end: u.end, estimated: u.estimated,
      ended: u.status === 'ended', monthsLeft: u.monthsLeft, total: u.end ? monthsBetween(f.release, u.end) : 0,
    };
  }).sort((a, b) => b.monthsLeft - a.monthsLeft).map((r, i) => ({ ...r, image: `/art/${r.image}-${tints[i % tints.length]}.webp` }));

export const featured = (week: Week): Question | undefined => week.questions.find((q) => q.text.includes('효도폰')) ?? week.questions[0];
