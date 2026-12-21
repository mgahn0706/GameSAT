import { getExam, staticParams } from '@/features/catalog';
import { Result } from '@/features/results/result';
export const metadata = { robots: { index: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return staticParams();
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Result exam={await getExam(params)} />;
}
