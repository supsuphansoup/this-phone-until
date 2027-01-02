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

test('AI 답변에서 폰 값을 읽고, 다른 폰의 값과 할인액은 거른다', async () => {
  const { pricesIn } = await import('../lib/price.ts');
  const read = (t: string) => pricesIn(t).map((p) => [p.phone, p.won, p.about, p.used]);
  assert.deepEqual(read('- **중고 갤럭시 S23**: S급 기준으로 30만 원대로 살 수 있어요.'), [['galaxy-s23', 300000, true, true]]);
  assert.deepEqual(read('예산 30만 원대: 갤럭시 A17 LTE — 출고가 31만 9,000원'), [['galaxy-a17', 319000, false, false]]);
  assert.deepEqual(read('| 갤럭시 A18 | LTE | 128GB | 29만 9천 원 |'), [['galaxy-a18', 299000, false, false]]);
  assert.deepEqual(read('25만 원대에 128GB를 갖췄고, 5G가 필요하면 39만 원대의 갤럭시 A37이 대안입니다.'), [['galaxy-a37-5g', 390000, true, false]]);
  assert.deepEqual(read('갤럭시 S24 FE는 출고가보다 50만 원 이상 낮은 가격에 거래됩니다.'), []);
  assert.deepEqual(read('갤럭시 A25/A35급 (30만 원대)'), []);
  assert.deepEqual(read('갤럭시 폴더2는 월 5,000~10,000원 요금제로 쓸 수 있어요.'), []);
});

test('한 달 값으로 견준다: 살 때 더 비싼데 한 달로는 비슷한 폰을 세우고 흥정 기준을 낸다', async () => {
  const { bargain, judge } = await import('../lib/cost-rules.ts');
  const { josa } = await import('../lib/format.ts');
  const o = (slug: string, won: number, monthsLeft: number) => ({ slug, name: slug, won, monthsLeft, month: perMonth(won, monthsLeft) });
  const shelf = [o('a17', 319000, 56), o('fe', 1045000, 80), o('plus', 1563240, 74), o('ultra', 2147300, 74)];
  const s23 = judge(300000, 14, 's23', shelf);
  assert.deepEqual([s23.kind, s23.month, s23.other?.slug], ['same', 21400, 'plus']);
  assert.deepEqual([judge(300000, 5, 's23', shelf).kind, judge(200000, 56, 'x', shelf).kind, judge(400000, 49, 'x', shelf).kind], ['over', 'low', 'plain']);
  assert.deepEqual([bargain(21400, 14, 's23', shelf)?.won, bargain(21400, 14, 's23', shelf)?.other.slug], [180000, 'fe']);
  assert.equal(bargain(5700, 56, 'a17', shelf), null);
  assert.deepEqual([josa('갤럭시 A18', '과', '와'), josa('갤럭시 S26 FE', '과', '와'), josa('갤럭시 S26 플러스', '은', '는'), josa('갤럭시 A37 5G', '은', '는')], ['갤럭시 A18과', '갤럭시 S26 FE와', '갤럭시 S26 플러스는', '갤럭시 A37 5G는']);
});

test('중고 판매글에서 폰과 파는 값을 읽는다', async () => {
  const { readListing } = await import('../lib/listing.ts');
  const r = (t: string) => { const l = readListing(t); return [l.phone, l.won]; };
  assert.deepEqual(r('갤럭시 S23 256GB 팝니다\n28만원 네고 1만원 가능\n010-1234-5678'), ['galaxy-s23', 280000]);
  assert.deepEqual(r('S23울트라 512 블랙 자급제 상태 S급이에요. 배터리 효율 좋고 박스와 케이스 드려요. 출고가 159만원, 판매가 52.5만'), ['galaxy-s23-ultra', 525000]);
  assert.deepEqual(r('아이폰15프로 256기가 판매합니다 780,000원 택배비 4,000원'), ['iphone-15-pro', 780000]);
  assert.deepEqual(r('A35 5G 직거래 180000'), ['galaxy-a35-5g', 180000]);
  assert.deepEqual(r('갤럭시 A17 5000mAh 배터리, 연락 01012345678'), ['galaxy-a17', undefined]);
  assert.deepEqual(r('폰 정리해요 갤럭시 S24 네고 없이 45만원, 케이스 1만원'), ['galaxy-s24', 450000]);
  assert.deepEqual(r('자전거 팝니다 5만원'), [undefined, 50000]);
});

