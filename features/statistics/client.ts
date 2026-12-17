'use client';
import { useEffect, useState } from 'react';
import type { Distribution } from './score';
const endpoint = process.env.NEXT_PUBLIC_STATS_URL;
export function useStats() {
  const [stats, setStats] = useState<Record<string, Distribution>>();
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    fetch(endpoint + '/stats', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : undefined))
      .then(setStats)
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return stats;
}
export async function submitScore(id: string, score: number) {
  if (!endpoint) return '기기에서만 채점했습니다.';
  const key = 'gamesat:counted:' + id;
  if (localStorage.getItem(key)) return '재응시는 집계에서 제외됩니다.';
  localStorage.setItem(key, 'pending');
  try {
    const res = await fetch(endpoint + '/scores/' + id, {
      method: 'POST',
      body: String(score),
      signal: AbortSignal.timeout(6000),
    });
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
