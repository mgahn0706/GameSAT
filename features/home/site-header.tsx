import { BookOpenCheck, ArrowUpRight } from 'lucide-react';
export function SiteHeader() {
  return (
    <header className="border-b bg-white">
      <div className="page-shell flex items-center justify-between h-17">
        <a
          href="/"
          className="flex gap-2 items-center font-extrabold text-xl tracking-tight text-primary"
        >
          <BookOpenCheck />
          GameSAT
        </a>
        <nav className="flex gap-6 text-sm font-semibold">
          <a href="/#exams">모의고사</a>
          <a href="/#guide" className="hidden sm:inline">
            응시 안내
          </a>
          <a href="https://gamesat.tistory.com/" className="flex items-center gap-1">
            티스토리 <ArrowUpRight size={15} />
          </a>
        </nav>
      </div>
    </header>
  );
}
