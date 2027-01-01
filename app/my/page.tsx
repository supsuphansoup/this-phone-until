import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import AskModel from '@/components/AskModel';
import Basis from '@/components/Basis';
import FamilyNote from '@/components/FamilyNote';
import Featured from '@/components/Featured';
import Hero from '@/components/Hero';
import NextStep from '@/components/NextStep';
import Picker from '@/components/Picker';
import Share from '@/components/Share';
import WeekFinding from '@/components/WeekFinding';
import { phoneByCode } from '@/lib/codes';
import { detect } from '@/lib/detect';
import { getWeek, lastSaved, links } from '@/lib/genrank';
import { findPhone } from '@/lib/phones';
import { featured, rowsOf } from '@/lib/rows';
import { untilOf } from '@/lib/until';

const EXAMPLE = 'galaxy-a17';

/** 기종을 모를 때 보여 줄 폰: 이번 주 AI가 효도폰으로 가장 많이 추천한 갤럭시 */
async function example() {
  // 답이 늦으면 첫 화면을 붙잡지 않고 저장해 둔 주로 보여 준다.
  const week = await Promise.race([getWeek(), new Promise<typeof lastSaved>((done) => setTimeout(done, 1500, lastSaved))]);
  const q = featured(week);
  const top = q && rowsOf(q).filter((r) => r.end && !r.estimated && !r.ended).sort((a, b) => b.by - a.by)[0];
  if (q && top) return { phone: findPhone(top.slug)!, note: <>이번 주 AI {q.answers.length}곳 중 {top.by}곳이 추천한 폰이에요. 질문: <a href={links.question(q.slug)}>{q.text}</a></> };
  return { phone: findPhone(EXAMPLE)!, note: undefined };
}

export const metadata: Metadata = {
  title: '내 폰 보안 업데이트, 언제까지일까요?',
  description: '갤럭시로 열면 기종을 알아보고 보안 업데이트가 끝나는 때를 바로 보여 드립니다. 아이폰은 기종을 고르면 됩니다. 부모님께는 링크만 보내세요.',
  alternates: { canonical: '/my' },
};

export default async function MyPhone({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const [{ model, iphone }, { m }] = [detect(await headers()), await searchParams];
  const mine = phoneByCode(model);
  const loading = <p className="wrap block" role="status">이번 주 AI 답변을 불러오고 있어요.</p>;

  if (mine) {
    const until = untilOf(mine);
    return (
      <>
        <FamilyNote />
        <Hero phone={mine} until={until} lead="지금 들고 계신"><NextStep phone={mine} until={until} mine /></Hero>
        <Suspense fallback={loading}><Featured /><WeekFinding home /></Suspense>
        <Basis phone={mine} until={until} />
        <div className="wrap block"><div className="head"><h2>다른 폰도<br />확인해 보세요</h2></div><Picker label="확인할 폰" /></div>
      </>
    );
  }

  const { phone, note } = await example();
  const until = untilOf(phone);
  const missed = m === 'none';
  const ask = (
    <section className="wrap block ask">
      <div className="head">
        <h1>내 폰, 언제까지<br />안전하게 쓸 수 있을까요?</h1>
        {missed ? <p role="status">이 폰은 기종을 알아보지 못했어요. 지금은 갤럭시와 아이폰만 확인할 수 있어요.</p>
          : <p>{iphone ? '아이폰은 기종을 웹에 알려 주지 않아서 직접 골라야 해요.' : '갤럭시로 이 화면을 열면 고르지 않아도 바로 나와요.'}</p>}
      </div>
      <Picker iphone={iphone} label="쓰고 계신 폰" />
    </section>
  );
  return (
    <>
      <FamilyNote />
      {ask}
      <Hero as="h2" phone={phone} until={until} lead="예를 들어" note={note}>
        <div className="next">
          <p>부모님 폰은 링크만 보내세요. 갤럭시로 열면 고르지 않아도 그 폰의 날짜가 바로 나와요.</p>
          <Share main path="/my" label="부모님께 링크 보내기" text="이 링크를 누르면 지금 쓰는 폰을 언제까지 안전하게 쓸 수 있는지 나와요." />
        </div>
      </Hero>
      <Suspense fallback={loading}><Featured /><WeekFinding home /></Suspense>
      <Basis phone={phone} until={until} />
      {!m && !iphone && <AskModel />}
    </>
  );
}
