import {
  BookOpen, Castle, Crosshair, Flag,
  Leaf, Music2, Shield, Swords, Trophy, Box,
} from 'lucide-react';
import { ExamThumbnail, type Listing } from './exam-listings';
import styles from './catalog-banner.module.css';

const symbols: Record<string, typeof BookOpen> = {
  포켓몬스터: Trophy, 카트라이더: Flag, 메이플스토리: Leaf,
  리그오브레전드: Swords, 마인크래프트: Box, 배틀그라운드: Crosshair,
  '쿠키런: 킹덤': Castle, 'K-POP': Music2, MCU: Shield,
};

export function CatalogBanner({ subject, papers }: {
  subject: string;
  papers: Listing[];
}) {
  const name = subject;
  const Icon = symbols[name] ?? BookOpen;
  const covers = [...papers].sort((a, b) =>
    Number(Boolean(b.href)) - Number(Boolean(a.href)) ||
    Number(Boolean(b.preview)) - Number(Boolean(a.preview)) || b.year - a.year
  ).slice(0, 3);

  return (
    <header className="relative flex h-[min(17dvh,192px)] shrink-0 items-center [@media(max-height:480px)]:hidden overflow-hidden  px-0">
      <div key={name} className={styles.title}>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold sm:text-sm">
          <Icon size={20} aria-hidden />
          고인물능력시험 · {papers.length}회
        </div>
        <h1 className="text-[clamp(1.4rem,5vw,3.5rem)] leading-tight font-extrabold tracking-tight">
          {subject || '전체 모의고사'}
        </h1>
      </div>
      <div key={'art-' + name} className={styles.art} aria-hidden>
        <Icon className={styles.symbol} strokeWidth={1.2} />
        {covers.reverse().map(entry => (
          <div key={entry.id} className={styles.sheet}>
            <ExamThumbnail entry={entry} className="h-full w-full border-neutral-400" />
          </div>
        ))}
      </div>
    </header>
  );
}
