'use client';
import { useState } from 'react';
import { CatalogBanner } from './catalog-banner';
import { Search } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { exams } from '../catalog';
import { useStats } from '../statistics/client';
import { summarize } from '../statistics/score';
import { ExamListings, listings } from './exam-listings';

export function ExamCatalog() {
  const [search, setSearch] = useState('');
  const [popular, setPopular] = useState(false);
  const [filters, setFilters] = useState({ subject: '', year: '' });
  const stats = useStats();
  function count(id: string) {
    const exam = exams.find((entry) => entry.id === id);
    return exam ? summarize(exam, stats?.[id] ?? {}).count : 0;
  }
  const years = listings.filter((exam) => !filters.subject || exam.subject === filters.subject);
  const options = {
    subject: [...new Set(listings.map((exam) => exam.subject))].sort((a, b) =>
      a.localeCompare(b, 'ko'),
    ),
    year: [...new Set(years.map((exam) => exam.year))].sort((a, b) => b - a),
  };
  const [available, setAvailable] = useState(false);
  const visible = years
    .filter((exam) => !available || exam.href)
    .filter((exam) => !filters.year || String(exam.year) === filters.year)
    .filter((exam) =>
      [exam.category, exam.subject, exam.title]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => (popular ? count(b.id) - count(a.id) : 0) || b.year - a.year);
  return (
    <section className="flex h-full flex-col py-[min(2dvh,20px)]" id="exams">
      <CatalogBanner subject={filters.subject} papers={years} />
      <div className="shrink-0 border-y border-black py-1 sm:py-2">
        <div role="group" aria-label="과목" className="flex shrink-0 gap-1.5 overflow-x-auto overscroll-x-contain py-1 md:flex-wrap [@media(max-height:600px)]:flex-nowrap">
          {options.subject.map(subject => (
            <Button
              key={subject}
              variant="outline"
              aria-pressed={filters.subject === subject}
              onClick={() => {
                setFilters({ subject: filters.subject === subject ? '' : subject, year: '' });
                setSearch('');
              }}
              className="h-11 focus-visible:-outline-offset-4 px-3 font-semibold aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white sm:px-4"
            >
              {subject}
            </Button>
          ))}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-2 pt-1">
          <select
            className="h-11 min-w-0"
            aria-label="학년도"
            value={filters.year}
            onChange={e => setFilters({ ...filters, year: e.target.value })}
          >
            <option value="">전체 학년도</option>
            {options.year.map(year => <option key={year} value={year}>{year}학년도</option>)}
          </select>
          <label className="flex min-w-0 flex-1 items-center gap-2 border px-3 sm:max-w-64">
            <Search size={17} />
            <input
              className="h-11 w-full min-w-0"
              type="search"
              placeholder="시험 검색"
              aria-label="시험 검색"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>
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
        key={JSON.stringify([filters, search, popular, available])}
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
