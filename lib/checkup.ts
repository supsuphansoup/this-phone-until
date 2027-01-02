import { josa, toward, yearMonth } from './format.ts';

/** 폰이 스스로 재는 다섯 가지 */
export const parts = ['screen', 'speaker', 'mic', 'motion', 'buzz', 'battery'] as const;
export type Part = (typeof parts)[number];
export type Mark = 'ok' | 'bad' | 'skip';
export type Marks = Partial<Record<Part, Mark>>;
export const partName: Record<Part, string> = { screen: '화면 터치', speaker: '스피커', mic: '마이크', motion: '움직임 센서', buzz: '진동', battery: '배터리' };

/** 폰이 내는 세 소리(Hz). 작은 스피커도 잘 내고, 말소리와 덜 겹치는 높이로 골랐다. */
export const tones = [900, 1700, 2600];
/** 조용할 때보다 12dB 넘게 커진 소리가 둘 이상이면 폰이 제 소리를 들은 것으로 본다. */
export const heardTones = (quiet: number[], loud: number[]) => loud.filter((v, i) => v - quiet[i] > 12).length >= 2;

/** 한 음만 우뚝 솟았는지. 말소리나 부딪히는 소리는 옆 높이까지 함께 커진다. bins는 높이별 크기(dB), mid는 그 음의 자리 */
export function toneAt(bins: ArrayLike<number>, mid: number) {
  const level = Math.max(-120, ...[-2, -1, 0, 1, 2].map((d) => bins[mid + d] ?? -120));
  const side = [-24, -20, -16, -12, 12, 16, 20, 24].map((d) => Math.max(-120, bins[mid + d] ?? -120));
  return { level, alone: level - side.reduce((a, b) => a + b) / side.length > 15 };
}

/** 중력이 쏠린 쪽. 세웠는지, 눕혔는지, 바닥에 놓았는지 */
export function poseOf(x: number, y: number, z: number): 'stand' | 'side' | 'flat' | null {
  const [ax, ay, az] = [x, y, z].map(Math.abs);
  return ay > 8 ? 'stand' : ax > 8 ? 'side' : az > 8.5 ? 'flat' : null;
}

export type Sample = { t: number; v: number };
/** 떤 때마다 흔들리고 쉰 때마다 잠잠했는지. 떨림은 조금 늦게 시작할 수 있어 0.4초까지 밀어 가며 맞춘다. floor는 재는 이마다 다른 잡음 */
export function felt(samples: Sample[], pulses: { at: number; ms: number }[], floor: number) {
  const mean = (from: number, to: number) => { const s = samples.filter((x) => x.t >= from && x.t < to); return s.length < 2 ? null : s.reduce((a, x) => a + x.v, 0) / s.length; };
  for (let late = 0; late <= 400; late += 20) {
    const on = pulses.map((p) => mean(p.at + late + 40, p.at + late + p.ms));
    const off = pulses.map((p, i) => mean(p.at + late + p.ms + 100, pulses[i + 1] ? pulses[i + 1].at + late : p.at + late + p.ms + 300));
    if ([...on, ...off].includes(null)) continue;
    if (Math.min(...(on as number[])) > 2.5 * Math.max(...(off as number[])) + floor) return true;
  }
  return false;
}

type Phone = { name: string; end: string | null; ended: boolean; estimated: boolean };
type Advice = { title: [string, string]; text: string; act: 'keep' | 'fix' | 'swap' };

