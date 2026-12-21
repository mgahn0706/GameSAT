import { pageMetadata } from '@/app/site';
import { getExam, pathFor, staticParams, thumbnail } from '@/features/catalog';
import { Detail } from '@/features/home/detail';
export const dynamicParams = false;
export function generateStaticParams() {
  return staticParams();
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const exam = await getExam(params);
  return pageMetadata(
    pathFor(exam),
    `${exam.subject} ${exam.year}학년도 고인물능력시험 · GameSAT`,
    `${exam.year}학년도 ${exam.category}탐구영역 ${exam.subject} 모의고사입니다. ${exam.minutes}분 동안 ${exam.regions.length}문항을 풀고 채점 결과와 성적표를 확인하세요. ${exam.description}`.trim(),
    thumbnail(exam),
  );
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Detail exam={await getExam(params)} />;
}
