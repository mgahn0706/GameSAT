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
    tags: exam.problems?.[index + 1]?.tags ?? [],
  })),
);
type Problem = (typeof problems)[number];
type Filters = {
  subject: string;
  year: string;
  number: string;
  tag: string;
  category: string;
  order: string;
};
const initial: Filters = { subject: '', year: '', number: '', tag: '', category: '', order: 'recent' };
const gap = 12;
const alphabetic = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ko'));
const categories = alphabetic(exams.map(exam => exam.category));

type Stats = QuestionStats | null | undefined;

function wrongRate(item: Problem, stats: Stats) {
  const tally = stats?.[item.exam.id]?.[item.index];
  return tally?.total ? tally.wrong / tally.total : null;
}

function compareProblems(a: Problem, b: Problem, order: string, stats: Stats) {
  if (order === 'wrongHigh' || order === 'wrongLow') {
    const left = wrongRate(a, stats);
    const right = wrongRate(b, stats);
    if (left !== right) {
      if (left === null) return 1;
      if (right === null) return -1;
      return order === 'wrongHigh' ? right - left : left - right;
    }
  }
  return (
    (order === 'points' ? b.exam.points[b.index] - a.exam.points[a.index] : 0) ||
    (order === 'oldest' ? a.exam.year - b.exam.year : b.exam.year - a.exam.year) ||
    a.exam.subject.localeCompare(b.exam.subject, 'ko') ||
    a.number - b.number
  );
}

