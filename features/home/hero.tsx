"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { listings } from "./exam-listings";
import styles from "./hero.module.css";

const previews = listings.filter((exam) => exam.preview);

function PaperRail({ side }: { side: 0 | 1 }) {
  const papers = previews.filter((_, index) => index % 2 === side);
  return (
    <div className={styles.rail} aria-hidden="true">
      <div className={styles.track}>
        {[0, 1].map((copy) => (
          <div key={copy} className={styles.strip}>
            {papers.map((exam) => (
              <div key={exam.id} className={styles.paper}>
                <img src={exam.preview} alt="" />
                <div className="flex justify-between gap-1 border-t border-black px-2 py-1 text-[10px] font-semibold">
                  <span>{exam.subject}</span>
                  <span>{exam.year}</span>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomeHero() {
  const [paused, setPaused] = useState(false);
  return (
    <section aria-labelledby="home-title" className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <div className="page-shell flex items-center justify-between gap-4 border-b border-black text-xs font-semibold sm:text-sm">
        <span>게임 · 음악 · 영화 탐구영역</span>
        <div className="flex h-11 items-center gap-3 tracking-widest">
          GameSAT
          <button
            type="button"
            className="grid size-11 place-items-center hover:bg-neutral-100 motion-reduce:hidden"
            aria-label={
              paused ? "시험지 애니메이션 재생" : "시험지 애니메이션 일시정지"
            }
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </div>
      </div>
      <div className={styles.stage} data-paused={paused}>
        <PaperRail side={0} />
        <div className="relative z-10 px-1 text-center">
          <h1
            id="home-title"
            className="text-[clamp(2.25rem,6.6vw,7rem)] leading-tight font-extrabold tracking-[-0.065em]"
          >
            고인물능력시험
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            국영수탐밖에 없는 수능에서 벗어나다.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2 [&_a]:px-3 sm:[&_a]:px-5">
            <Button asChild size="lg" className="h-11">
              <a href="/exams">
                모의고사 보기 <ArrowRight aria-hidden="true" />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11">
              <a href="/problems">문제 모아보기</a>
            </Button>
          </div>
        </div>
        <PaperRail side={1} />
      </div>
    </section>
  );
}
