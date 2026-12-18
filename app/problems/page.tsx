import type { Metadata } from 'next';
import { PublicShell } from '@/features/home/public-shell';
import { ProblemBrowser } from '@/features/problems/problem-browser';

export const metadata: Metadata = { title: '문제 모아보기 · GameSAT' };

export default function Page() {
  return (
    <PublicShell section="problems" fitViewport>
      <div className="page-shell flex h-full flex-col pt-[min(2dvh,20px)] [@media(max-height:500px)]:pt-0">
        <h1 className="text-2xl font-extrabold sm:text-3xl [@media(max-height:500px)]:sr-only">문제 모아보기</h1>
        <ProblemBrowser />
      </div>
    </PublicShell>
  );
}