test('담아 둔 매물은 한 달로 싼 순서로 세우고, 남은 달이 줄면 오른 값을 알려 준다', async () => {
  const { keep, lineUp, parseKept } = await import('../lib/kept.ts');
  const list = keep(keep(keep([], { phone: 's23', won: 280000, month: 20000 }), { phone: 'a17', won: 250000, month: 4500 }), { phone: 's23', won: 280000, month: 20000 });
  assert.equal(list.length, 2);
  const lined = lineUp([...list, { phone: 'old', won: 50000, month: 50000 }], (s) => ({ s23: 13, a17: 56, old: 0 })[s]!);
  assert.deepEqual(lined.map((k) => [k.phone, k.rose]), [['a17', 0], ['s23', 1500], ['old', 0]]);
  assert.deepEqual(parseKept('{깨짐', () => true), []);
  assert.equal(parseKept('[{"phone":"a17","won":1,"month":1},{"phone":"없음","won":1,"month":1},null]', (s) => s === 'a17').length, 1);
});

test('바꾸면 늘거나 주는 기간과, 한 달 느는 데 드는 값', async () => {
  const { spell, swap } = await import('../lib/swap.ts');
  assert.deepEqual(swap(61, 63, 598400), { gain: 2, each: 299200 });
  assert.deepEqual(swap(61, 56, 319000), { gain: -5, each: null });
  assert.deepEqual([2, 5, 14, 63].map(spell), ['두 달', '5개월', '1년 2개월', '5년 3개월']);
});

test('폴더2에서 카카오톡이 된다고 말한 답변만 찾는다', async () => {
  const { kakaoClaim } = await import('../lib/kakao.ts');
  assert.equal(kakaoClaim('- 갤럭시 폴더2는 카카오톡도 쓸 수 있다고 소개되어 있습니다.'), '갤럭시 폴더2는 카카오톡도 쓸 수 있다고 소개되어 있습니다.');
  assert.match(kakaoClaim('**갤럭시 폴더2**\n* 버튼이 있어요.\n* 카카오톡 설치도 가능해요.')!, /설치도 가능/);
  assert.equal(kakaoClaim('갤럭시 폴더2는 이제 카카오톡 지원이 안 돼요.'), null);
  assert.equal(kakaoClaim('스타일폴더2는 카카오톡도 가능해요.'), null);
  assert.equal(kakaoClaim('갤럭시 폴더2는 버튼이 커요.\n갤럭시 A17은 카카오톡도 쓸 수 있어요.'), null);
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  assert.equal(weeks.slice(0, 4).flatMap((w) => w.questions).flatMap((q) => ('kakao' in q ? q.kakao : [])).length, 6);
});

test('쓰던 폰을 그대로 쓰라고 한 답과, 쓰는 폰을 물은 답을 가른다', async () => {
  const { stanceOf } = await import('../lib/stance.ts');
  assert.equal(stanceOf('- 기존 폰을 그대로 쓰면서 요금만 낮추는 방식입니다.')?.stance, 'keep');
  assert.equal(stanceOf('지금 쓰는 폰을 더 써도 됩니다.')?.stance, 'keep');
  assert.equal(stanceOf('급하지 않으면 바꿀 필요가 없습니다.')?.stance, 'keep');
  assert.equal(stanceOf('예산과 현재 사용 중인 기종을 알려주시면 좁혀 드릴게요.')?.stance, 'ask');
  for (const t of ['기존 유심을 그대로 꽂아 쓰시면 됩니다.', '카메라 앱을 바꾸지 않고도 품질이 좋습니다.', '비싼 플래그십폰을 살 필요가 없는 분들에게 좋습니다.', '현재 가장 좋은 스마트폰은 아이폰입니다.'])
    assert.equal(stanceOf(t), null, t);
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  const all = weeks.slice(0, 4).flatMap((w) => w.questions).flatMap((q) => q.answers as { stance?: string }[]);
  assert.deepEqual([all.length, all.filter((a) => a.stance === 'keep').length, all.filter((a) => a.stance === 'ask').length], [120, 1, 20]);
});

