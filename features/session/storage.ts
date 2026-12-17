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
export function read(exam: Exam): Attempt | null {
  try {
    const value = JSON.parse(localStorage.getItem('gamesat:' + exam.id) || 'null');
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
  localStorage.setItem('gamesat:' + attempt.id, JSON.stringify(attempt));
}
export function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
