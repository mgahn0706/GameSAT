import { ArrowRight } from 'lucide-react';
import listings from '../listings.generated.json';

export { listings };
export const categories = ['게임', '음악', '영화'];
export type Listing = (typeof listings)[number];

export const latestExam = listings
  .filter((exam) => exam.href)
  .sort((a, b) => b.year - a.year)[0];

export function NewExamBadge() {
  return (
    <>
      <span
        aria-hidden="true"
        className="inline-grid size-4 shrink-0 place-items-center rounded-full bg-(--brand-purple) text-[10px] font-bold leading-none text-white"
      >
        N
      </span>
      <span className="sr-only">신규 모의고사</span>
    </>
  );
}

export function ExamThumbnail({ entry, className = '' }: { entry: Listing; className?: string }) {
  return (
    <div aria-hidden="true" className={'overflow-hidden border bg-white ' + className}>
      {entry.preview ? (
        <img
          src={entry.preview}
          alt=""
          className="h-full w-full object-cover object-top grayscale"
        />
      ) : (
        <div className="flex h-full flex-col justify-center gap-1 px-1.5 text-center text-[10px] leading-tight">
          <span>{entry.year}학년도</span>
          <span className="border-y border-black py-1 font-bold">{entry.subject}</span>
        </div>
      )}
    </div>
  );
}

export function ExamListings({ visible }: { visible: Listing[] }) {
  if (!visible.length)
    return <p className="py-10 text-center">검색 조건에 맞는 시험이 없습니다.</p>;

  return (
    <ul className="divide-y divide-neutral-200">
      {visible.map((entry) => {
        const details = (
          <>
            <ExamThumbnail entry={entry} className="h-16 w-12 shrink-0" />
            <span>
              <span className="block text-xs text-muted-foreground">
                {entry.subject}
              </span>
              <span className="flex items-center gap-1.5 font-bold">
                {entry.year}학년도
                {entry.id === latestExam?.id && <NewExamBadge />}
              </span>
            </span>
          </>
        );
        const row = 'flex items-center gap-3 px-2 py-3 sm:gap-5 sm:px-5';
        return (
          <li key={entry.id}>
            {entry.href ? (
              <a href={entry.href} className={row + ' hover:bg-neutral-50 focus-visible:-outline-offset-2'}>
                {details}
                <span className="ml-auto flex shrink-0 items-center gap-1 text-sm font-bold">
                  응시하기 <ArrowRight size={16} aria-hidden />
                </span>
              </a>
            ) : (
              <div className={row}>
                {details}
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">공개 준비 중</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
