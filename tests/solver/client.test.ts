import { SOLVED } from '../../src/cube/types';

type Reply = (w: FakeWorker, msg: { id: number; state?: string }) => void;

class FakeWorker {
  static made: FakeWorker[] = [];
  static reply: Reply = () => {};
  terminated = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  constructor() {
    FakeWorker.made.push(this);
  }
  postMessage(msg: { id: number; state?: string }) {
    FakeWorker.reply(this, msg);
  }
  terminate() {
    this.terminated = true;
  }
}

const answer: Reply = (w, { id, state }) => {
  if (state) queueMicrotask(() => w.onmessage?.({ data: { id, moves: ['R'] } }));
};

let client: typeof import('../../src/solver/client');
beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  vi.stubGlobal('Worker', FakeWorker);
  FakeWorker.made = [];
  client = await import('../../src/solver/client');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('trả về lời giải của worker', async () => {
  FakeWorker.reply = answer;
  await expect(client.solveInWorker(SOLVED)).resolves.toEqual(['R']);
});

test('quá giờ thì dừng worker, lần sau dùng worker mới', async () => {
  FakeWorker.reply = () => {};
  const pending = expect(client.solveInWorker(SOLVED, 20_000)).rejects.toThrow();
  await vi.advanceTimersByTimeAsync(20_000);
  await pending;
  expect(FakeWorker.made[0].terminated).toBe(true);

  FakeWorker.reply = answer;
  await expect(client.solveInWorker(SOLVED)).resolves.toEqual(['R']);
  expect(FakeWorker.made).toHaveLength(2);
});

test('worker hỏng thì báo lỗi, lần sau dùng worker mới', async () => {
  FakeWorker.reply = (w) => queueMicrotask(() => w.onerror?.({ message: 'hỏng' }));
  await expect(client.solveInWorker(SOLVED)).rejects.toThrow();
  FakeWorker.reply = answer;
  await expect(client.solveInWorker(SOLVED)).resolves.toEqual(['R']);
  expect(FakeWorker.made).toHaveLength(2);
});

test('warmUp hỏng không để lại worker hỏng', async () => {
  FakeWorker.reply = () => {};
  client.warmUp();
  FakeWorker.made[0].onerror?.({ message: 'hỏng' });
  FakeWorker.reply = answer;
  await expect(client.solveInWorker(SOLVED)).resolves.toEqual(['R']);
});
