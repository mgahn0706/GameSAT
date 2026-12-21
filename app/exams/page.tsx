import { pageMetadata } from '@/app/site';
import { ExamCatalog } from '@/features/home/exam-catalog';
import { PublicShell } from '@/features/home/public-shell';

export const metadata = pageMetadata(
  '/exams',
  '과목별 모의고사 · GameSAT 고인물능력시험',
  '게임, 음악, 영화 분야의 고인물능력시험을 과목과 학년도별로 찾아보고 온라인으로 응시하세요.',
);

export default function Page() {
  return (
    <PublicShell section="exams" fitViewport>
      <div className="page-shell h-full">
        <ExamCatalog />
      </div>
    </PublicShell>
  );
}
