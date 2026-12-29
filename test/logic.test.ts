import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneByCode } from '../lib/codes.ts';
import { findPhone, phoneByName, phones } from '../lib/phones.ts';
import { monthsBetween, perMonth, span, untilOf } from '../lib/until.ts';
import { detect } from '../lib/detect.ts';
import { supportTalk } from '../lib/talk.ts';

const T = '2026-12-28';
const until = (slug: string, today = T) => untilOf(findPhone(slug)!, today);

test('기종 코드로 폰을 찾는다', () => {
  assert.equal(phoneByCode('SM-S931N')?.name, '갤럭시 S25');
  assert.equal(phoneByCode('sm-s901n')?.name, '갤럭시 S22');
  assert.equal(phoneByCode('Pixel 9'), undefined);
  assert.equal(phoneByCode(''), undefined);
});

test('AI 답변의 제각각인 이름을 같은 폰으로 묶고, 시리즈는 버린다', () => {
  for (const n of ['삼성 갤럭시 A17', '삼성 갤럭시 A17 LTE', 'Samsung Galaxy A17 5G']) assert.match(phoneByName(n)!.slug, /^galaxy-a17/);
  assert.equal(phoneByName('갤럭시 S25 (기본 모델)')?.slug, 'galaxy-s25');
  assert.equal(phoneByName('A37 (삼성 갤럭시)')?.slug, 'galaxy-a37-5g');
  assert.equal(phoneByName('갤럭시 A06')?.slug, 'galaxy-a06');
  assert.equal(phoneByName('갤럭시 A06 5G')?.slug, 'galaxy-a06-5g');
  assert.equal(phoneByName('Z 폴드8')?.slug, 'galaxy-z-fold8');
  assert.equal(phoneByName('삼성 갤럭시 Z 폴드 8 울트라')?.slug, 'galaxy-z-fold8-ultra');
  assert.equal(phoneByName('Samsung Galaxy S26+')?.slug, 'galaxy-s26-plus');
  assert.equal(phoneByName('애플 아이폰 18 프로 맥스')?.slug, 'iphone-18-pro-max');
  for (const n of ['삼성 갤럭시 A 시리즈', '갤럭시', '샤오미 포코 M8 5G', 'KT']) assert.equal(phoneByName(n), undefined, n);
});

test('남은 기간과 상태', () => {
  assert.equal(monthsBetween('2026-12-28', '2027-02-25'), 2);
  assert.equal(monthsBetween('2026-12-28', '2020-01-01'), 0);
  assert.deepEqual([until('galaxy-s25').status, until('galaxy-s22').status, until('galaxy-s21-5g').status], ['long', 'soon', 'ended']);
  assert.equal(until('galaxy-s22', '2027-03-01').status, 'ended');
  assert.equal(span(56), '약 4년 8개월');
  assert.equal(span(24), '약 2년');
  assert.equal(span(0), '한 달이 안 되게');
});

test('아이폰은 어림이라고 밝히고, 끝난 아이폰은 그대로 둔다', () => {
  assert.equal(until('iphone-17').estimated, true);
  // 초기 아이폰의 짧은 지원이 섞이면 2028년으로 잘못 나온다.
  assert.match(until('iphone-17').end!, /^2033/);
  assert.equal(until('iphone-xr').status, 'ended');
  assert.equal(until('iphone-xr').estimated, false);
});

test('모든 기종이 오류 없이 계산된다', () => {
  for (const p of phones) assert.ok(untilOf(p, T).monthsLeft >= 0, p.slug);
});

test('한 달 값: 싼 폰이 더 비싸질 수 있다', () => {
  assert.equal(perMonth(319000, 56), 5700);
  assert.ok(perMonth(250000, 23) > perMonth(319000, 56));
});

