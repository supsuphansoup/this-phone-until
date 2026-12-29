import { phoneByName } from './phones.ts';
import { supportTalk, type Talk } from './talk.ts';

export type Pick = { phone: string; entity: string; models: string[] };
export type Other = { name: string; entity: string };
export type Answer = { model: string; talk: Talk; quote: string };
export type Question = { slug: string; text: string; answers: Answer[]; picks: Pick[]; others: Other[] };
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
