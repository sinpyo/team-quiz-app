import type { Metadata, Viewport } from 'next';
/* 글꼴: Pretendard. 한글 글자를 92조각으로 나눠 두어, 화면에 나온 글자가 든 조각만 내려받습니다.
   파일이 앱과 같이 올라가서(/_next/static) 인터넷이 끊겨도 한 번 받은 글꼴은 그대로 씁니다 */
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './krds.css';
import './base.css';

export const metadata: Metadata = {
  title: '단체 게임 퀴즈',
  description: '친구들끼리 모여서 하는 팀 대항 퀴즈. 화면에 띄워놓고 키보드로 넘기면 됩니다.',
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
