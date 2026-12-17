'use client';

import { NativeSelect } from "@/shared/components/ui/native-select";
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { exams } from '../catalog';
import { Viewer } from '../session/viewer';
import '../session/session.css';

const problems = exams.flatMap((exam) =>
  exam.regions.map((_, index) => ({
    exam,
    index,
    number: index + 1,
    title: exam.problems?.[index + 1]?.title ?? `${index + 1}번 문제`,
    tags: exam.problems?.[index + 1]?.tags ?? [],
  })),
);
type Problem = (typeof problems)[number];
type Filters = {
  subject: string;
  year: string;
  number: string;
  tag: string;
  query: string;
  order: string;
};
const initial: Filters = { subject: '', year: '', number: '', tag: '', query: '', order: 'recent' };
const pageSize = 10;
const alphabetic = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ko'));
const subjects = alphabetic(problems.map(({ exam }) => exam.subject));

export function ProblemBrowser() {
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(0);
  const [active, setActive] = useState<Problem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const inSubject = problems.filter(
    ({ exam }) => !filters.subject || exam.subject === filters.subject,
  );
  const years = [...new Set(inSubject.map(({ exam }) => exam.year))].sort((a, b) => b - a);
  const inYear = inSubject.filter(
    ({ exam }) => !filters.year || String(exam.year) === filters.year,
  );
  const tags = alphabetic(inYear.flatMap((problem) => problem.tags));
  const query = filters.query.trim().toLowerCase();
  const results = inYear
    .filter(
      (problem) =>
        (!filters.number || String(problem.number) === filters.number) &&
        (!filters.tag || problem.tags.includes(filters.tag)) &&
        [problem.title, problem.exam.subject, ...problem.tags]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) =>
      filters.order === 'number'
        ? a.number - b.number || b.exam.year - a.exam.year
        : (filters.order === 'oldest' ? a.exam.year - b.exam.year : b.exam.year - a.exam.year) ||
          a.number - b.number,
    );
  const totalPages = Math.ceil(results.length / pageSize);
  const visible = results.slice(page * pageSize, (page + 1) * pageSize);

  function update(patch: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
  }

  if (!problems.length)
    return <p className="mt-4 text-muted-foreground">등록된 문항이 없습니다.</p>;

  return (
    <section className="mt-6 border-t-2 border-black">
      <div className="grid grid-cols-2 gap-2 py-4 sm:grid-cols-3 lg:grid-cols-6 [&_input]:min-w-0 [&_input]:border [&_input]:px-2 [&_input]:text-sm">
        <NativeSelect
          aria-label="게임·과목"
          value={filters.subject}
          onChange={(e) => update({ subject: e.target.value, year: '', tag: '' })}
        >
          <option value="">전체 게임·과목</option>
          {subjects.map((subject) => (
            <option key={subject}>{subject}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="학년도"
          value={filters.year}
          onChange={(e) => update({ year: e.target.value, tag: '' })}
        >
          <option value="">전체 학년도</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}학년도
            </option>
          ))}
        </NativeSelect>
        <input
          aria-label="문항 번호"
          inputMode="numeric"
          placeholder="문항 번호"
          value={filters.number}
          onChange={(e) => update({ number: e.target.value.replace(/\D/g, '').replace(/^0+/, '') })}
        />
        <NativeSelect
          aria-label="태그"
          value={filters.tag}
          onChange={(e) => update({ tag: e.target.value })}
        >
          <option value="">전체 태그</option>
          {tags.map((tag) => (
            <option key={tag}>{tag}</option>
          ))}
        </NativeSelect>
        <input
          aria-label="문제 검색"
          type="search"
          placeholder="문제 제목·태그 검색"
          value={filters.query}
          onChange={(e) => update({ query: e.target.value })}
        />
        <NativeSelect
          aria-label="정렬"
          value={filters.order}
          onChange={(e) => update({ order: e.target.value })}
        >
          <option value="recent">최신 학년도순</option>
          <option value="oldest">오래된 학년도순</option>
          <option value="number">문항 번호순</option>
        </NativeSelect>
      </div>

      <p className="border-b pb-2 text-sm text-muted-foreground" aria-live="polite">
        {results.length}문항
      </p>
      {visible.length ? (
        <ul>
          {visible.map((problem) => (
            <li key={problem.exam.id + '-' + problem.number} className="border-b">
              <button
                className="grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 px-2 py-3 text-left hover:bg-muted"
                onClick={() => {
                  setActive(problem);
                  dialog.current?.showModal();
                }}
              >
                <span className="text-sm font-semibold tabular-nums">{problem.number}번</span>
                <span>
                  <span className="block font-semibold">{problem.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {problem.exam.subject} · {problem.exam.year}학년도
                  </span>
                  {!!problem.tags.length && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {problem.tags.join(' · ')}
                    </span>
                  )}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center">조건에 맞는 문항이 없습니다.</p>
      )}

      {totalPages > 1 && (
        <nav
          className="flex items-center justify-center gap-3 py-4 text-sm"
          aria-label="문제 목록 페이지"
        >
          <Button
            size="icon"
            variant="outline"
            aria-label="이전 목록"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span>
            {page + 1} / {totalPages}
          </span>
          <Button
            size="icon"
            variant="outline"
            aria-label="다음 목록"
            disabled={page + 1 === totalPages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </nav>
      )}

      <dialog
        ref={dialog}
        onClose={() => setActive(null)}
        aria-labelledby="selected-problem"
        className="m-auto w-[min(94vw,54rem)] overflow-hidden border bg-white text-foreground backdrop:bg-black/50"
      >
        {active && (
          <>
            <header className="flex items-center justify-between gap-3 border-b px-3 py-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  {active.exam.subject} · {active.exam.year}학년도
                </p>
                <h2 id="selected-problem" className="text-base">
                  {active.number}번 · {active.title}
                </h2>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="닫기"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </Button>
            </header>
            <div className="session single" style={{ height: 'min(70dvh, 38rem)' }}>
              <Viewer
                key={active.exam.id}
                exam={active.exam}
                index={active.index}
                single
                jump={0}
              />
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
