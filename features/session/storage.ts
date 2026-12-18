import type { Exam } from '../catalog';
export type Attempt = {
  id: string;
  started: number;
  deadline: number;
  answers: number[];
  index: number;
  single: boolean;
  finished: boolean;
  notice?: string;
};
export function start(exam: Exam): Attempt {
  const started = Date.now();
  return {
    id: exam.id,
    started,
    deadline: started + exam.minutes * 60000,
    answers: exam.answers.map(() => 0),
    index: 0,
    single: !!exam.regions.length && window.innerWidth < 900,
    finished: false,
  };
}
// Move older browser saves into tab storage once. These values are never used for counting.
function migrateLocalSave(id: string) {
  try {
    localStorage.removeItem('gamesat:counted:' + id);
    for (const key of ['gamesat:' + id, 'gamesat:ink:' + id]) {
      const saved = localStorage.getItem(key);
      if (!saved) continue;
      if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, saved);
      localStorage.removeItem(key);
    }
  } catch {
    // Persistent storage can be unavailable even when tab storage works.
  }
}

export function read(exam: Exam): Attempt | null {
  migrateLocalSave(exam.id);
  try {
    const key = 'gamesat:' + exam.id;
    const value = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (value?.id !== exam.id || value.answers?.length !== exam.answers.length) return null;
    const { id, started, deadline, answers, index, single, finished, notice } = value;
    return {
      id,
      started,
      deadline: deadline || started + exam.minutes * 60000,
      answers,
      index,
      single,
      finished,
      notice,
    };
  } catch {
    return null;
  }
}
export function save(attempt: Attempt) {
  sessionStorage.setItem('gamesat:' + attempt.id, JSON.stringify(attempt));
}
export function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
