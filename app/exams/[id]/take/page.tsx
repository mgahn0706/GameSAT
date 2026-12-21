import { getExam, staticParams } from '@/features/catalog';
import { Session } from '@/features/session/session';
export const metadata = { robots: { index: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return staticParams();
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Session exam={await getExam(params)} />;
}
