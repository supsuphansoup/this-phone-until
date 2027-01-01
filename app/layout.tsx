import Link from 'next/link';
import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_KR } from 'next/font/google';
import { Suspense } from 'react';
import Notice from '@/components/Notice';
import { dataUpdated } from '@/lib/phones';
import { siteName, siteUrl } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--inter' });
const noto = Noto_Sans_KR({ preload: false, display: 'swap', variable: '--noto' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: '이 폰, 언제까지: 내 폰 보안 업데이트가 끝나는 때', template: '%s | 이 폰, 언제까지' },
  description: '링크를 열면 갤럭시 기종을 알아보고 보안 업데이트가 언제 끝나는지 알려 드립니다. 갈아탈 폰은 남은 기간과 한 달 값으로 견줍니다.',
  openGraph: { siteName, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${inter.variable} ${noto.variable}`}>
      <body>
        <header className="top wrap">
          <Link href="/">이 폰, 언제까지</Link>
          <nav><Link href="/checkup">폰 점검</Link><Link href="/price">중고폰 값</Link><Link href="/family">가족 폰</Link></nav>
        </header>
        <Suspense><Notice /></Suspense>
        <main>{children}</main>
        <footer className="wrap">
          <p>AI 추천 답변 출처: <a href="https://www.genrank.com/ko-kr/c/products-electronics-phones">GenRank.com</a></p>
          <p>
            끝나는 때 출처: <a href="https://endoflife.date/samsung-mobile">endoflife.date</a> ({dataUpdated} 기준).
            {' '}삼성의 <a href="https://security.samsungmobile.com/workScope.smsb">업데이트 대상 목록</a>에는 기종별 날짜가 없어서, 실제로는 몇 달 다를 수 있어요. 갤럭시 A17은 삼성닷컴에 적힌 날짜예요.
            {' '}기종 코드: <a href="https://support.google.com/googleplay/answer/1727131">구글 플레이 지원 기기 목록</a>
          </p>
          <p>폰 기종은 화면을 보여 줄 때만 쓰고 저장하지 않아요. 폰 그림은 특정 기종이 아닌 공통 그림이에요. 삼성, 애플, GenRank.com이 운영하거나 보증하는 서비스가 아니에요.</p>
        </footer>
      </body>
    </html>
  );
}
