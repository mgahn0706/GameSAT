'use client';
import { useEffect, useState } from 'react';
import type { Distribution, grade } from './score';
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
export async function submitScore(id: string, { checks, score }: ReturnType<typeof grade>) {
  if (!endpoint) return '기기에서만 채점했습니다.';
  const key = 'gamesat:counted:' + id;
  if (localStorage.getItem(key)) return '재응시는 집계에서 제외됩니다.';
  localStorage.setItem(key, 'pending');
  try {
    const signal = AbortSignal.timeout(6000);
    const post = (body: string) => fetch(endpoint + '/scores/' + id, { method: 'POST', body, signal });
    let res = await post('q' + checks.map(Number).join(''));
    // A score-only worker rejects the longer payload before making any writes.
    if (res.status === 400) res = await post(String(score));
    if (!res.ok) {
      localStorage.removeItem(key);
      return '통계 등록 실패 · 성적은 저장되었습니다.';
    }
    localStorage.setItem(key, 'yes');
    return '집계 완료 · 통계 반영까지 최대 5분 소요';
  } catch {
    return '통계 반영 여부를 확인할 수 없습니다.';
  }
}
