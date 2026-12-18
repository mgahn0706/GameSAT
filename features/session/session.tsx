'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/components/ui/button';
import { ChevronLeft, Menu } from 'lucide-react';
import { type Exam, pathFor } from '../catalog';
import { read, save, clock, type Attempt } from './storage';
import { grade } from '../statistics/score';
import { submitScore } from '../statistics/client';
import { Viewer } from './viewer';
import { ListeningPlayer } from './listening-player';
import './session.css';
function Choices({ value, onPick }: { value: number; onPick: (n: number) => void }) {
  return (
    <div className="choices">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          aria-label={n + '번 선택'}
          aria-pressed={value === n}
          onClick={() => onPick(n)}
        >
          <span>{n}</span>
        </button>
      ))}
    </div>
  );
}
export function Session({ exam }: { exam: Exam }) {
  const [attempt, setAttempt] = useState<Attempt>();
  const [seconds, setSeconds] = useState(0);
  const [filter, setFilter] = useState(0);
  const [open, setOpen] = useState(true);
  const [jump, setJump] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const current = useRef<Attempt | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const base = pathFor(exam);
  function update(next: Attempt) {
    if (current.current?.finished) return;
    current.current = next;
    setAttempt(next);
    try {
      save(next);
    } catch {
      setFailed(true);
    }
  }
  async function finish() {
    const a = current.current;
    if (!a || a.finished) return;
    const done = { ...a, finished: true };
    try {
      save(done);
    } catch {
      setFailed(true);
      return;
    }
    current.current = done;
    setBusy(true);
    dialog.current?.close();
    const notice = await submitScore(exam.id, grade(exam, a.answers)).catch(
      () => '통계 연결 실패',
    );
    try {
      if (read(exam)?.started === a.started) save({ ...done, notice });
    } catch {
      /* The completed attempt was already saved. */
    }
    location.replace(base + '/result');
  }
  useEffect(() => {
    const a = read(exam);
    if (!a || a.finished) {
      location.replace(base + (a ? '/result' : ''));
      return;
    }
    current.current = a;
    setAttempt(a);
    function tick() {
      const deadline = current.current?.deadline;
      if (deadline) setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }
    tick();
    const timer = setInterval(tick, 500);
    function leave(event: BeforeUnloadEvent) {
      if (current.current && !current.current.finished) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    function sync() {
      const stored = read(exam);
      if (stored?.finished || stored?.started !== a.started) {
        current.current = null;
        location.replace(base);
      } else if (stored) {
        current.current = stored;
        setAttempt(stored);
        tick();
      }
    }
    window.addEventListener('beforeunload', leave);
    window.addEventListener('storage', sync);
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', leave);
      window.removeEventListener('storage', sync);
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [exam, base]);
  function change(patch: Partial<Attempt>) {
    const a = current.current;
    if (!a || a.finished) return;

    update({ ...a, ...patch });
  }
  function pick(i: number, n: number) {
    const a = current.current;
    if (!a || a.finished) return;
    const answers = [...a.answers];
    answers[i] = answers[i] === n ? 0 : n;
    change({ answers, index: i });
  }
  function switchMode() {
    if (!current.current) return;
    change({ single: !current.current.single });
  }
  function move(i: number) {
    if (i < 0 || i >= exam.answers.length) return;
    change({ index: i });
    setJump((v) => v + 1);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const a = current.current;
      if (!a || e.repeat || e.metaKey || e.ctrlKey || e.altKey || dialog.current?.open) return;
      const k = e.key.toLowerCase();
      if (/^[1-5]$/.test(k)) pick(a.index, +k);
      else if (k === 'backspace') pick(a.index, 0);
      else if (k === 'm' && exam.regions.length) switchMode();
      else if (k === 'arrowleft' || k === 'arrowright')
        move(a.index + (k === 'arrowleft' ? -1 : 1));
      else if (k === 'escape') setOpen(false);
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const activeIndex = attempt?.index;
  useEffect(() => {
    const panel = rows.current;
    const row = panel?.querySelector('[data-current="true"]');
    if (!panel || !row || !panel.clientHeight) return;
    const area = panel.getBoundingClientRect();
    const active = row.getBoundingClientRect();
    const headingHeight = panel.querySelector('.omr-heading')?.clientHeight ?? 0;
    if (active.top < area.top + headingHeight) {
      panel.scrollTop += active.top - area.top - headingHeight;
    } else if (active.bottom > area.bottom) {
      panel.scrollTop += active.bottom - area.bottom;
    }
  }, [activeIndex, open, filter]);
  if (!attempt || busy) return <p className="p-8">{busy ? '채점 중…' : '답안 준비 중…'}</p>;
  const { answers, index, single } = attempt;
  const expired = seconds === 0;
  const count = answers.filter(Boolean).length,
    total = answers.length;
  const submit = <Button onClick={() => dialog.current?.showModal()}>답안 제출</Button>;
  return (
    <main className={'session ' + (single ? 'single ' : '') + (open ? 'opened' : '')}>
      <header>
        <div className="flex min-w-0 items-center gap-3 max-sm:w-full">
          <a
            href={base}
            aria-label={`뒤로가기 · ${exam.subject} 모의고사 상세`}
            className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md px-1 text-sm font-semibold text-primary hover:bg-accent"
          >
            <ChevronLeft size={18} aria-hidden />
            뒤로가기
          </a>
          <h1 className="truncate border-l pl-3 text-sm font-bold sm:text-base">
            {exam.year}학년도 {exam.subject} 모의고사
          </h1>
        </div>
        {exam.regions.length > 0 && (
          <button
            type="button"
            className="mode-switch"
            role="switch"
            aria-label="한 문제씩 보기"
            aria-checked={single}
            onClick={switchMode}
          >
            <span>시험지</span>
            <span>한 문제씩</span>
          </button>
        )}
        <strong className="ml-auto text-primary tabular-nums">{clock(seconds)}</strong>
        <Button
          className="toggle"
          variant="outline"
          aria-label={open ? "답안지 닫기" : "답안지 열기"}
          aria-controls="session-omr"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Menu />
          {open ? '닫기' : '답안'}
        </Button>
      </header>
      {expired && (
        <div className="time-up" role="status">
          제한 시간이 지났습니다. 답안을 수정하고 직접 제출할 수 있습니다.
        </div>
      )}
      {failed && <p role="alert">저장 공간이 부족합니다. 브라우저 저장 공간을 확보해 주세요.</p>}
      <div className="workspace">
        <ListeningPlayer exam={exam} />
        <Viewer
          started={attempt.started}
          exam={exam}
          index={index}
          single={single}
          jump={jump}
          onQuestionChange={move}
        />
        <aside className="omr" id="session-omr" aria-label="OMR 답안지">
          <div className="omr-summary p-4">
            <div className="flex justify-between">
              <b>OMR 답안지</b>
              <span>
                {count} / {total}
              </span>
            </div>
            <progress
              className="answer-progress"
              aria-label="답안 작성 진행률"
              value={count}
              max={total}
            />
            <div className="flex gap-1 mt-2">
              {['전체', '미응답 ' + (total - count)].map((s, i) => (
                <Button
                  key={i}
                  variant={filter === i ? 'secondary' : 'ghost'}
                  aria-pressed={filter === i}
                  onClick={() => setFilter(i)}
                >
                  {s}
                </Button>
              ))}
            </div>
          </div>
          <div className="rows" ref={rows}>
            <div className="omr-sheet">
              <div className="omr-heading" aria-hidden="true">
                <span>번호</span>
                <span>답안</span>
              </div>
              {answers.map((n, i) =>
                filter === 1 && n ? null : (
                  <div
                    className="row"
                    role="group"
                    aria-label={i + 1 + '번 문항'}
                    data-current={index === i}
                    data-divider={filter === 0 && i % 5 === 4}
                    key={i}
                  >
                    <button className="number" onClick={() => move(i)}>
                      {i + 1}
                    </button>
                    <Choices value={n} onPick={(v) => pick(i, v)} />
                  </div>
                ),
              )}
              {filter === 1 && total === count && <p className="p-4">해당 문항이 없습니다.</p>}
            </div>
          </div>
          <footer className="p-3 border-t grid gap-2">{submit}</footer>
        </aside>
      </div>
      <dialog ref={dialog} className="m-auto p-6 rounded-md backdrop:bg-black/35">
        <h2>답안을 제출할까요?</h2>
        <p className="my-4">미응답 {total - count}문항</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => dialog.current?.close()}>
            돌아가기
          </Button>
          <Button onClick={finish}>제출하고 채점</Button>
        </div>
      </dialog>
    </main>
  );
}
