import type { Metadata } from 'next';
import { PublicShell } from '@/features/home/public-shell';
import { ProblemBrowser } from '@/features/problems/problem-browser';

export const metadata: Metadata = { title: '문제 모아보기 · GameSAT' };

export default function Page() {
  return (
    <PublicShell section="problems">
      <div className="page-shell py-10 sm:py-14">
        <h1 className="text-3xl font-extrabold">문제 모아보기</h1>
        <ProblemBrowser />
      </div>
    </PublicShell>
  );
}
