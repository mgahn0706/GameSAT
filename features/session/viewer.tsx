'use client';
import { useState, useRef, useEffect } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Exam, Region } from '../catalog';
import { paper } from '../catalog';
import { Button } from '@/shared/components/ui/button';
import { ChevronLeft, ChevronRight, Download, Maximize, Minus, Plus } from 'lucide-react';
import { QuestionSkeleton } from './question-skeleton';
import { DrawingTools, InkLayer, useDrawing } from './drawing';

function PageNav({ page, total, go }: { page: number; total: number; go: (page: number) => void }) {
  const first = Math.max(1, Math.min(page - 2, total - 4));
  return (
    <nav aria-label="시험지 페이지" className="page-nav">
      <Button
        variant="ghost"
        size="icon"
        aria-label="이전 페이지"
        disabled={page === 1}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft />
      </Button>
      {Array.from({ length: Math.min(total, 5) }, (_, i) => first + i).map((n) => (
        <Button
          key={n}
          variant={page === n ? 'default' : 'ghost'}
          size="icon"
          aria-label={n + '쪽으로 이동'}
          aria-current={page === n ? 'page' : undefined}
          onClick={() => go(n)}
        >
          {n}
        </Button>
      ))}
      <Button
        variant="ghost"
        size="icon"
        aria-label="다음 페이지"
        disabled={page === total}
        onClick={() => go(page + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}

function Sheet({
  drawing,
  doc,
  number,
  region,
}: {
  doc: PDFDocumentProxy;
  drawing?: ReturnType<typeof useDrawing>;
  number: number;
  region?: Region;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pending, setPending] = useState(!!region);
  const [error, setError] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    let active = true;
    let task: ReturnType<Awaited<ReturnType<typeof doc.getPage>>['render']>;
    const observer = new ResizeObserver(async () => {
      try {
        const page = await doc.getPage(number);
        if (!active) return;
        const [, x, y, w, h] = region || [number, 0, 0, 1, 1];
        const original = page.getViewport({ scale: 1 });
        if (region) {
          const aspect = (original.width * w) / (original.height * h);
          canvas.style.aspectRatio = String(aspect);
          canvas.parentElement!.style.width = `calc(min(100cqw, ${100 * aspect}cqh) * var(--zoom))`;
        }
        const width = canvas.clientWidth;
        if (!width) return;
        const scale = Math.min(
          (width * Math.min(2, devicePixelRatio)) / (original.width * w),
          3600 / Math.max(original.width * w, original.height * h),
        );
        const viewport = page.getViewport({ scale });
        task?.cancel();
        canvas.width = Math.ceil(viewport.width * w);
        canvas.height = Math.ceil(viewport.height * h);
        task = page.render({
          canvas,
          viewport,
          transform: [1, 0, 0, 1, -viewport.width * x, -viewport.height * y],
        });
        await task.promise;
        if (active && region) setPending(false);
      } catch (err) {
        if (active && (err as Error).name !== 'RenderingCancelledException') setError(true);
      }
    });
    observer.observe(canvas.parentElement!);
    return () => {
      active = false;
      observer.disconnect();
      task?.cancel();
    };
  }, [doc, number, region]);
  return error ? (
    <p>페이지 표시 실패 · PDF 다운로드를 이용하세요.</p>
  ) : (
    <div className="relative mx-auto">
      <canvas aria-label={number + '쪽'} ref={ref} className="w-full block bg-white" />
      {pending && <QuestionSkeleton />}
      {drawing && <InkLayer drawing={drawing} page={number} region={region} />}
    </div>
  );
}
export function useExamDocument(exam: Exam) {
  const [doc, setDoc] = useState<PDFDocumentProxy>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    let loading: ReturnType<(typeof import('pdfjs-dist'))['getDocument']>;
    import('pdfjs-dist/legacy/build/pdf.min.mjs')
      .then(async (pdf) => {
        if (!active) return;
        pdf.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        loading = pdf.getDocument(paper(exam));
        const result = await loading.promise;
        if (active) setDoc(result);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      loading?.destroy();
    };
  }, [exam]);
  return { doc, error };
}

export function QuestionPreview({ doc, region }: { doc: PDFDocumentProxy; region: Region }) {
  return (
    <div className="grid h-full items-center [container-type:size] [--zoom:1]">
      <Sheet doc={doc} number={region[0]} region={region} />
    </div>
  );
}

