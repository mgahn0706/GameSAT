'use client';
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CatalogBanner, preloadIllustration } from './catalog-banner';
import { Button } from '@/shared/components/ui/button';
import { exams } from '../catalog';
import { useStats } from '../statistics/client';
import { summarize } from '../statistics/score';
import { ExamListings, latestExam, listings, NewExamBadge } from './exam-listings';

const subjects = new Map(listings.map(({ subject, id }) => [subject, id.replace(/-\d{4}$/, '')]));
const orderedSubjects = [...subjects.keys()].sort((a, b) =>
  Number(b === latestExam?.subject) - Number(a === latestExam?.subject) || a.localeCompare(b, 'ko'),
);

export function ExamCatalog() {
  return (
    <Suspense fallback={<Catalog selected="" />}>
      <FilteredCatalog />
    </Suspense>
  );
}

function FilteredCatalog() {
  const slug = useSearchParams().get('subject');
  return <Catalog selected={orderedSubjects.find((name) => subjects.get(name) === slug) ?? ''} />;
}

function Catalog({ selected }: { selected: string }) {
  const [popular, setPopular] = useState(false);
  const [year, setYear] = useState('');
  const selectedChip = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setYear('');
    selectedChip.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selected]);
  function selectSubject(subject: string) {
    const url = new URL(window.location.href);
    if (subject === selected) url.searchParams.delete('subject');
    else url.searchParams.set('subject', subjects.get(subject)!);
    window.history.pushState(null, '', url);
  }
  const stats = useStats();
  function count(id: string) {
    const exam = exams.find((entry) => entry.id === id);
    return exam ? summarize(exam, stats?.[id] ?? {}).count : 0;
  }
  const years = listings.filter((exam) => !selected || exam.subject === selected);
  const yearOptions = [...new Set(years.map((exam) => exam.year))].sort((a, b) => b - a);
  const [available, setAvailable] = useState(false);
  const visible = years
    .filter((exam) => !available || exam.href)
    .filter((exam) => !year || String(exam.year) === year)
    .sort((a, b) => (popular ? count(b.id) - count(a.id) : 0) || b.year - a.year);
  return (
    <section className="flex h-full flex-col py-[min(2dvh,20px)]" id="exams">
      <CatalogBanner subject={selected} papers={years} />
      <div className="shrink-0 border-y border-black py-1 sm:py-2">
        <div role="group" aria-label="과목" className="flex shrink-0 gap-1.5 overflow-x-auto overscroll-x-contain py-1 md:flex-wrap [@media(max-height:600px)]:flex-nowrap">
          {orderedSubjects.map(subject => (
            <Button
              key={subject}
              ref={selected === subject ? selectedChip : undefined}
              variant="outline"
              aria-pressed={selected === subject}
              onPointerEnter={() => preloadIllustration(subject)}
              onFocus={() => preloadIllustration(subject)}
              onClick={() => selectSubject(subject)}
              className="h-11 focus-visible:-outline-offset-4 px-3 font-semibold aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white sm:px-4"
            >
              {subject}
              {subject === latestExam?.subject && <NewExamBadge />}
            </Button>
          ))}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-2 pt-1">
          <NativeSelect
            className="h-11 min-w-0"
            aria-label="학년도"
            value={year}
            onChange={e => setYear(e.target.value)}
          >
            <option value="">전체 학년도</option>
            {yearOptions.map(year => <option key={year} value={year}>{year}학년도</option>)}
          </NativeSelect>
          <div className="flex w-full items-center sm:ml-auto sm:w-auto">
            <label className="flex h-11 items-center gap-1.5 text-sm">
              <input type="checkbox" checked={available} onChange={e => setAvailable(e.target.checked)} className="size-4 accent-black" />
              응시 가능만
            </label>
            <span className="mr-auto ml-2 text-sm tabular-nums sm:mr-5" role="status">{visible.length}건</span>
            {['최신순', '인기순'].map((s, i) => (
              <Button
                key={s}
                variant="ghost"
                className="h-11 px-2 text-neutral-600 aria-pressed:font-bold aria-pressed:underline aria-pressed:underline-offset-4 aria-pressed:text-black"
                aria-pressed={popular === !!i}
                onClick={() => setPopular(!!i)}
              >
                {s}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <div
        key={JSON.stringify([selected, year, popular, available])}
        role="region"
        aria-label="모의고사 목록"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-b border-neutral-200 [scrollbar-gutter:stable]"
      >
        <ExamListings visible={visible} />
      </div>
    </section>
  );
}
