import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const ogSize = { width: 1200, height: 630 };

// 그림에 쓰는 글자만 담은 글꼴을 받는다.
async function font(text: string) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(text)}`)).text();
  const url = /src: url\((.+?)\) format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
  if (!url) throw new Error('공유 그림 글꼴을 받지 못했습니다');
  return (await fetch(url)).arrayBuffer();
}

export async function ogImage({ title, big, line, art = 'row', red = false }: { title: string; big: string; line: string; art?: 'row' | 'square'; red?: boolean }) {
  const phone = await readFile(join(process.cwd(), 'assets', `phone-${art}.png`), 'base64');
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 84px 0 76px', background: '#f4f4f3', color: '#17191c', fontFamily: 'Noto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', width: 690 }}>
        <div style={{ fontSize: 46, lineHeight: 1.35 }}>{title}</div>
        <div style={{ fontSize: /\d/.test(big) ? 156 : 88, lineHeight: 1.3, letterSpacing: '-0.05em', color: red ? '#cf3a24' : '#17191c' }}>{big}</div>
        <div style={{ fontSize: 36, lineHeight: 1.4, color: '#5c6066', marginTop: 12 }}>{line}</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/png;base64,${phone}`} width={298} height={560} alt="" />
    </div>,
    { ...ogSize, fonts: [{ name: 'Noto', data: await font(title + big + line), weight: 700, style: 'normal' }] },
  );
}
