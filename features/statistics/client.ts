'use client';
import { useEffect, useState } from 'react';
import type { Distribution } from './score';
const endpoint = process.env.NEXT_PUBLIC_STATS_URL;
export type QuestionStats = Record<string, { wrong: number; total: number }[]>;
export function useStats() {
  return useDistribution<Distribution>('/stats') ?? undefined;
}
export function useQuestionStats() {
  return useDistribution<QuestionStats[string]>('/questions');
}
function useDistribution<T>(path: string) {
  const [stats, setStats] = useState<Record<string, T> | null | undefined>(endpoint ? undefined : null);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    fetch(endpoint + path, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then(setStats)
      .catch(() => { if (!controller.signal.aborted) setStats(null); });
    return () => controller.abort();
  }, [path]);
  return stats;
}
export async function submitScore(id: string, answers: number[]) {
  if (!endpoint) return '기기에서만 채점했습니다.';
  try {
    const res = await fetch(endpoint + '/scores/' + id, {
      method: 'POST',
      body: JSON.stringify({ answers }),
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 429) return '요청이 많아 통계에 반영되지 않았습니다.';
    return res.ok ? '집계 완료 · 통계 반영까지 최대 5분 소요' : '통계 등록 실패 · 성적은 저장되었습니다.';
  } catch {
    return '통계 반영 여부를 확인할 수 없습니다.';
  }
}