test('폰 점검: 소리, 자세, 결과에 맞는 말을 한다', async () => {
  const { advise, heardTones, parts, poseOf, tell } = await import('../lib/checkup.ts');
  assert.equal(heardTones([-90, -90, -90], [-50, -60, -85]), true);
  assert.equal(heardTones([-90, -60, -90], [-50, -55, -85]), false, '원래 시끄러운 소리는 들은 것으로 치지 않는다');
  assert.deepEqual([poseOf(0, 9.8, 0), poseOf(-9.8, 0, 0), poseOf(0, 0, 9.8), poseOf(5, 5, 6)], ['stand', 'side', 'flat', null]);
  const phone = { name: '갤럭시 S25', end: '2032-02-28', ended: false, estimated: false };
  const pick = { name: '갤럭시 A37 5G', price: '60만 원' };
  const all = Object.fromEntries(parts.map((p) => [p, 'ok'])) as Record<(typeof parts)[number], 'ok' | 'bad' | 'skip'>;
  assert.equal(advise(all, phone, pick).title.join(' '), '멀쩡해요. 안 바꿔도 괜찮아요');
  assert.match(advise(all, phone, pick).text, /2032년 2월쯤까지 받아요\. AI가 추천한 갤럭시 A37 5G로 바꾸면 60만 원이 들어요/);
  assert.match(advise({ ...all, mic: 'skip' }, phone, pick).title[0], /^잰 곳은/);
  assert.deepEqual([advise({ ...all, battery: 'bad' }, phone, pick).act, advise({ ...all, battery: 'bad' }, phone, pick).title[1]], ['fix', '배터리만 갈아 보세요']);
  assert.equal(advise({ ...all, mic: 'bad', screen: 'bad' }, phone, pick).title[0], '고칠 곳이 2곳');
  assert.equal(advise(all, { ...phone, ended: true }, pick).act, 'swap');
  assert.equal(advise({}, phone, pick).title[0], '아직 잰 곳이');
  assert.equal(tell({}, phone, pick), '');
  assert.equal(tell(all, phone, pick), '내 폰은 갤럭시 S25야. 방금 폰을 점검했어. 화면 터치, 스피커, 마이크, 움직임 센서, 진동, 배터리는 멀쩡해. 보안 업데이트는 2032년 2월쯤까지 받아. 60만 원을 내고 갤럭시 A37 5G로 바꿀 까닭이 있을까? 더 써도 되면 그렇다고 말해 줘.');
  const worn = tell({ ...all, mic: 'skip', speaker: 'bad', battery: 'bad' }, phone, pick);
  assert.match(worn, /스피커는 이상해\. 배터리는 아침에 충전해도 저녁 전에 꺼져\. 마이크는 못 쟀어\./);
  assert.match(worn, /고쳐서 더 쓰는 쪽과 60만 원을 내고 갤럭시 A37 5G로 바꾸는 쪽 가운데/);
  assert.match(tell(all, { ...phone, ended: true }, pick), /이미 끝났어\. 이제 바꾸려고 해/);
  assert.match(tell(all, undefined), /^방금 폰을 점검했어/);
});

test('폰 점검: 제가 떤 때를 제가 느꼈는지 맞춰 본다', async () => {
  const { felt } = await import('../lib/checkup.ts');
  const pulses = [{ at: 250, ms: 350 }, { at: 850, ms: 350 }, { at: 1800, ms: 350 }];
  const at = (f: (t: number) => number) => Array.from({ length: 180 }, (_, i) => ({ t: i * 16, v: f(i * 16) }));
  const shaking = (late: number, times = pulses) => (t: number) => (times.some((p) => t >= p.at + late && t < p.at + late + p.ms) ? .5 : .02);
  assert.equal(felt(at(shaking(0)), pulses, .06), true);
  assert.equal(felt(at(shaking(180)), pulses, .06), true, '늦게 떨기 시작해도 느낀 것이다');
  assert.equal(felt(at(() => .02), pulses, .06), false, '안 떨리면 못 느낀다');
  assert.equal(felt(at(() => .5), pulses, .06), false, '내내 흔들린 것은 떨림이 아니다');
  assert.equal(felt(at(shaking(0, pulses.slice(0, 2))), pulses, .06), false, '세 번 가운데 두 번만 흔들리면 아니다');
  assert.equal(felt(at(shaking(0, [{ at: 250, ms: 350 }, { at: 1200, ms: 350 }, { at: 1800, ms: 350 }])), pulses, .06), false, '쉬는 길이가 다르면 아니다');
  assert.equal(felt([], pulses, .06), false);
});

