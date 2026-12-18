'use client';
import { useState, useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import { SiteHeader } from './site-header';
import { type Exam, paper, pathFor, thumbnail } from '../catalog';
import { read, save, start, type Attempt } from '../session/storage';
import { useStats } from '../statistics/client';
import { summarize } from '../statistics/score';
import { Cuts } from '../statistics/cuts';
export function Detail({ exam: e }: { exam: Exam }) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  useEffect(() => setAttempt(read(e)), [e]);
  const stats = useStats();
  const distribution = stats?.[e.id] ?? {};
  const summary = summarize(e, distribution);
  function begin() {
    if (read(e) && !confirm('기존 답안과 성적표를 지우고 새로 시작할까요?')) return;
    try {
      save(start(e));
      location.assign(pathFor(e) + '/take');
    } catch {
      alert('브라우저 저장 공간을 허용해 주세요.');
    }
  }
  return (
    <>
      <SiteHeader />
      <main className="page-shell pt-3 pb-10 space-y-8">
        <a
          href="/exams"
          className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline"
          onClick={(event) => {
            if (!document.referrer || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const from = new URL(document.referrer);
            if (from.origin === location.origin && from.pathname === '/exams' && history.length > 1) {
              event.preventDefault();
              history.back();
            }
          }}
        >
          <ChevronLeft size={18} aria-hidden />
          뒤로가기
        </a>
        <div className="grid sm:grid-cols-[30%_1fr] gap-8 items-center">
          <img
            className="hidden sm:block w-full border"
            src={thumbnail(e)}
            alt="시험지 첫 페이지"
          />
          <div className="space-y-5">
            <p className="text-primary font-semibold">
              {e.category}탐구영역 · {e.title}
            </p>
            <h1 className="text-4xl font-extrabold">{e.subject}</h1>
            <p>{e.description}</p>
            <p className="text-muted-foreground text-sm">{e.version}</p>
            <p className="font-bold border-y py-4">
              {e.answers.length}문항　{e.minutes}분　{e.max}점 만점
            </p>
            {attempt && (
              <a
                className="block text-primary font-bold"
                href={pathFor(e) + (attempt.finished ? '/result' : '/take')}
              >
                {attempt.finished ? '성적표 보기' : '이어 풀기'} →
              </a>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={begin}>
                응시하기
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href={paper(e)} download>
                  PDF 다운로드
                </a>
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              답안과 성적표는 현재 탭을 닫을 때까지 유지됩니다. 시험을 시작하면 타이머가 작동합니다. 제한 시간이 지나도 답안을 수정하고 제출할 수
              있습니다.
            </p>
          </div>
        </div>
        <Cuts summary={summary} distribution={distribution} max={e.max} connected={!!stats} />
        <section className="space-y-2">
          <h2>정오표와 출제자 코멘트</h2>
          <p>{e.errata?.join(' · ') || '등록된 정오표가 없습니다.'}</p>
          <p>{e.comment}</p>
        </section>
      </main>
    </>
  );
}
