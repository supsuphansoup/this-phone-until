import PhoneOptions from './PhoneOptions';

export default function Picker({ iphone = false, label }: { iphone?: boolean; label: string }) {
  return (
    <form className="picker" action="/find">
      <label htmlFor="phone">{label}</label>
      <div>
        <select id="phone" name="phone" required defaultValue=""><PhoneOptions iphone={iphone} /></select>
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
