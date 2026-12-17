import { BookOpenCheck } from 'lucide-react';
import Link from 'next/link';

const sections = [
  { id: 'home', label: '홈', href: '/' },
  { id: 'exams', label: '모의고사', href: '/exams' },
  { id: 'problems', label: '문제 모아보기', href: '/problems' },
  { id: 'contact', label: '기타 문의', href: '/contact' },
] as const;

export type SiteSection = (typeof sections)[number]['id'];

export function SiteHeader({ section = 'exams' }: { section?: SiteSection }) {
  return (
    <header className="border-b bg-white">
      <div className="page-shell flex flex-col gap-1 pt-3 sm:min-h-16 sm:flex-row sm:items-stretch sm:justify-between sm:pt-0">
        <Link
          href="/"
          className="flex w-fit items-center gap-2 text-xl font-extrabold tracking-tight"
        >
          <BookOpenCheck size={21} aria-hidden="true" />
          GameSAT
        </Link>
        <nav aria-label="주 메뉴" className="flex justify-between gap-2 text-sm sm:gap-6">
          {sections.map(({ id, label, href }) => (
            <Link
              key={id}
              href={href}
              aria-current={section === id ? 'page' : undefined}
              className="flex min-h-11 items-center border-b-2 border-transparent whitespace-nowrap hover:text-primary aria-[current=page]:border-current aria-[current=page]:font-bold"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
