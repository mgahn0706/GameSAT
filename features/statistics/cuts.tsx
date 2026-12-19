import { ScoreChart } from "./score-chart";
import {
  cumulative,
  minimumCount,
  type Distribution,
  type summarize,
} from "./score";

type Props = {
  summary: ReturnType<typeof summarize>;
  distribution: Distribution;
  connected: boolean;
  max: number;
  score?: number;
};

export function Cuts({ summary, distribution, connected, max, score }: Props) {
  const { count, cuts, level, fixed } = summary;
  const ready = cuts.length > 0;
  return (
    <section className="space-y-4" id="statistics">
      <div className="flex flex-wrap gap-2 items-baseline justify-between">
        <h2>{fixed ? "등급컷" : "상대평가 통계"}</h2>
        <span className="text-sm text-muted-foreground">
          {connected ? "제출 " + count.toLocaleString() + "건" : "집계 대기"}
        </span>
      </div>
      {count > 0 && (
        <p className="text-sm tabular-nums">
          평균 {summary.mean!.toFixed(1)}점 · 중앙값 {summary.median}점
          {score !== undefined &&
            count >= minimumCount &&
            ` · 예상 석차 ${summary.rank}위`}
        </p>
      )}
      {!ready && (
        <p className="text-sm text-muted-foreground">
          제출 {minimumCount}건부터 예상 등급컷과 백분위를 공개합니다.
        </p>
      )}
      <div className="grid gap-7 items-center lg:grid-cols-2">
        <table className="w-full text-sm text-center border-t-2 border-primary tabular-nums">
          <caption className="sr-only">
            {fixed ? "등급컷" : "예상 등급컷"}
          </caption>
          <thead className="bg-accent h-10 text-primary">
            <tr>
              <th>등급</th>

              <th>{fixed ? "등급컷" : "예상 등급컷"}</th>
              {!fixed && <th>누적 기준</th>}
              {score !== undefined && <th>내 점수 차이</th>}
            </tr>
          </thead>
          <tbody>
            {[...cumulative, 100].map((percent, i) => {
              const cut = cuts[i];
              const mine = score !== undefined && level === i + 1;
              const difference =
                score !== undefined && cut !== undefined ? score - cut : null;
              return (
                <tr
                  key={percent}
                  className={
                    "h-9 border-b " +
                    (mine ? "bg-primary text-white font-bold" : "")
                  }
                >
                  <th scope="row">
                    {i + 1}등급{mine ? " ◀" : ""}
                  </th>
                  <td>
                    {!ready ? "—" : i === 8 ? cuts[7] + "점 미만" : cut + "점"}
                  </td>
                  {!fixed && <td>{percent}%</td>}

                  {score !== undefined && (
                    <td>
                      {difference === null
                        ? "—"
                        : (difference > 0 ? "+" : "") + difference + "점"}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {count > 0 ? (
          <ScoreChart max={max} score={score} distribution={distribution} />
        ) : (
          <div className="grid min-h-48 place-content-center gap-2 bg-muted text-center text-sm">
            <strong>점수별 제출 건수</strong>
            <p className="text-muted-foreground">
              {connected
                ? "첫 응시 결과가 집계되면 점수 분포가 표시됩니다."
                : "응시 통계를 불러오지 못했습니다."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
