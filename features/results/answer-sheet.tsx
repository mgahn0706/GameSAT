import { useState } from 'react';
import type { Answer, Exam } from '../catalog';
import { Button } from '@/shared/components/ui/button';
import { Viewer } from '../session/viewer';
import '../session/session.css';

function choice(answer: Answer) {
  if (answer === 'all') return '전원';
  if (Array.isArray(answer)) return answer.map(choice).join(' ');
  return ['—', '①', '②', '③', '④', '⑤'][answer];
}

export function AnswerSheet({
  exam,
  answers,
  checks,
}: {
  exam: Exam;
  answers: number[];
  checks: boolean[];
}) {
  const [wrong, setWrong] = useState(false);
  const [index, setIndex] = useState(-1);
  const numbers = checks.map((_, i) => i).filter((i) => !wrong || !checks[i]);
  const rows = [
    { label: '정답', cell: (i: number) => choice(exam.answers[i]) },
    { label: '내 답안', cell: (i: number) => choice(answers[i]) },
    { label: '채점', cell: (i: number) => (checks[i] ? '○' : answers[i] ? '×' : '미응답') },
    { label: '배점', cell: (i: number) => exam.points[i] },
  ];
  return (
    <section className="space-y-4" id="answers">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>정답 및 채점표</h2>
        <label className="flex items-center gap-2 text-sm cursor-pointer py-2">
          <input
            className="size-4 accent-primary"
            type="checkbox"
            checked={wrong}
            onChange={(e) => {
              setWrong(e.target.checked);
              setIndex(-1);
            }}
          />
          오답만 보기
        </label>
      </div>
      {exam.regions.length > 0 && numbers.length > 0 && (
        <p className="text-muted-foreground text-sm">
          문항 번호를 누르면 시험지에서 해당 문제를 다시 볼 수 있습니다.
        </p>
      )}
      {index >= 0 && (
        <div style={{ height: '55dvh' }} id="review-question" className="session single border">
          <div className="flex px-3 justify-between items-center bg-muted">
            <b>{index + 1}번</b>
            <span>
              정답 {choice(exam.answers[index])} · 내 답안 {choice(answers[index])}
            </span>
            <Button variant="ghost" onClick={() => setIndex(-1)}>
              닫기
            </Button>
          </div>
          <Viewer exam={exam} index={index} single jump={0} />
        </div>
      )}
      <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
        {Array.from({ length: Math.ceil(numbers.length / 5) }, (_, group) => {
          const items = numbers.slice(group * 5, group * 5 + 5);
          return (
            <table
              key={group}
              className="w-full table-fixed text-center border-t-2 border-primary text-sm"
            >
              <thead className="bg-secondary text-primary">
                <tr>
                  <th className="w-15">문항</th>
                  {items.map((i) => (
                    <th key={i} scope="col">
                      {exam.regions[i] ? (
                        <button
                          className="w-full h-11 underline underline-offset-4"
                          onClick={() => {
                            setIndex(i);
                            requestAnimationFrame(() =>
                              document
                                .getElementById('review-question')
                                ?.scrollIntoView({ block: 'center' }),
                            );
                          }}
                        >
                          {i + 1}번
                        </button>
                      ) : (
                        i + 1
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ label, cell }) => (
                  <tr className="border-b h-9" key={label}>
                    <th className="bg-muted font-medium" scope="row">
                      {label}
                    </th>
                    {items.map((i) => (
                      <td
                        key={i}
                        className={
                          'border-l ' +
                          (label === '정답'
                            ? 'text-primary font-bold text-base '
                            : label === '배점'
                              ? 'text-muted-foreground'
                              : !checks[i]
                                ? 'bg-accent font-bold text-primary'
                                : '')
                        }
                      >
                        {cell(i)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })}
      </div>
      {!numbers.length && <p>모든 문항을 맞혔습니다.</p>}
    </section>
  );
}
