'use client';

import { useState } from 'react';
import type { Distribution } from './score';

type Props = { distribution: Distribution; max: number; score?: number };

export function ScoreChart({ distribution, max, score }: Props) {
  const counts = Array.from({ length: max + 1 }, (_, point) => distribution[point] ?? 0);
  const peak = Math.max(...counts);
  const [selected, select] = useState(score ?? counts.indexOf(peak));
  const step = Math.ceil(max / 10);
  const label = (point: number) => point + '점 · ' + counts[point].toLocaleString('ko-KR') + '건';

  return (
    <figure className="min-w-0 space-y-4 tabular-nums">
      <figcaption className="flex flex-wrap justify-between gap-2 text-sm">
        <strong>점수별 제출 건수</strong>
        {score !== undefined && (
          <button className="font-semibold text-primary" onClick={() => select(score)}>
            ■ 내 점수 {score}점
          </button>
        )}
      </figcaption>
      <output className="block text-center text-lg font-bold text-primary">
        {label(selected)}
      </output>
      <div className="flex gap-2 text-xs text-muted-foreground">
        <div className="flex h-48 flex-col justify-between text-right">
          <span>{peak.toLocaleString('ko-KR')}건</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div
            role="slider"
            tabIndex={0}
            aria-label="원점수별 제출 건수"
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={selected}
            aria-valuetext={label(selected)}
            className="flex h-48 cursor-crosshair touch-pan-y border-y outline-primary"
            onKeyDown={(event) => {
              const values: Record<string, number> = {
                Home: 0,
                End: max,
                ArrowRight: selected + 1,
                ArrowUp: selected + 1,
                ArrowLeft: selected - 1,
                ArrowDown: selected - 1,
              };
              if (!Object.hasOwn(values, event.key)) return;
              event.preventDefault();
              select(Math.min(max, Math.max(0, values[event.key])));
            }}
            onPointerMove={(event) => {
              const bounds = event.currentTarget.getBoundingClientRect();
              const point = Math.floor(
                ((event.clientX - bounds.left) / bounds.width) * counts.length,
              );
              select(Math.min(max, Math.max(0, point)));
            }}
          >
            {counts.map((count, point) => (
              <div
                key={point}
                title={label(point)}
                onPointerDown={() => select(point)}
                className={
                  'relative flex min-w-0 flex-1 items-end justify-center ' +
                  (point === selected ? 'bg-secondary' : '')
                }
              >
                <div
                  className={
                    'w-4/5 ' +
                    (point === score || point === selected ? 'bg-primary' : 'bg-[#a398c1]')
                  }
                  style={{ height: (count / peak) * 100 + '%' }}
                />
                {point === selected && (
                  <span className="absolute -bottom-1 size-2 rounded-full bg-primary" />
                )}
              </div>
            ))}
          </div>
          <div className="mt-2 flex">
            {counts.map((_, point) => (
              <div className="flex min-w-0 flex-1 justify-center" key={point}>
                {point === max || (point % step === 0 && point <= max - step) ? point : ''}
              </div>
            ))}
          </div>
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer py-1 font-medium text-primary">
          점수별 제출 건수 전체 보기
        </summary>
        <dl className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
          {counts.map((count, point) => (
            <div
              key={point}
              className={
                'flex justify-between border-b py-1 ' +
                (point === score ? 'font-bold text-primary' : '')
              }
            >
              <dt>{point}점</dt>
              <dd>{count.toLocaleString('ko-KR')}건</dd>
            </div>
          ))}
        </dl>
      </details>
    </figure>
  );
}