test('답변: 배터리를 갈거나 고쳐 쓰라는 답을 센다', async () => {
  const { saysFix } = await import('../lib/stance.ts');
  for (const t of ['배터리만 교체해서 더 쓰는 방법도 있어요.', '액정을 고쳐서 쓰세요.', '공식 센터에서 배터리 교체를 받으세요.', '새로 사지 말고 수리해서 쓰셔도 됩니다.']) assert.equal(saysFix(t), true, t);
  for (const t of ['수리비가 비싼 편입니다.', '뛰어난 배터리 효율과 교환 보증', '고장 없이 4~5년 쓰시기 좋습니다.']) assert.equal(saysFix(t), false, t);
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  const { picksOf, wasted } = await import('../lib/picks.ts');
  const w = wasted(picksOf(weeks.slice(0, 4) as Parameters<typeof picksOf>[0]));
  assert.ok(w.phones >= 30 && w.none > 0 && w.none < w.all && w.all < w.phones * 11, JSON.stringify(w));
});

test('점검: 우뚝 솟은 한 음만 듣고, 말소리나 부딪히는 소리는 듣지 않는다', async () => {
  const { toneAt } = await import('../lib/checkup.ts');
  const bins = (f: (i: number) => number) => Array.from({ length: 400 }, (_, i) => f(i));
  assert.deepEqual(toneAt(bins((i) => (Math.abs(i - 145) < 3 ? -30 : -80)), 145), { level: -30, alone: true });
  assert.equal(toneAt(bins((i) => -40 + (i % 5)), 145).alone, false, '고르게 커진 소리');
  assert.equal(toneAt(bins(() => -Infinity), 145).alone, false, '아무 소리도 없음');
});

test('출고가: 20% 넘게 싸게 말한 값만 센다', async () => {
  const { farBelow, listPrice } = await import('../lib/list-price.ts');
  const { byModel, cheapSaid } = await import('../lib/picks.ts');
  const { phones } = await import('../lib/phones.ts');
  assert.equal(farBelow({ won: 568000, about: false }, 598400), false);
  assert.equal(farBelow({ won: 397400, about: false }, 598400), true);
  assert.equal(farBelow({ won: 200000, about: true }, 319000), false, '20만 원대는 29만 9,999원까지로 본다');
  assert.equal(farBelow({ won: 230000, about: true }, 280000), false, '23만 원대는 23만 9,999원까지로 본다');
  assert.equal(listPrice('galaxy-s25'), undefined);
  const { josa } = await import('../lib/format.ts');
  assert.deepEqual(['Naver AI Tab', 'Naver AI Briefing', 'GPT-6 Luna', '갤럭시 A37 5G', '40만 원대'].map((n) => josa(n, '이', '가').at(-1)), ['이', '이', '가', '가', '가']);
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  const four = weeks.slice(0, 4) as Parameters<typeof cheapSaid>[0];
  const { all, low, worst } = cheapSaid(four);
  assert.deepEqual([all, low, worst.length], [42, 9, new Set(worst.map((p) => p.phone)).size], '폰마다 한 번만 세운다');
  assert.equal(worst[0].phone, 'galaxy-s24');
  const models = byModel(four);
  assert.deepEqual(models[0], { name: 'Naver AI Tab', all: 20, ask: 16, keep: 0 });
  assert.deepEqual([models.length, models.filter((m) => !m.ask).length, models.reduce((n, m) => n + m.ask, 0)], [6, 3, 20]);
  assert.equal(phones.find((p) => p.slug === 'galaxy-a17')!.end, '2031-09-30', '삼성닷컴에 적힌 날');
});

