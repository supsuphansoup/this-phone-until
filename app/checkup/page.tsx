import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Checkup from '@/components/Checkup';
import PhoneOptions from '@/components/PhoneOptions';
import { phoneByCode } from '@/lib/codes';
import { factsOf } from '@/lib/cost';
import { detect, outside } from '@/lib/detect';
import { getRecent, lastSaved, links } from '@/lib/genrank';
import { phones } from '@/lib/phones';
import { picksOf, weeksText } from '@/lib/picks';

export const metadata: Metadata = {
  title: '바꾸기 전에, 내 폰 1분 점검',
  description: '링크를 열면 폰이 제 화면 터치, 스피커, 마이크, 움직임 센서, 진동을 스스로 점검합니다. 더 쓸지, 고칠지, 바꿀지 1분이면 나옵니다. 설치와 가입이 없습니다.',
  alternates: { canonical: '/checkup' },
};

export default async function CheckupPage() {
  const h = await headers();
  const { model, iphone, kakao } = detect(h);
  const weeks = await Promise.race([getRecent(), new Promise<null>((done) => setTimeout(done, 1500, null))]) ?? [lastSaved];
  const { main, picks } = picksOf(weeks);
  const answers = weeks.flatMap((w) => w.questions.flatMap((q) => q.answers));
  return (
    <Checkup
      facts={Object.fromEntries(phones.filter((p) => p.kr).map((p) => { const { slug, ...f } = factsOf(p); return [slug, f]; }))}
      mine={phoneByCode(model)?.slug} iphone={iphone} outside={kakao ? outside(h.get('host') ?? '', '/checkup') : undefined} answers={answers.length} fixed={answers.filter((a) => a.fix).length} asked={answers.filter((a) => a.stance === 'ask').length}
      source={{ text: weeksText(weeks), url: links.category }}
      picks={picks.filter((p) => main.has(p.slug)).slice(0, 2).map((p) => ({ slug: p.slug, name: p.name, price: `${Math.round(p.won / 10000).toLocaleString('ko-KR')}만 원${p.about ? '대' : ''}`, url: p.entity ? links.entity(p.entity) : links.question(p.question.slug) }))}
    >
      <PhoneOptions />
    </Checkup>
  );
}
