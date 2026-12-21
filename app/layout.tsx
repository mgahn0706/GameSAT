import { site } from './site';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
export const metadata: Metadata = {
  metadataBase: site,
  title: 'GameSAT · 고인물능력시험',
  description: '게임, 음악, 영화로 만나는 온라인 모의고사',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="overscroll-y-none">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
