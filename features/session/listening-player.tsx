import { useState } from 'react';
import { ExternalLink, Headphones, X } from 'lucide-react';
import type { Exam } from '../catalog';

export function ListeningPlayer({ exam }: { exam: Exam }) {
  const [open, setOpen] = useState(false);
  if (!exam.listening) return null;

  const { videoId, lastQuestion } = exam.listening;
  const title = `${exam.year}학년도 ${exam.subject} 듣기평가`;

  return (
    <section aria-label={title} className="shrink-0 border-b bg-muted text-sm">
      <div className="flex items-center justify-between px-3 sm:px-6">
        <button
          type="button"
          className="flex min-h-11 items-center gap-2 font-semibold text-primary"
          aria-expanded={open}
          aria-controls="listening-player"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={17} /> : <Headphones size={17} />}
          듣기평가 {open ? '닫기' : '열기'}
          <span className="text-xs font-normal text-muted-foreground">1~{lastQuestion}번</span>
        </button>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center gap-1 text-xs hover:underline"
        >
          YouTube에서 보기 <ExternalLink size={14} />
        </a>
      </div>
      <div id="listening-player" hidden={!open}>
        {open && (
          <iframe
            title={title}
            className="mx-auto mb-2 block h-[200px] w-full max-w-[356px] border-0"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}
      </div>
    </section>
  );
}
