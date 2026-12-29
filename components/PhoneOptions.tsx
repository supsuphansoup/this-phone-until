import { phones, type Phone } from '@/lib/phones';

const groups: [string, (p: Phone) => boolean][] = [
  ['갤럭시 S', (p) => /^갤럭시 S\d/.test(p.name)],
  ['갤럭시 A', (p) => /^갤럭시 A\d/.test(p.name)],
  ['갤럭시 Z', (p) => /^갤럭시 (Z|폴드)/.test(p.name)],
  ['갤럭시 노트', (p) => /노트/.test(p.name)],
  ['아이폰', (p) => p.brand === 'apple'],
];
const korean = phones.filter((p) => p.kr);
const rest = korean.filter((p) => !groups.some(([, f]) => f(p)));

export default function PhoneOptions({ iphone = false }: { iphone?: boolean }) {
  return (
    <>
      <option value="" disabled>기종 고르기</option>
      {groups.filter(([g]) => !iphone || g === '아이폰').map(([g, f]) => (
        <optgroup key={g} label={g}>
          {korean.filter(f).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </optgroup>
      ))}
      {!iphone && <optgroup label="그 밖의 갤럭시">{rest.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</optgroup>}
    </>
  );
}
