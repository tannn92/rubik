import { prepare, solve } from './solve';

self.onmessage = (e: MessageEvent<{ id: number; state?: string }>) => {
  const { id, state } = e.data;
  if (!state) return prepare();
  try {
    self.postMessage({ id, moves: solve(state) });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
