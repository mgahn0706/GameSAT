import { pageMetadata } from '@/app/site';
import { PublicShell } from '@/features/home/public-shell';
import { ProblemBrowser } from '@/features/problems/problem-browser';

export const metadata = pageMetadata(
  '/problems',
  '기출문제 모아보기 · GameSAT 고인물능력시험',
  '고인물능력시험 기출문제를 분야, 과목, 학년도, 문항 번호로 골라 풀고 정답과 오답률을 확인하세요.',
);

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
