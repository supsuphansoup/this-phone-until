import type { Metadata } from 'next';
import Family from '@/components/Family';
import PhoneOptions from '@/components/PhoneOptions';
import { phones } from '@/lib/phones';
import { untilOf } from '@/lib/until';

export const revalidate = 3600;
export const metadata: Metadata = {
  title: '우리 가족 폰, 먼저 끝나는 순서',
  description: '엄마, 아빠, 내 폰을 담아 두면 보안 업데이트가 먼저 끝나는 순서로 보여 드립니다. 목록은 쓰고 있는 브라우저에만 저장합니다.',
  alternates: { canonical: '/family' },
};

export default function FamilyPage() {
  const list = phones.filter((p) => p.kr).map((p) => {
    const u = untilOf(p);
    return { slug: p.slug, name: p.name, end: u.end, ended: u.status === 'ended', estimated: u.estimated, monthsLeft: u.monthsLeft };
  });
  return <Family phones={list}><PhoneOptions /></Family>;
}