/** 점검 결과로 바꿀지, 고칠지, 더 쓸지 말한다. price는 AI가 추천한 폰과 그 값 */
export function advise(marks: Marks, phone: Phone | undefined, pick?: { name: string; price: string }, fee?: string): Advice {
  const bad = parts.filter((p) => marks[p] === 'bad');
  const body = bad.filter((p) => p !== 'battery');
  const all = parts.every((p) => marks[p] && marks[p] !== 'skip');
  const none = parts.every((p) => !marks[p] || marks[p] === 'skip');
  const cost = pick ? `AI가 추천한 ${toward(pick.name)} 바꾸면 ${josa(pick.price, '이', '가')} 들어요.` : '';
  if (none) return { title: ['아직 잰 곳이', '없어요'], text: '건너뛴 것을 다시 점검해 보세요.', act: 'keep' };
  if (phone?.ended) return {
    title: bad.length ? ['고치기보다', '바꿀 때예요'] : ['폰은 멀쩡하지만', '바꿀 때예요'],
    text: '보안 업데이트가 끝나서, 새로 드러난 구멍을 막아 주지 않아요.', act: 'swap',
  };
  if (!bad.length) return {
    title: [all ? '멀쩡해요.' : '잰 곳은 멀쩡해요.', '안 바꿔도 괜찮아요'],
    text: `${phone?.end ? `보안 업데이트도 ${phone.estimated ? '적어도 ' : ''}${yearMonth(phone.end)}${phone.estimated ? '' : '쯤'}까지 받아요. ` : ''}${cost}`.trim(), act: 'keep',
  };
  if (!body.length) return { title: ['폰 말고', '배터리만 갈아 보세요'], text: fee ? `다른 곳은 멀쩡해요. 배터리 가는 값은 ${fee}쯤이에요. ${cost}` : `다른 곳은 멀쩡해요. ${cost} 그 전에 배터리 가는 값부터 물어보세요.`, act: 'fix' };
  return {
    title: body.length === 1 && bad.length === 1 ? [`${partName[body[0]]}부터`, '고쳐 보세요'] : [`고칠 곳이 ${bad.length}곳`, '있어요'],
    text: `${josa(bad.map((p) => partName[p]).join(', '), '이', '가')} 이상해요. ${cost} 그 전에 고치는 값부터 물어보세요.`, act: 'fix',
  };
}

/** 점검 결과를 AI에게 건넬 말로 옮긴다. 잰 곳이 없으면 빈 글 */
export function tell(marks: Marks, phone: Phone | undefined, pick?: { name: string; price: string }) {
  const names = (mark: Mark, skip?: Part) => parts.filter((p) => marks[p] === mark && p !== skip).map((p) => partName[p]).join(', ');
  const [ok, bad, unsure] = [names('ok'), names('bad', 'battery'), names('skip')];
  const weak = marks.battery === 'bad';
  if (!ok && !bad && !weak) return '';
  return [
    `${phone ? `내 폰은 ${josa(phone.name, '이야', '야')}. ` : ''}방금 폰을 점검했어.`,
    ok && `${josa(ok, '은', '는')} 멀쩡해.`,
    bad && `${josa(bad, '은', '는')} 이상해.`,
    weak && '배터리는 아침에 충전해도 저녁 전에 꺼져.',
    unsure && `${josa(unsure, '은', '는')} 못 쟀어.`,
    phone?.ended ? '보안 업데이트는 이미 끝났어.' : phone?.end && `보안 업데이트는 ${phone.estimated ? '적어도 ' : ''}${yearMonth(phone.end)}${phone.estimated ? '' : '쯤'}까지 받아.`,
    phone?.ended ? '이제 바꾸려고 해. 업데이트를 오래 받으면서 값이 싼 폰을 알려 줘.'
      : bad || weak ? `고쳐서 더 쓰는 쪽과 ${pick ? `${josa(pick.price, '을', '를')} 내고 ${toward(pick.name)}` : '새 폰으로'} 바꾸는 쪽 가운데 무엇이 나은지 견줘 줘.`
        : `${pick ? `${josa(pick.price, '을', '를')} 내고 ${toward(pick.name)} ` : '새 폰으로 '}바꿀 까닭이 있을까? 더 써도 되면 그렇다고 말해 줘.`,
  ].filter(Boolean).join(' ');
}

type Grid = { w: number; h: number; cols: number; rows: number };
/** 주소창이 나타나거나 사라져 높이만 바뀌면, 아래쪽 끝을 맞춰 이미 지운 칸을 이어 간다. 폭이 바뀌면 모두 다시 지운다. left는 아직 안 지운 칸 */
export function carry(left: Set<number>, old: Grid, now: Grid): Set<number> {
  const next = new Set(Array.from({ length: now.cols * now.rows }, (_, i) => i));
  if (old.w !== now.w || old.cols !== now.cols) return next;
  const [a, b] = [old.h / old.rows, now.h / now.rows];
  for (let r = 0; r < now.rows; r++) {
    // 새 칸이 걸친 옛 칸을 모두 지웠을 때만 지운 것으로 본다.
    const top = r * b + old.h - now.h;
    const from = Math.floor((top + 1) / a), to = Math.floor((top + b - 1) / a);
    for (let c = 0; c < now.cols; c++) if (from >= 0 && ![...Array(to - from + 1).keys()].some((d) => left.has((from + d) * now.cols + c))) next.delete(r * now.cols + c);
  }
  return next;
}
