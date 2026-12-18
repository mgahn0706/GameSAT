import type { Exam, Answer } from '../catalog';
export type Distribution = Record<string, number>;
export function correct(key: Answer, answer: number) {
  return key === 'all' || (Array.isArray(key) ? key.includes(answer) : key === answer);
}
export function grade(exam: Pick<Exam, 'answers' | 'points'>, answers: number[]) {
  const checks = exam.answers.map((key, i) => correct(key, answers[i]));
  return { checks, score: checks.reduce((sum, ok, i) => sum + (ok ? exam.points[i] : 0), 0) };
}
export const cumulative = [4, 11, 23, 40, 60, 77, 89, 96];
export const minimumCount = 30;

export function summarize(exam: Exam, distribution: Distribution, score = 0) {
  const rows = Object.entries(distribution)
    .map(([s, n]) => [Number(s), n])
    .sort((a, b) => b[0] - a[0]);
  const count = rows.reduce((sum, [, n]) => sum + n, 0);
  const atRank = (rank: number) => rows.find(([, n]) => (rank -= n) <= 0)![0];
  const mean = count ? rows.reduce((sum, [s, n]) => sum + s * n, 0) / count : null;
  const median = count ? (atRank(Math.ceil(count / 2)) + atRank(Math.floor(count / 2) + 1)) / 2 : null;
  const cuts =
    exam.cuts ??
    (count >= minimumCount
      ? cumulative.map((percent) => atRank(Math.ceil((count * percent) / 100)))
      : []);
  const below = rows.reduce((sum, [s, n]) => sum + (s < score ? n : s === score ? n / 2 : 0), 0);
  return {
    count,
    mean,
    median,
    rank: count ? 1 + rows.reduce((sum, [s, n]) => sum + (s > score ? n : 0), 0) : null,
    fixed: !!exam.cuts,
    cuts,
    level: cuts.length ? cuts.filter((c) => c > score).length + 1 : null,
    percentile: count >= minimumCount ? ((100 * below) / count).toFixed(1) : null,
  };
}

export function choice(answer: Answer) {
  if (answer === 'all') return '전원';
  if (Array.isArray(answer)) return answer.map(choice).join(' ');
  return ['—', '①', '②', '③', '④', '⑤'][answer];
}