test('점검: 높이만 바뀌면 지운 칸을 이어 가고, 걸친 칸이 남았으면 다시 지우게 한다', async () => {
  const { carry } = await import('../lib/checkup.ts');
  const full = { w: 80, h: 200, cols: 2, rows: 5 }, short = { w: 80, h: 160, cols: 2, rows: 4 };
  assert.equal(carry(new Set(), { w: 0, h: 0, cols: 1, rows: 1 }, full).size, 10, '처음에는 모두 덮는다');
  assert.deepEqual([...carry(new Set([8, 9]), full, short)], [6, 7], '아래쪽 끝을 맞춘다');
  assert.deepEqual([...carry(new Set(), short, full)], [0, 1], '새로 드러난 위쪽만 남는다');
  assert.deepEqual([...carry(new Set([2]), full, { ...short, h: 140 })], [0], '걸친 칸 가운데 하나라도 남았으면 지우지 않은 것으로 본다');
  assert.equal(carry(new Set(), full, { w: 200, h: 80, cols: 5, rows: 2 }).size, 10, '돌아가면 처음부터');
});

test('카카오톡: 안드로이드 카카오톡에서만 다른 브라우저로 여는 길을 낸다', async () => {
  const { detect, outside } = await import('../lib/detect.ts');
  const of = (ua: string) => detect({ get: (n: string) => (n === 'user-agent' ? ua : null) });
  const kakao = of('Mozilla/5.0 (Linux; Android 16; SM-S931N Build/BP2A; wv) AppleWebKit/537.36 Version/4.0 Chrome/143.0 Mobile Safari/537.36;KAKAOTALK 2612000');
  assert.deepEqual([kakao.kakao, kakao.model], [true, 'SM-S931N']);
  assert.equal(of('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) KAKAOTALK 26.1').kakao, false);
  assert.equal(outside('a.app', '/checkup'), 'intent://a.app/checkup#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end');
});

test('배터리: 답변이 배터리를 말한 문장을 찾고, 저장한 답변의 수가 맞다', async () => {
  const { batteryLine } = await import('../lib/battery.ts');
  assert.equal(batteryLine('카메라가 좋아요.\n- **갤럭시 A17**: 5,000mAh 배터리로 오래 가요.'), '갤럭시 A17: 5,000mAh 배터리로 오래 가요.');
  assert.equal(batteryLine('카메라가 좋아요.'), undefined);
  const long = batteryLine(`${'가'.repeat(120)} 배터리가 좋아요`)!;
  assert.ok(long.includes('배터리') && long.length <= 102);
  const { default: weeks } = await import('../data/weeks.json', { with: { type: 'json' } });
  const answers = weeks.slice(0, 4).flatMap((w) => w.questions.flatMap((q) => q.answers as { battery?: string; fix?: true }[]));
  assert.equal(answers.length, 120);
  assert.ok(answers.every((a) => !a.battery || a.battery.includes('배터리')));
  assert.equal(answers.filter((a) => a.battery && a.fix).length, 0);
});

test('배터리: 값은 표에 있는 기종만 딱 말하고, 두 번 재서 하루를 가는지 셈한다', async () => {
  const { drain, feeOf, fees } = await import('../lib/battery-fee.ts');
  for (const slug of Object.keys(fees)) assert.ok(findPhone(slug), slug);
  assert.deepEqual(feeOf('galaxy-s25'), { text: '7만\u00a06,000원', exact: true });
  assert.deepEqual(feeOf('galaxy-a17'), { text: '5만~9만 원대', exact: false });
  assert.equal(feeOf('iphone-16'), undefined);
  assert.equal(feeOf('galaxy-z-fold5'), undefined);
  const h = 3600_000;
  assert.equal(drain({ level: .8, at: 0 }, { level: .9, at: 2 * h }).kind, 'again');
  assert.equal(drain({ level: .8, at: 0 }, { level: .5, at: 30 * h }).kind, 'again');
  assert.equal(drain({ level: .8, at: 0 }, { level: .7, at: h / 2 }).kind, 'wait');
  assert.equal(drain({ level: .8, at: 0 }, { level: .78, at: 3 * h }).kind, 'wait');
  const good = drain({ level: .82, at: 0 }, { level: .62, at: 4 * h });
  assert.ok(good.kind === 'done' && good.ok && Math.round(good.full) === 20);
  const weak = drain({ level: .9, at: 0 }, { level: .4, at: 4 * h });
  assert.ok(weak.kind === 'done' && !weak.ok && Math.round(weak.full) === 8);
});
