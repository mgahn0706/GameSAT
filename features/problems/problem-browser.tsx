'use client';

import { NativeSelect } from "@/shared/components/ui/native-select";
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { choice, correct } from '../statistics/score';
import { useQuestionStats, type QuestionStats } from '../statistics/client';
import { exams } from '../catalog';
import { QuestionSkeleton, RateSkeleton } from '../session/question-skeleton';
import { QuestionPreview, useExamDocument, Viewer } from '../session/viewer';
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
const gap = 12;
const alphabetic = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ko'));
const subjects = alphabetic(problems.map(({ exam }) => exam.subject));

type Stats = QuestionStats | null | undefined;

function WrongRate({ item, stats }: { item: Problem; stats: Stats }) {
  const tally = stats?.[item.exam.id]?.[item.index];
  if (stats === undefined) return <RateSkeleton />;
  const rate = tally?.total ? (100 * tally.wrong / tally.total).toFixed(1) + '%' : null;
  return (
    <span className="text-xs tabular-nums text-muted-foreground">
      오답률 {rate ?? (stats === null ? '—' : '집계 전')}
    </span>
  );
}

function RevealAnswer({ item }: { item: Problem }) {
  const [shown, setShown] = useState(false);
  return (
    <button
      type="button"
      className="min-h-9 px-2 text-sm font-semibold text-(--brand-purple) hover:bg-muted"
      aria-expanded={shown}
      onClick={() => setShown(!shown)}
    >
      {shown ? '정답 ' + choice(item.exam.answers[item.index]) : '정답 보기'}
    </button>
  );
}

function Practice({ item, stats }: { item: Problem; stats: Stats }) {
  const [picked, setPicked] = useState<number>();
  const answer = item.exam.answers[item.index];
  const tally = stats?.[item.exam.id]?.[item.index];
  return (
    <div className="border-t px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div className="flex gap-1" role="group" aria-label="연습 답안">
          {[1, 2, 3, 4, 5].map(n => (
            <Button key={n} size="icon" variant={picked === n ? 'default' : 'outline'}
              aria-pressed={picked === n} aria-label={n + '번 선택'} onClick={() => setPicked(n)}>
              {n}
            </Button>
          ))}
        </div>
        <div role="status" className="text-sm font-bold">
          {picked ? (
            <span>{correct(answer, picked) ? '정답입니다' : '오답입니다'} · 정답 {choice(answer)}</span>
          ) : <RevealAnswer item={item} />}
        </div>
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        <WrongRate item={item} stats={stats} />
        {tally?.total ? ` · 첫 응시 ${tally.total}건 중 오답 ${tally.wrong}건 (미응답 포함)`
          : stats === null ? ' · 통계 서버에 연결할 수 없습니다.' : null}
      </div>
    </div>
  );
}

function ExamCards({ items, onOpen, stats }: {
  items: Problem[];
  onOpen: (item: Problem) => void;
  stats: Stats;
}) {
  const exam = items[0].exam;
  const { doc, error } = useExamDocument(exam);
  return items.map((item) => (
    <li key={item.number} className="flex min-h-0 flex-col border bg-white hover:border-black">
      <button
        className="group flex min-h-0 flex-1 flex-col [@media(max-height:500px)]:flex-row text-left focus-visible:-outline-offset-2"
        onClick={() => onOpen(item)}
      >
        <span className="flex w-full items-center gap-2 border-b bg-muted px-3 py-2 text-sm group-hover:bg-accent [@media(max-height:500px)]:w-32 [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-1 [@media(max-height:500px)]:border-r [@media(max-height:500px)]:border-b-0">
          <span className="text-xs tabular-nums text-muted-foreground">{exam.year}학년도</span>
          <span className="truncate font-semibold">{exam.subject}</span>
          <span className="ml-auto shrink-0 font-bold tabular-nums [@media(max-height:500px)]:ml-0">{item.number}번</span>
          <ChevronRight size={15} className="[@media(max-height:500px)]:hidden" aria-hidden />
        </span>
        <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden p-2">
          {doc ? (
            <QuestionPreview doc={doc} region={exam.regions[item.index]} />
          ) : error ? (
            <span className="grid h-full place-items-center text-xs text-muted-foreground">
              미리보기 불가 · 상세 보기
            </span>
          ) : <QuestionSkeleton />}
        </div>
      </button>
      <div className="flex shrink-0 items-center justify-between border-t pl-3 pr-1">
        <WrongRate item={item} stats={stats} />
        <RevealAnswer item={item} />
      </div>
    </li>
  ));
}

