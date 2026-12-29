'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap title">
      <h1>화면을 만들지 못했어요</h1>
      <p>다시 불러와도 같으면 몇 분 뒤에 열어 주세요.</p>
      <button type="button" onClick={reset}>다시 불러오기</button>
    </div>
  );
}