function WrongRate({ item, stats }: { item: Problem; stats: Stats }) {
  if (stats === undefined) return <RateSkeleton />;
  const fraction = wrongRate(item, stats);
  const rate = fraction === null ? null : (fraction * 100).toFixed(1) + '%';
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
        {tally?.total ? ` · 제출 ${tally.total}건 중 오답 ${tally.wrong}건 (미응답 포함)`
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
        <span className="flex w-full items-center gap-2 border-b bg-muted max-sm:gap-1 max-sm:px-1.5 max-sm:py-1 max-sm:text-xs px-3 py-2 text-sm group-hover:bg-accent [@media(max-height:500px)]:w-24 [@media(max-height:500px)]:py-0 [@media(max-height:500px)]:[&>span]:max-w-full [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-1 [@media(max-height:500px)]:border-r [@media(max-height:500px)]:border-b-0">
          <span className="text-xs tabular-nums text-muted-foreground">{exam.year}<span className="max-sm:hidden">학년도</span></span>
          <span className="truncate font-semibold">{exam.subject}</span>
          <span className="ml-auto shrink-0 font-bold tabular-nums [@media(max-height:500px)]:ml-0">{item.number}번</span>
          <ChevronRight size={15} className="max-sm:hidden [@media(max-height:500px)]:hidden" aria-hidden />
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
      <div className="flex shrink-0 items-center justify-between border-t pl-3 pr-1 max-sm:px-1 max-sm:[&_button]:px-0 max-sm:[&_button]:text-xs max-sm:[&_span]:text-[11px]">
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
      const compact = entry.contentRect.width < 572;
      const columns = entry.contentRect.width >= 864 ? 3 : 2;
      const rows = Math.max(1, Math.floor((available + gap) / ((compact ? 155 : 200) + gap)));
      const height = Math.floor((available + gap) / rows) - gap;
      setLayout({ columns, rows, height: Math.max(96, Math.min(360, height)) });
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

  const inCategory = problems.filter(({ exam }) => !filters.category || exam.category === filters.category);
  const subjects = alphabetic(inCategory.map(({ exam }) => exam.subject));
  const inSubject = inCategory.filter(
    ({ exam }) => !filters.subject || exam.subject === filters.subject,
  );
  const years = [...new Set(inSubject.map(({ exam }) => exam.year))].sort((a, b) => b - a);
  const inYear = inSubject.filter(
    ({ exam }) => !filters.year || String(exam.year) === filters.year,
  );
  const tags = filters.subject ? alphabetic(inYear.flatMap((problem) => problem.tags)) : [];
  const tagged = inYear.filter(problem => !filters.tag || problem.tags.includes(filters.tag));
  const numbers = [...new Set(tagged.map(problem => problem.number))].sort((a, b) => a - b);
  const results = tagged
    .filter(problem => !filters.number || String(problem.number) === filters.number)
    .sort((a, b) => compareProblems(a, b, filters.order, stats));
  const totalPages = Math.ceil(results.length / pageSize);
  const visible = results.slice(page * pageSize, (page + 1) * pageSize);

  // Only adjacent cards can share a PDF without changing the sorted reading order.
  const groups: Problem[][] = [];
  for (const item of visible) {
    const last = groups.at(-1);
    if (last && last[0].exam === item.exam) last.push(item);
    else groups.push([item]);
  }

  function update(patch: Partial<Filters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setOffset(0);
  }

  if (!problems.length)
    return <p className="mt-4 text-muted-foreground">등록된 문항이 없습니다.</p>;

  return (
    <section className="mt-2 [@media(max-height:500px)]:mt-0 flex min-h-0 flex-1 flex-col border-t-2 border-black">
      <div className={`grid grid-cols-2 gap-2 py-2 [@media(max-height:500px)]:grid-cols-4 [@media(max-height:500px)]:py-0 [@media(max-height:500px)]:[&_select]:h-8 ${tags.length ? 'sm:grid-cols-5' : 'sm:grid-cols-4'}`}>
        <NativeSelect
          aria-label="분야"
          value={filters.category}
          onChange={e => update({ ...initial, category: e.target.value, order: filters.order })}
        >
          <option value="">전체 분야</option>
          {categories.map(category => <option key={category}>{category}</option>)}
        </NativeSelect>
        <NativeSelect
          aria-label="게임·과목"
          value={filters.subject}
          onChange={(e) => update({ subject: e.target.value, year: '', tag: '', number: '' })}
        >
          <option value="">전체 게임·과목</option>
          {subjects.map((subject) => (
            <option key={subject}>{subject}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="학년도"
          value={filters.year}
          onChange={(e) => update({ year: e.target.value, tag: '', number: '' })}
        >
          <option value="">전체 학년도</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}학년도
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="문항 번호"
          value={filters.number}
          onChange={e => update({ number: e.target.value })}
        >
          <option value="">전체 번호</option>
          {numbers.map(n => <option key={n} value={n}>{n}번</option>)}
        </NativeSelect>
        {tags.length > 0 && (
          <NativeSelect
            aria-label="태그"
            value={filters.tag}
            onChange={(e) => update({ tag: e.target.value, number: '' })}
          >
            <option value="">전체 태그</option>
            {tags.map((tag) => (
              <option key={tag}>{tag}</option>
            ))}
          </NativeSelect>
        )}
      </div>
      <div className="mb-2 flex items-center gap-3 text-sm [@media(max-height:500px)]:mb-0">
        <span aria-live="polite" className="font-semibold">{results.length}문항</span>
        <button type="button" className="min-h-8 text-xs text-muted-foreground underline disabled:opacity-50"
          disabled={!filters.tag && !filters.category && !filters.subject && !filters.year && !filters.number && filters.order === initial.order}
          onClick={() => { setFilters(initial); setOffset(0); }}>
          초기화
        </button>
        <div className="ml-auto">
          <NativeSelect
            aria-label="정렬" className="h-8 text-xs"
            value={filters.order}
            onChange={(e) => update({ order: e.target.value })}
          >
            <option value="recent">최신 학년도순</option>
            <option value="wrongHigh" disabled={!stats}>오답률 높은 순</option>
            <option value="wrongLow" disabled={!stats}>오답률 낮은 순</option>
            <option value="points">배점 높은 순</option>
            <option value="oldest">오래된 학년도순</option>
          </NativeSelect>
        </div>
      </div>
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
              {groups.map((items) => (
                <ExamCards key={items[0].exam.id + '-' + items[0].number} items={items} stats={stats} onOpen={openProblem} />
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