export function ProblemBrowser() {
  const stats = useQuestionStats();
  const [filters, setFilters] = useState(initial);
  const [offset, setOffset] = useState(0);
  const [layout, setLayout] = useState({ columns: 1, rows: 1, height: 200 });
  const pageSize = layout.columns * layout.rows;
  const list = useRef<HTMLDivElement>(null);
  const pagination = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!list.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const available = entry.contentRect.height - (pagination.current?.offsetHeight ?? 0);
      const columns = Math.min(3, Math.max(1, Math.floor((entry.contentRect.width + gap) / (280 + gap))));
      const rows = Math.max(1, Math.floor((available + gap) / (200 + gap)));
      const height = Math.floor((available + gap) / rows) - gap;
      setLayout({ columns, rows, height: Math.max(72, Math.min(360, height)) });
    });
    observer.observe(list.current);
    return () => observer.disconnect();
  }, []);
  const page = Math.floor(offset / pageSize);
  const [active, setActive] = useState<Problem | null>(null);
  function openProblem(problem: Problem) {
    setActive(problem);
    dialog.current?.showModal();
  }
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
    .sort(
      (a, b) =>
        (filters.order === 'oldest' ? a.exam.year - b.exam.year : b.exam.year - a.exam.year) ||
        a.exam.subject.localeCompare(b.exam.subject, 'ko') ||
        a.number - b.number,
    );
  const totalPages = Math.ceil(results.length / pageSize);
  const visible = results.slice(page * pageSize, (page + 1) * pageSize);

  const groups = Object.groupBy(visible, (item) => item.exam.id);

  function update(patch: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setOffset(0);
  }

  if (!problems.length)
    return <p className="mt-4 text-muted-foreground">등록된 문항이 없습니다.</p>;

  return (
    <section className="mt-2 [@media(max-height:500px)]:mt-0 flex min-h-0 flex-1 flex-col border-t-2 border-black">
      <div className="grid grid-cols-2 gap-2 py-2 sm:grid-cols-3 [@media(max-height:360px)]:grid-cols-6 [@media(min-height:361px)_and_(max-height:500px)]:grid-cols-3 [@media(max-height:500px)]:[&_select]:h-8 lg:grid-cols-6 [&_input]:min-w-0 [&_input]:border [&_input]:px-2 [&_input]:text-sm">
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
        </NativeSelect>
      </div>

      <p className="border-b pb-2 [@media(max-height:500px)]:pb-0 text-sm text-muted-foreground" aria-live="polite">
        {results.length}문항
      </p>
      <div ref={list} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 overflow-y-auto">
          {visible.length ? (
            <ul
              className="grid"
              style={{
                gap,
                gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))`,
                gridAutoRows: layout.height,
              }}
            >
              {Object.entries(groups).map(([id, items]) => (
                <ExamCards key={id} items={items!} stats={stats} onOpen={openProblem} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center">조건에 맞는 문항이 없습니다.</p>
          )}
        </div>
        <div ref={pagination} className="h-12 shrink-0">
          {totalPages > 1 && (
            <nav
              className="flex items-center justify-center gap-3 py-1.5 text-sm"
              aria-label="문제 목록 페이지"
            >
              <Button
                size="icon"
                variant="outline"
                aria-label="이전 목록"
                disabled={!page}
                onClick={() => setOffset((page - 1) * pageSize)}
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
                onClick={() => setOffset((page + 1) * pageSize)}
              >
                <ChevronRight />
              </Button>
            </nav>
          )}
        </div>
      </div>
      <dialog
        ref={dialog}
        onClose={() => setActive(null)}
        aria-labelledby="selected-problem"
        className="m-auto w-[min(94vw,54rem)] overflow-auto border bg-white text-foreground backdrop:bg-black/50"
      >
        {active && (
          <>
            <header className="flex items-center justify-between gap-3 border-b px-3 py-2">
              <h2 id="selected-problem" className="text-sm sm:text-base">
                {active.exam.year}학년도 · {active.exam.subject} · {active.number}번
              </h2>
              <Button
                size="icon"
                variant="ghost"
                aria-label="닫기"
                onClick={() => dialog.current?.close()}
              >
                <X />
              </Button>
            </header>
            <div className="session single" style={{ height: 'clamp(140px, 90dvh - 162px, 38rem)' }}>
              <Viewer
                key={active.exam.id}
                exam={active.exam}
                index={active.index}
                single
                jump={0}
              />
            </div>
            <Practice item={active} stats={stats} />
          </>
        )}
      </dialog>
    </section>
  );
}
