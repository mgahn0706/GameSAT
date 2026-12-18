import { useState } from 'react';
import { ChevronDown, ExternalLink, Headphones } from 'lucide-react';
import type { Exam } from '../catalog';

export function ListeningPlayer({ exam }: { exam: Exam }) {
  const [open, setOpen] = useState(false);
  if (!exam.listening) return null;

  const { videoId, lastQuestion } = exam.listening;
  const title = `${exam.year}학년도 ${exam.subject} 듣기평가`;

  return (
    <section aria-label={title} className="listening shrink-0 border-b bg-white text-sm">
      <div className="flex items-center justify-between gap-1 px-2 py-1">
        <button
          type="button"
          className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-2.5 font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:-outline-offset-2"
          aria-expanded={open}
          aria-controls="listening-player"
          onClick={() => setOpen(!open)}
        >
          <Headphones size={17} aria-hidden />
          듣기평가
          <span className="text-xs font-medium">1~{lastQuestion}번</span>
          <ChevronDown
            size={18}
            aria-hidden
            className={`ml-auto motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-9 items-center gap-1 px-1 text-xs font-medium text-muted-foreground hover:underline"
        >
          YouTube <ExternalLink size={14} aria-hidden />
        </a>
      </div>
      <div id="listening-player" hidden={!open}>
        {open && (
          <iframe
            title={title}
            className="mx-auto block aspect-video w-full max-w-[356px] border-0"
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
