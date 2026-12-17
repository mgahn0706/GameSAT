import Image from 'next/image';
import { preload } from 'react-dom';
import { ExamThumbnail, type Listing } from './exam-listings';
import styles from './catalog-banner.module.css';

const illustrations = new Map([
  ['포켓몬스터', 'pokemon'],
  ['카트라이더', 'kartrider'],
  ['메이플스토리', 'maplestory'],
  ['리그오브레전드', 'league-of-legends'],
  ['마인크래프트', 'minecraft'],
  ['배틀그라운드', 'pubg'],
  ['쿠키런: 킹덤', 'cookie-run-kingdom'],
  ['K-POP', 'kpop'],
  ['MCU', 'mcu'],
]);

function illustrationUrl(subject: string) {
  const name = illustrations.get(subject);
  return name && `/illustrations/${name}.webp`;
}

export function preloadIllustration(subject: string) {
  const url = illustrationUrl(subject);
  if (url) preload(url, { as: 'image' });
}

export function CatalogBanner({ subject, papers }: {
  subject: string;
  papers: Listing[];
}) {
  const illustration = illustrationUrl(subject);
  const category = subject ? papers[0]?.category : undefined;
  const covers = [...papers].sort((a, b) =>
    Number(Boolean(b.href)) - Number(Boolean(a.href)) ||
    Number(Boolean(b.preview)) - Number(Boolean(a.preview)) || b.year - a.year
  ).slice(0, 3).reverse();

  return (
    <header className="flex h-[min(17dvh,192px)] shrink-0 items-center justify-between gap-2 overflow-hidden [@media(max-height:480px)]:hidden">
      <div key={subject} className={styles.title}>
        {category && (
          <div className="mb-2 text-xs font-semibold sm:text-sm">
            {category}탐구영역
          </div>
        )}
        <h1 className="text-[clamp(1.4rem,5vw,3.5rem)] leading-tight font-extrabold tracking-tight">
          {subject || '전체 모의고사'}
        </h1>
      </div>
      <div key={'art-' + subject} className={styles.art} aria-hidden>
        {illustration && (
          <div className={styles.illustration}>
            <Image
              src={illustration}
              alt=""
              fill
              unoptimized
              loading="eager"
            />
          </div>
        )}
        <div className={styles.stack}>
          {covers.map(entry => (
            <div key={entry.id} className={styles.sheet}>
              <ExamThumbnail entry={entry} className="h-full w-full border-0!" />
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
