import type { Metadata } from 'next';
import { ExamCatalog } from '@/features/home/exam-catalog';
import { PublicShell } from '@/features/home/public-shell';

export const metadata: Metadata = { title: '모의고사 · GameSAT' };

export default function Page() {
  return (
    <PublicShell section="exams" fitViewport>
      <div className="page-shell h-full">
        <ExamCatalog />
      </div>
    </PublicShell>
  );
}
