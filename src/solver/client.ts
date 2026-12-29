import type { Move } from '../cube/types';

interface Answer {
  id: number;
  moves?: Move[];
  error?: string;
}

let worker: Worker | null = null;
let nextId = 1;

function discard(): void {
  worker?.terminate();
  worker = null;
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onerror = discard;
  }
  return worker;
}

/** Chuẩn bị sẵn bảng tra trong lúc người dùng chụp ảnh. */
export function warmUp(): void {
  getWorker().postMessage({ id: 0 });
}

export function solveInWorker(state: string, timeoutMs = 20_000): Promise<Move[]> {
  return new Promise((resolve, reject) => {
    const w = getWorker();
    const id = nextId++;
    const fail = (message: string) => {
      clearTimeout(timer);
      discard();
      reject(new Error(message));
    };
    const timer = setTimeout(() => fail('Tìm lời giải quá lâu'), timeoutMs);
    w.onerror = (e) => fail(e.message || 'Luồng tìm lời giải bị lỗi');
    w.onmessage = (e: MessageEvent<Answer>) => {
      if (e.data.id !== id) return;
      if (!e.data.moves) return fail(e.data.error ?? 'Không có lời giải');
      clearTimeout(timer);
      w.onerror = discard;
      resolve(e.data.moves);
    };
    w.postMessage({ id, state });
  });
}
