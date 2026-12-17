'use client';
import { useState, useEffect } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { exams, pathFor, type Exam } from '../catalog';
import { read } from '../session/storage';
import { useStats } from '../statistics/client';
import { summarize } from '../statistics/score';
import { SiteHeader } from './site-header';
import { Button } from '@/shared/components/ui/button';
import { CandidateGuide } from '../candidate-guide/candidate-guide';
import { ArchiveLinks } from '../exam-archive/exam-archive';
export function Home() {
  const [search, setSearch] = useState('');
  const [popular, setPopular] = useState(false);
  const [filters, setFilters] = useState({ category: '', subject: '', year: '' });
  const [recent, setRecent] = useState<Exam[]>([]);
  useEffect(() => setRecent(exams.filter((e) => read(e))), []);
  const stats = useStats();
  function total(e: Exam) {
    return summarize(e, stats?.[e.id] || {}).count;
  }
  const fields = { category: '영역', subject: '과목', year: '학년도' };
  const visible = exams
    .filter(
      (e) =>
        Object.entries(filters).every(([k, v]) => !v || String(e[k as keyof Exam]) === v) &&
        [e.title, e.subject, e.category]
          .join(' ')
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => (popular ? total(b) - total(a) : b.year - a.year));
  return (
    <>
      <SiteHeader />
      <main className="page-shell py-10 md:py-16">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">고인물능력시험</h1>
        <p className="mt-4 text-muted-foreground">게임, 음악, 영화로 만나는 나만의 모의고사</p>
        {recent.map((e) => {
          const a = read(e);
          return (
            a && (
              <a
                className="mt-5 flex flex-wrap gap-3 items-center justify-between bg-secondary p-4 text-primary font-semibold"
                key={e.id}
                href={pathFor(e) + (a.finished ? '/result' : '/take')}
              >
                {e.year} {e.subject} · {a.answers.filter(Boolean).length}/{e.answers.length}{' '}
                <span>{a.finished ? '성적표 보기' : '이어 풀기'} →</span>
              </a>
            )
          );
        })}
        <section className="my-10" id="exams">
          <div className="flex items-center justify-between">
            <h2>모의고사</h2>
            <div>
              {['최신순', '인기순'].map((s, i) => (
                <Button
                  key={s}
                  variant={popular === !!i ? 'secondary' : 'ghost'}
                  aria-pressed={popular === !!i}
                  onClick={() => setPopular(!!i)}
                >
                  {s}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 py-4">
            {(Object.keys(fields) as (keyof typeof fields)[]).map((key) => (
              <select
                className="grow sm:grow-0"
                aria-label={fields[key]}
                key={key}
                value={filters[key]}
                onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
              >
                <option value="">전체 {fields[key]}</option>
                {Array.from(new Set(exams.map((e) => e[key]))).map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            ))}
            <label className="flex items-center border rounded px-3 gap-2 w-full sm:w-auto sm:ml-auto">
              <Search size={17} />
              <input
                className="h-11 w-full"
                type="search"
                placeholder="시험 검색"
                aria-label="시험 검색"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          <div className="border-t-2 border-foreground">
            {visible.map((e) => (
              <a
                key={e.id}
                href={pathFor(e)}
                className="flex items-center gap-4 sm:gap-7 py-5 border-b hover:bg-muted"
              >
                <img
                  className="w-20 sm:w-26 border"
                  src={'/exams/' + e.id + '/thumbnail.webp'}
                  alt=""
                />
                <div className="flex-1">
                  <span className="text-sm font-semibold text-primary">{e.category}탐구영역</span>
                  <h3 className="text-lg md:text-xl font-bold my-1">
                    {e.title} {e.subject}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {e.answers.length}문항 · {e.minutes}분 · {e.max}점
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    응시 {stats ? total(e).toLocaleString() + '명' : '집계 대기'}
                  </p>
                </div>
                <ChevronRight />
              </a>
            ))}
            {!visible.length && (
              <p className="py-10 text-center">검색 조건에 맞는 시험이 없습니다.</p>
            )}
          </div>
        </section>
        <CandidateGuide />
        <ArchiveLinks />
      </main>
    </>
  );
}
