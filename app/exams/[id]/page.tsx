import { getExam, staticParams } from '@/features/catalog';
import { Detail } from '@/features/home/detail';
export const dynamicParams = false;
export function generateStaticParams() {
  return staticParams();
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Detail exam={await getExam(params)} />;
}
