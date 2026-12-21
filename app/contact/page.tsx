import { pageMetadata } from '@/app/site';
import { PublicShell } from '@/features/home/public-shell';

export const metadata = pageMetadata(
  '/contact',
  '기타 문의 · GameSAT',
  'GameSAT 고인물능력시험 문항 오류 제보와 기타 문의 방법을 안내합니다.',
);

export default function Page() {
  return (
    <PublicShell section="contact">
      <section className="page-shell py-10 sm:py-14">
        <h1 className="text-3xl font-extrabold">기타 문의</h1>
        <p className="mt-3 mb-6 text-sm text-muted-foreground">
          문제 오류를 제보할 때는 과목, 학년도, 문항 번호를 함께 알려 주세요.
        </p>
        <ul className="max-w-xl border-t-2 border-black">
          <li className="border-b py-4">
            <a
              className="flex items-center justify-between gap-3 hover:underline"
              href="mailto:mgahn0706@snu.ac.kr"
            >
              <span>이메일 문의</span>
              <span className="text-sm text-muted-foreground">mgahn0706@snu.ac.kr</span>
            </a>
          </li>
        </ul>
      </section>
    </PublicShell>
  );
}