export function Viewer({
  exam,
  index,
  single,
  jump,
  started,
  onQuestionChange,
}: {
  exam: Exam;
  index: number;
  single: boolean;
  jump: number;
  started?: number;
  onQuestionChange?: (index: number) => void;
}) {
  const drawing = useDrawing(exam.id, started);
  const { doc, error } = useExamDocument(exam);
  const [paperZoom, setPaperZoom] = useState(100);
  const [questionZoom, setQuestionZoom] = useState(100);
  const zoom = single ? questionZoom : paperZoom;
  const setZoom = single ? setQuestionZoom : setPaperZoom;
  const [page, setPage] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  const region = exam.regions[index];
  const lastJump = useRef(-1);
  function go(n: number, y = 0, x = 0) {
    const panel = root.current!;
    const target = panel.querySelector<HTMLElement>('[data-page="' + n + '"]');
    if (target) {
      const inset = y ? 10 : Math.max(10, (panel.clientHeight - target.offsetHeight) / 2);
      panel.scrollTo(
        target.offsetLeft + x * target.offsetWidth - 12,
        target.offsetTop + y * target.offsetHeight - inset,
      );
      setPage(n);
    }
  }
  useEffect(() => {
    if (!doc) return;
    if (single) {
      root.current?.scrollTo(0, 0);
      setPage(1);
      lastJump.current = -1;
    } else if (region && lastJump.current !== jump) {
      if (jump || index) go(region[0], region[2], region[1]);
      lastJump.current = jump;
    }
  }, [doc, index, single, jump, region]);
  const [ratio, setRatio] = useState('841 / 1190');
  useEffect(() => {
    doc?.getPage(1).then((p) => {
      const v = p.getViewport({ scale: 1 });
      setRatio(v.width + ' / ' + v.height);
    });
  }, [doc]);
  return (
    <div className="viewer" data-view={single ? 'question' : 'paper'}>
      <div className="tools">
        <Button
          variant="ghost"
          size="icon"
          aria-label="축소"
          onClick={() => setZoom(Math.max(50, zoom - 25))}
        >
          <Minus />
        </Button>
        <button onClick={() => setZoom(100)} title={single ? '문항 전체 맞춤' : '너비 맞춤'}>
          {zoom}% · 맞춤
        </button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="확대"
          onClick={() => setZoom(Math.min(300, zoom + 25))}
        >
          <Plus />
        </Button>
        {started && <DrawingTools drawing={drawing} />}
        <Button variant="ghost" size="icon" asChild>
          <a download href={paper(exam)} aria-label="PDF 다운로드">
            <Download />
          </a>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="전체 화면"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen?.()
          }
        >
          <Maximize />
        </Button>
      </div>
      {drawing.failed && <p role="alert">이 기기에 필기를 저장할 수 없습니다.</p>}
      <div className="viewer-stage">
        {single && onQuestionChange && (
          <Button
            className="question-arrow"
            variant="outline"
            size="icon"
            aria-label="이전 문제"
            disabled={index === 0}
            onClick={() => onQuestionChange(index - 1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
        )}
        <div
          className="scroll-paper"
          ref={root}
          onScroll={(e) => {
            if (single) return;
            const panel = e.currentTarget;
            const pages = Array.from(panel.querySelectorAll<HTMLElement>('[data-page]'));
            if (panel.scrollTop <= 1) return setPage(1);
            if (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 1)
              return setPage(pages.length);
            setPage(
              pages.filter((p) => p.offsetTop <= panel.scrollTop + panel.clientHeight / 2).length ||
                1,
            );
          }}
        >
          {error ? (
            <p className="p-5">시험지를 불러오지 못했습니다. 새로고침해 주세요.</p>
          ) : !doc ? (
            <QuestionSkeleton />
          ) : (
            <div
              style={
                single && region
                  ? ({ '--zoom': zoom / 100 } as React.CSSProperties)
                  : { width: zoom + '%', margin: 'auto' }
              }
            >
              {single && region ? (
                <Sheet
                  drawing={started ? drawing : undefined}
                  key={index}
                  doc={doc}
                  number={region[0]}
                  region={region}
                />
              ) : (
                Array.from({ length: doc.numPages }, (_, i) => (
                  <div
                    key={i}
                    data-page={i + 1}
                    style={{ aspectRatio: ratio }}
                    className="mb-4 bg-white shadow-sm"
                  >
                    <Sheet drawing={started ? drawing : undefined} doc={doc} number={i + 1} />
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        {single && onQuestionChange && (
          <Button
            className="question-arrow"
            variant="outline"
            size="icon"
            aria-label="다음 문제"
            disabled={index === exam.answers.length - 1}
            onClick={() => onQuestionChange(index + 1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        )}
      </div>
      {!single && doc && doc.numPages > 1 && <PageNav page={page} total={doc.numPages} go={go} />}
      {single && onQuestionChange && (
        <p className="question-position" aria-live="polite">
          {index + 1} / {exam.answers.length}번
        </p>
      )}
    </div>
  );
}
