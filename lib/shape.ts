import { batteryLine } from './battery.ts';
import { phoneByName } from './phones.ts';
import { kakaoClaim } from './kakao.ts';
import { pricesIn, type Price } from './price.ts';
import { plain, sayOf } from './scan.ts';
import { saysFix, stanceOf, type Stance } from './stance.ts';
import { supportTalk, type Talk } from './talk.ts';
import { untilOf } from './until.ts';

export type Say = { model: string; line: string; aside: boolean };
/** says는 답변을 받은 주에 이미 지원이 끝난 폰에만 남긴다. */
export type Pick = { phone: string; entity: string; models: string[]; says?: Say[] };
export type Other = { name: string; entity: string };
export type Answer = { model: string; talk: Talk; quote: string; stance?: Stance; line?: string; fix?: true; battery?: string };
/** sample은 끝난 폰이 가장 많이 나온 답변의 원문. 답변 검사를 바로 해 볼 때 쓴다. */
export type Question = { slug: string; text: string; answers: Answer[]; picks: Pick[]; others: Other[]; prices?: Price[]; kakao?: { model: string; line: string }[]; sample?: { model: string; text: string; ended: number } };
export type Week = { week: string; questions: Question[] };

type RawEntity = { slug: string; name: string };
export type RawResult = {
  week_start: string;
  question: { slug: string; text: string };
  models: { model_id: string; name: string }[];
  responses: { model_id: string; status: string; response_text: string | null; entities: RawEntity[] }[];
};

/** 답변 원문에서 화면에 쓰는 것만 남긴다. */
export function shape(r: RawResult): Question {
  const nameOf = new Map(r.models.map((m) => [m.model_id, m.name]));
  const picks = new Map<string, Pick>();
  const others = new Map<string, Other>();
  const answers: Answer[] = [];
  const prices: Price[] = [];
  const kakao: { model: string; line: string }[] = [];
  let sample: Question['sample'];
  for (const a of r.responses) {
    if (a.status !== 'ok') continue;
    const model = nameOf.get(a.model_id) ?? a.model_id;
    const battery = batteryLine(a.response_text ?? '');
    answers.push({ model, ...supportTalk(a.response_text ?? ''), ...stanceOf(a.response_text ?? ''), ...(saysFix(a.response_text ?? '') && { fix: true }), ...(battery && { battery }) });
    prices.push(...pricesIn(a.response_text ?? '', model));
    const claim = kakaoClaim(a.response_text ?? '');
    if (claim) kakao.push({ model, line: claim });
    const text = plain(a.response_text ?? '');
    let ended = 0;
    for (const e of a.entities) {
      const phone = phoneByName(e.name);
      if (!phone) { others.set(e.slug, { name: e.name, entity: e.slug }); continue; }
      const p = picks.get(phone.slug) ?? { phone: phone.slug, entity: e.slug, models: [] };
      if (!p.models.includes(model)) {
        p.models.push(model);
        const say = untilOf(phone, r.week_start).status === 'ended' && sayOf(text, phone.slug);
        if (say) (p.says ??= []).push({ model, ...say });
        if (say && !say.aside) ended++;
      }
      picks.set(phone.slug, p);
    }
    if (ended > (sample?.ended ?? 0)) sample = { model, text, ended };
  }
  return { slug: r.question.slug, text: r.question.text, answers, picks: [...picks.values()], others: [...others.values()], prices, ...(kakao.length && { kakao }), ...(sample && { sample }) };
}
