import Link from 'next/link';
import Picker from '@/components/Picker';

export default function NotFound() {
  return (
    <div className="wrap title">
      <h1>이 주소에는 페이지가 없어요</h1>
      <p>기종을 다시 골라 주세요. 질문은 매주 바뀌어 사라졌을 수 있어요. <Link href="/pick">이번 주 질문 보기</Link></p>
      <Picker label="확인할 폰" />
    </div>
  );
}
