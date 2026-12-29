import { phones, type Phone } from '@/lib/phones';

const groups: [string, (p: Phone) => boolean][] = [
  ['갤럭시 S', (p) => /^갤럭시 S\d/.test(p.name)],
  ['갤럭시 A', (p) => /^갤럭시 A\d/.test(p.name)],
  ['갤럭시 Z', (p) => /^갤럭시 (Z|폴드)/.test(p.name)],
  ['갤럭시 노트', (p) => /노트/.test(p.name)],
  ['아이폰', (p) => p.brand === 'apple'],
];
const korean = phones.filter((p) => p.kr);

export default function Picker({ iphone = false, label }: { iphone?: boolean; label: string }) {
  const rest = korean.filter((p) => !groups.some(([, f]) => f(p)));
  const shown = iphone ? groups.filter(([g]) => g === '아이폰') : groups;
  return (
    <form className="picker" action="/find">
      <label htmlFor="phone">{label}</label>
      <div>
        <select id="phone" name="phone" required defaultValue="">
          <option value="" disabled>기종 고르기</option>
          {shown.map(([g, f]) => (
            <optgroup key={g} label={g}>
              {korean.filter(f).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
            </optgroup>
          ))}
          {!iphone && <optgroup label="그 밖의 갤럭시">{rest.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</optgroup>}
        </select>
        <button>언제까지인지 보기</button>
      </div>
      <details>
        <summary>기종 이름을 모르겠어요</summary>
        {!iphone && <p>갤럭시: 설정을 열고 맨 아래 ‘휴대전화 정보’를 누르세요.</p>}
        <p>아이폰: 설정에서 ‘일반’, ‘정보’를 차례로 누르세요.</p>
      </details>
    </form>
  );
}
