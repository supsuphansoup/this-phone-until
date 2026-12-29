import { left, yearMonth } from './format.ts';
import type { Phone } from './phones.ts';
import { plain, scanPhones } from './scan.ts';
import { supportTalk, type Talk } from './talk.ts';
import { todayKst, untilOf, type Until } from './until.ts';

export type Found = { phone: Phone; until: Until };
/** 글을 폰 이름과 나머지로 나눈 조각. first는 그 폰이 처음 나온 자리 */
export type Part = { text: string; found?: Found; first?: boolean };
export type Check = { parts: Part[]; found: Found[]; unknown: string[]; talk: Talk };

const urgency = ({ until: u }: Found) => (u.status === 'ended' ? -1 : u.end ? u.monthsLeft : Infinity);

/** 붙여넣은 AI 답변에서 폰을 찾아 끝나는 때를 붙인다. 브라우저 안에서만 돈다. */
export function checkAnswer(raw: string, today = todayKst()): Check {
  const text = plain(raw);
  const { spots, unknown } = scanPhones(text);
  const found = new Map<string, Found>();
  const parts: Part[] = [];
  let at = 0;
  for (const s of spots) {
    const first = !found.has(s.phone.slug);
    const f = found.get(s.phone.slug) ?? { phone: s.phone, until: untilOf(s.phone, today) };
    found.set(s.phone.slug, f);
    if (s.at < at) continue;
    if (s.at > at) parts.push({ text: text.slice(at, s.at) });
    at = s.at + s.length;
    parts.push({ text: text.slice(s.at, at), found: f, first });
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return { parts, found: [...found.values()].sort((a, b) => (urgency(a) === urgency(b) ? 0 : urgency(a) - urgency(b))), unknown, talk: supportTalk(text).talk };
}

const endedOf = (c: Check) => c.found.filter((f) => f.until.status === 'ended');

/** 결과를 두 줄로 */
export function verdict(c: Check): [string, string] {
  const n = c.found.length;
  const ended = endedOf(c).length;
  const soon = c.found.filter((f) => f.until.status === 'soon').length;
  if (!n) return ['갤럭시나 아이폰 이름을', '찾지 못했어요'];
  if (n === 1) {
    const { phone, until: u } = c.found[0];
    if (ended) return [`${phone.name},`, '보안 업데이트가 이미 끝났어요'];
    return [`${phone.name},`, !u.end ? '아직 업데이트를 받고 있어요' : u.monthsLeft < 1 ? '한 달도 안 남았어요' : `${u.estimated ? '적어도 ' : ''}${left(u.monthsLeft)} 남았어요`];
  }
  if (ended) return [`폰 ${n}종 중 ${ended === n ? '모두' : `${ended}종은`}`, '업데이트가 이미 끝났어요'];
  if (soon) return [`폰 ${n}종 중 ${soon}종은`, '1년 안에 업데이트가 끝나요'];
  return [`폰 ${n}종 가운데`, '이미 끝난 폰은 없어요'];
}

/** AI에게 그대로 붙여 넣어 되물을 말 */
export function askBack(c: Check) {
  const ended = endedOf(c);
  const names = ended.map((f) => `${f.phone.name.replace(/ \(.*\)$/, '')}(${f.until.end ? `${yearMonth(f.until.end)} 끝` : `${yearMonth(f.phone.release)} 출시`})`).join(', ');
  return `${names ? `추천해 준 폰 중에 보안 업데이트가 이미 끝난 폰이 있어: ${names}. 이 폰은 빼고, ` : ''}보안 업데이트가 3년 넘게 남은 폰으로 다시 추천해 줘. 폰마다 출시한 때와 보안 업데이트가 끝나는 때를 적고, 확인한 출처도 알려 줘.`;
}
