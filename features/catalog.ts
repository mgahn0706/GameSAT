import catalog from './catalog.generated.json';
export type Region = [number, number, number, number, number];
export type Answer = number | number[] | 'all';
export type Exam = {
  id: string;
  assetPath: string;
  title: string;
  year: number;
  category: string;
  subject: string;
  minutes: number;
  listening?: { videoId: string; lastQuestion: number };
  max: number;
  description: string;
  version: string;
  comment?: string;
  errata?: string[];
  source?: string;
  answers: Answer[];
  points: number[];
  regions: Region[];
  problems?: Record<string, { title: string; tags: string[] }>;
  cuts?: number[];
};
export const exams = catalog as unknown as Exam[];
export const paper = (exam: Exam) => exam.assetPath + '/paper.pdf';
export const thumbnail = (exam: Exam) => exam.assetPath + '/thumbnail.webp';
export const pathFor = (exam: Exam) => '/exams/' + exam.id;
export const staticParams = () => exams.map(({ id }) => ({ id }));
export async function getExam(params: Promise<{ id: string }>) {
  const { id } = await params;
  const exam = exams.find((e) => e.id === id);
  if (!exam) {
    const { notFound } = await import('next/navigation');
    return notFound();
  }
  return exam;
}
