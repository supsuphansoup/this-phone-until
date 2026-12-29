'use client';
import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { firstToChange, parseFamily } from '@/lib/family';
import { readFamily, subscribeFamily } from './familyStore';

/** 담아 둔 가족 폰이 있으면 첫 화면에서 먼저 챙길 폰을 알려 준다. */
export default function FamilyNote() {
  const text = useSyncExternalStore(subscribeFamily, readFamily, () => '[]');
  const [said, setSaid] = useState('');
  useEffect(() => {
    if (text === '[]') return;
    Promise.all([import('@/lib/phones'), import('@/lib/until')]).then(([{ findPhone }, { familyPhoneOf }]) => {
      const list = parseFamily(text, (s) => !!findPhone(s)).map((m) => ({ ...m, phone: familyPhoneOf(findPhone(m.phone)!) }));
      if (list.length) setSaid(`${list.length > 1 ? '우리 가족 폰 중 ' : ''}${firstToChange(list)}`);
    }).catch(() => {});
  }, [text]);
  if (!said || text === '[]') return null;
  return <div className="wrap"><Link className="note" href="/family">{said}<span>가족 폰 보기</span></Link></div>;
}
