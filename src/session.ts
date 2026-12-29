import { applyMoves } from './cube/cube';
import { ALL_MOVES, FACES, SOLVED, type Move } from './cube/types';
import type { FaceSamples } from './vision/classify';

export interface Session {
  v: 1;
  screen: 'capture' | 'review' | 'guide' | 'done';
  samples: Partial<FaceSamples>;
  /** Trạng thái ban đầu, trước bước xoay đầu tiên. */
  state: string | null;
  uncertain: number[];
  solution: Move[];
  /** Số bước đã làm xong. */
  step: number;
}

const KEY = 'rubik.session';

export function newSession(): Session {
  return { v: 1, screen: 'capture', samples: {}, state: null, uncertain: [], solution: [], step: 0 };
}

const isRgb = (c: unknown) => Array.isArray(c) && c.length === 3 && c.every((n) => typeof n === 'number');
const isFaceSample = (s: unknown) => Array.isArray(s) && s.length === 9 && s.every(isRgb);

function isUsable(s: Session): boolean {
  if (s?.v !== 1 || typeof s.samples !== 'object' || !s.samples) return false;
  if (!Object.entries(s.samples).every(([f, v]) => (FACES as string[]).includes(f) && isFaceSample(v))) return false;
  if (s.screen === 'capture') return true;
  if (!FACES.every((f) => s.samples[f])) return false;
  if (typeof s.state !== 'string' || !/^[URFDLB]{54}$/.test(s.state)) return false;
  if (!Array.isArray(s.uncertain) || !s.uncertain.every(Number.isInteger)) return false;
  if (s.screen === 'review') return true;
  if (s.screen !== 'guide' && s.screen !== 'done') return false;
  return (
    Array.isArray(s.solution) &&
    s.solution.every((m) => ALL_MOVES.includes(m)) &&
    applyMoves(s.state, s.solution) === SOLVED &&
    Number.isInteger(s.step) &&
    s.step >= 0 &&
    s.step <= s.solution.length
  );
}

/** Dữ liệu thiếu, hỏng hoặc từ phiên bản khác đều cho ra phiên mới. */
export function loadSession(): Session {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session;
    if (!isUsable(s)) return newSession();
    // App bị đóng ngay sau bước cuối, trước khi kịp lưu màn hình hoàn thành.
    return s.screen === 'guide' && s.step === s.solution.length ? { ...s, screen: 'done' } : s;
  } catch {
    return newSession();
  }
}

export function saveSession(s: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Không lưu được thì app vẫn dùng bình thường, chỉ mất tiến độ khi đóng.
  }
}