test('헤더와 UA에서 기종을 읽는다', () => {
  const h = (o: Record<string, string>) => new Headers(o);
  assert.equal(detect(h({ 'sec-ch-ua-model': '"SM-S931N"' })).model, 'SM-S931N');
  assert.equal(detect(h({ 'user-agent': 'Mozilla/5.0 (Linux; Android 17; SM-S931N Build/CP2A.260605.016; wv) AppleWebKit/537.36 KAKAOTALK/26.11.1 (INAPP)' })).model, 'SM-S931N');
  assert.equal(detect(h({ 'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) Chrome/143.0.0.0' })).model, '');
  assert.equal(detect(h({ 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' })).iphone, true);
});

test('답변이 지원 기간을 어디까지 말했는지 가른다', () => {
  const t = (s: string) => supportTalk(s).talk;
  assert.equal(t('최대 6회 OS 업그레이드·6년 보안 업데이트를 지원해'), 'years');
  assert.equal(t('픽셀은 7년간의 업데이트를 제공합니다'), 'years');
  assert.equal(t('보안 업데이트가 2031년 8월까지 이어집니다'), 'end');
  assert.equal(t('넉넉한 배터리 및 오랜 소프트웨어 업데이트 지원'), 'none');
  assert.equal(t('2026년 기준 추천은 아래와 같습니다. 업데이트는 빠릅니다'), 'none');
  assert.equal(t('통신사 약정(2년)에 묶이는 것보다 자급제'), 'none');
});

test('살 때 싼 폰이 한 달로는 더 비싼 경우를 가려낸다', async () => {
  const { compareCost, left } = await import('../lib/format.ts');
  const a25 = { price: 250000, monthsLeft: 23 };
  assert.deepEqual(compareCost(a25, { price: 320000, monthsLeft: 56 }), { months: [10900, 5700], better: 1, gap: 5200, flipped: true });
  assert.equal(compareCost(a25, { price: 200000, monthsLeft: 56 }).flipped, false);
  assert.equal(compareCost(a25, a25).better, null);
  assert.deepEqual([1, 2, 5, 56].map(left), ['한 달쯤', '두 달쯤', '5개월쯤', '4년 8개월쯤']);
});

test('처음 견줄 두 폰은 가장 짧게 남은 폰과 가장 많이 추천된 폰', async () => {
  const { pairOf } = await import('../lib/format.ts');
  const row = (slug: string, monthsLeft: number, by: number, estimated = false) => ({ slug, monthsLeft, by, estimated, name: slug, image: '', entityUrl: '', end: '2030-01-01', ended: false, total: 60 });
  assert.deepEqual(pairOf([row('a', 63, 4), row('b', 56, 6), row('i', 40, 6, true), row('c', 23, 2), row('d', 16, 1)])?.map((r) => r.slug), ['c', 'b']);
  assert.equal(pairOf([row('a', 63, 4)]), null);
});

test('답변에 나온 폰 중 그 주에 이미 끝난 폰만 센다', async () => {
  const { endedIn, recentWeeks } = await import('../lib/ended.ts');
  assert.deepEqual(recentWeeks('2027-01-10'), ['2026-12-20', '2026-12-27', '2027-01-03', '2027-01-10']);
  const answer = (model: string, talk: 'end' | 'none' = 'none') => ({ model, talk, quote: '' });
  const week = (w: string, picks: [string, string[]][]) => ({ week: w, questions: [{ slug: 'q', text: '효도폰', answers: [answer('A', 'end'), answer('B')], others: [], picks: picks.map(([phone, models]) => ({ phone, entity: phone, models })) }] });
  // S22는 2027년 2월에 끝나므로 12월 답변에서는 세지 않고 3월 답변에서는 센다.
  const e = endedIn([week('2026-12-27', [['galaxy-s22', ['A']], ['galaxy-folder2', ['A', 'B']]]), week('2027-03-07', [['galaxy-s22', ['A']], ['galaxy-folder2', ['A']]])]);
  assert.deepEqual([e.answers, e.told, e.hit], [4, 2, 3]);
  assert.deepEqual(e.phones.map((p) => [p.phone.slug, p.count]), [['galaxy-folder2', 3], ['galaxy-s22', 1]]);
});

test('가족 폰은 먼저 끝나는 순서로 세우고, 깨진 저장값은 버린다', async () => {
  const { firstToChange, parseFamily, soonestFirst } = await import('../lib/family.ts');
  const p = (slug: string, monthsLeft: number, ended = false, end: string | null = '2030-01-01') => ({ slug, name: slug, end, ended, estimated: false, monthsLeft });
  const list = [{ who: '아빠', phone: p('a', 0, false, null) }, { who: '나', phone: p('b', 61) }, { who: '엄마', phone: p('c', 2) }];
  assert.deepEqual(soonestFirst(list).map((m) => m.who), ['엄마', '나', '아빠']);
  assert.equal(firstToChange(list), '엄마 폰이 가장 먼저 끝나요');
  assert.equal(firstToChange([list[1]]), '내 폰은 5년 1개월쯤 남았어요');
  assert.equal(firstToChange([...list, { who: '할머니', phone: p('d', 0, true) }]), '할머니 폰은 이미 끝났어요');
  const known = (s: string) => s === 'a';
  assert.deepEqual(parseFamily('{깨짐', known), []);
  assert.deepEqual(parseFamily('null', known), []);
  assert.equal(parseFamily('[{"id":"1","who":"엄마","phone":"a"},{"id":"2","who":"아빠","phone":"없는폰"},null]', known).length, 1);
});

test('붙여넣은 답변에서 폰을 찾고, 칩과 다른 회사 폰은 거른다', async () => {
  const { plain, scanPhones } = await import('../lib/scan.ts');
  const slugs = (t: string) => [...new Set(scanPhones(plain(t)).spots.map((s) => s.phone.slug))];
  assert.deepEqual(slugs('**갤럭시 A17**, A25급과 [갤럭시 Z플립6](https://a.kr/galaxy-s10)을 권해요. [1, 2]'), ['galaxy-a17', 'galaxy-a25-5g', 'galaxy-z-flip6']);
  assert.deepEqual(slugs('애플 아이폰 18 프로 / 프로 맥스는 A20 Pro 칩. 갤럭시 탭 S9, 비보 X Fold 6, 갤럭시 S25 시리즈'), ['iphone-18-pro', 'iphone-18-pro-max']);
  assert.deepEqual(slugs('S24 울트라'), ['galaxy-s24-ultra']);
  assert.deepEqual(slugs('LG 폴더2나 스타일폴더2. 갤럭시는 A17'), ['galaxy-a17']);
  assert.equal(phoneByName('폴더2'), undefined);
  assert.equal(phoneByName('Samsung Galaxy Folder2')?.slug, 'galaxy-folder2');
  assert.deepEqual(scanPhones('갤럭시 와이드9 어때요').unknown, ['갤럭시 와이드9']);
});

test('답변 검사: 끝난 폰을 앞에 세우고 되물을 말을 만든다', async () => {
  const { askBack, checkAnswer, verdict } = await import('../lib/check.ts');
  const text = '폴더형은 갤럭시 폴더2, 스마트폰은 갤럭시 A17이 좋아요. 갤럭시 A17은 화면이 커요.';
  const c = checkAnswer(text, '2026-12-30');
  assert.equal(c.parts.map((p) => p.text).join(''), text);
  assert.deepEqual(c.found.map((f) => f.phone.slug), ['galaxy-folder2', 'galaxy-a17']);
  assert.deepEqual(c.parts.filter((p) => p.found).map((p) => p.first), [true, true, false]);
  assert.equal(verdict(c).join(' '), '폰 2종 중 1종은 업데이트가 이미 끝났어요');
  assert.match(askBack(c), /갤럭시 폴더2\(2017년 \d+월 출시\)/);
  assert.equal(verdict(checkAnswer('픽셀 9가 좋아요')).join(' '), '갤럭시나 아이폰 이름을 찾지 못했어요');
  assert.doesNotMatch(askBack(checkAnswer('갤럭시 A17', '2026-12-30')), /이미 끝난/);
});

test('저장해 둔 4주의 답변: 끝난 폰이 나온 답마다 원문 문장이 있다', async () => {
  const { endedIn, sampleOf } = await import('../lib/ended.ts');
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  const e = endedIn(weeks.slice(0, 4) as Parameters<typeof endedIn>[0]);
  assert.deepEqual([e.answers, e.hit, e.told, e.worst?.answers, e.worst?.hit], [120, 9, 1, 24, 7]);
  for (const p of e.phones) for (const s of p.seen) assert.deepEqual(s.says.map((x) => x.model), s.models);
  assert.equal(sampleOf(weeks as Parameters<typeof sampleOf>[0])?.ended, 2);
});
