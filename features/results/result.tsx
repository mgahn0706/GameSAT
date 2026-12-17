'use client';
import { useState, useEffect } from 'react';
import { type Exam, pathFor } from '../catalog';
import { SiteHeader } from '../home/site-header';
import { grade, summarize } from '../statistics/score';
import { useStats } from '../statistics/client';
import { Cuts } from '../statistics/cuts';
import { read, type Attempt } from '../session/storage';
import { Button } from '@/shared/components/ui/button';
import { AnswerSheet } from './answer-sheet';
function share(exam: Exam, score: number, correct: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const theme = getComputedStyle(document.documentElement);
  ctx.fillStyle = theme.getPropertyValue('--muted').trim();
  ctx.fillRect(0, 0, 1080, 640);
  ctx.fillStyle = theme.getPropertyValue('--primary').trim();
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('GameSAT', 70, 110);
  ctx.fillStyle = theme.getPropertyValue('--foreground').trim();
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(exam.title + ' · ' + exam.subject, 70, 220, 940);
  ctx.font = 'bold 112px sans-serif';
  ctx.fillText(score + ' / ' + exam.max + '점', 70, 410);
  ctx.font = '36px sans-serif';
  ctx.fillText(exam.answers.length + '문항 중 ' + correct + '문항 정답', 70, 530);
  const link = document.createElement('a');
  link.download = exam.id + '.png';
  link.href = canvas.toDataURL();
  link.click();
}
export function Result({ exam }: { exam: Exam }) {
  const [a, setAttempt] = useState<Attempt>();
  useEffect(() => {
    const saved = read(exam);
    if (saved?.finished) setAttempt(saved);
    else location.replace(pathFor(exam));
  }, [exam]);
  const stats = useStats();
  if (!a) return null;
  const { checks, score } = grade(exam, a.answers);
  const right = checks.filter(Boolean).length;
  const distribution = stats?.[exam.id] || {};
  const summary = summarize(exam, distribution, score);
  const metrics = [
    ['원점수', score + ' / ' + exam.max + '점'],
    ['예상 등급', summary.level ? summary.level + '등급' : '—'],
    ['백분위', summary.percentile ?? '—'],
    ['정답', right + '개'],
    ['오답', checks.length - right + '개'],
    ['미응답', a.answers.filter((n) => !n).length + '개'],
  ];
  return (
    <>
      <SiteHeader />
      <main className="page-shell py-8 md:py-12 space-y-10">
        <section>
          <p className="text-primary text-sm font-semibold">
            {exam.title} · {exam.category}탐구영역
          </p>
          <div className="flex flex-wrap items-center justify-between gap-4 mt-2 mb-5">
            <h1 className="text-2xl sm:text-3xl font-extrabold">{exam.subject} 채점 결과</h1>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => share(exam, score, right)}>
                결과 이미지 저장
              </Button>
              <Button asChild>
                <a href={pathFor(exam)}>다시 응시하기</a>
              </Button>
            </div>
          </div>
          <dl className="grid grid-cols-3 md:grid-cols-6 text-center border-t-2 border-primary border-b bg-muted">
            {metrics.map(([title, value]) => (
              <div key={title} className="py-4">
                <dt className="text-muted-foreground text-sm">{title}</dt>
                <dd className="mt-1 font-bold text-primary text-lg sm:text-2xl tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap justify-between gap-2 mt-3 text-sm">
            <p className="text-muted-foreground">미응답은 오답에 포함됩니다. {a.notice}</p>
            <a href="#statistics" className="font-semibold text-primary">
              등급컷과 점수 분포 보기 ↓
            </a>
          </div>
        </section>
        <AnswerSheet exam={exam} answers={a.answers} checks={checks} />
        <Cuts
          summary={summary}
          distribution={distribution}
          connected={!!stats}
          max={exam.max}
          score={score}
        />
      </main>
    </>
  );
}
