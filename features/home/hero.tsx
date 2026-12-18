import { ArrowRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { listings } from "./exam-listings";
import styles from "./hero.module.css";

const leftPapers = ["kartrider-2022", "mcu-2020", "pokemon-2021", "minecraft-2020"];
const rightPapers = ["pubg-2020", "kpop-2020", "maplestory-2021", "league-of-legends-2022"];

function PaperStack({ ids, className }: { ids: string[]; className: string }) {
  return (
    <div className={className} aria-hidden="true">
      {ids.map((id) => {
        const preview = listings.find((exam) => exam.id === id)?.preview;
        return preview && (
          <figure key={id} className={styles.paper}>
            <img src={preview} alt="" />
          </figure>
        );
      })}
    </div>
  );
}

export function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="h-full">
      <div className={styles.stage}>
        <PaperStack ids={leftPapers} className={styles.leftStack} />
        <div className={styles.copy}>
          <h1
            id="home-title"
            className="text-[clamp(2.25rem,6.3vw,6rem)] leading-tight font-extrabold tracking-[-0.065em]"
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
        <PaperStack ids={rightPapers} className={styles.rightStack} />
      </div>
    </section>
  );
}
