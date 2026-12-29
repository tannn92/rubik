import { applyMoves } from '../src/cube/cube';
import { FACES, SOLVED, type Move } from '../src/cube/types';
import { loadSession, newSession, saveSession, type Session } from '../src/session';
import type { FaceSamples } from '../src/vision/classify';

const samples = Object.fromEntries(
  FACES.map((f) => [f, Array.from({ length: 9 }, () => [1, 2, 3])]),
) as unknown as FaceSamples;
const solution: Move[] = ["F'", 'U2', "R'"];
const state = applyMoves(SOLVED, ['R', 'U2', 'F']);
const guide: Session = { v: 1, screen: 'guide', samples, state, uncertain: [3], solution, step: 1 };

let store: Record<string, string>;
beforeEach(() => {
  store = {};
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => (store[k] = v),
  });
});
afterEach(() => vi.unstubAllGlobals());

test('lưu rồi mở lại đúng như cũ', () => {
  saveSession(guide);
  expect(loadSession()).toEqual(guide);
});

test('đang chụp dở vẫn giữ các mặt đã chụp', () => {
  const partial: Session = { ...newSession(), samples: { F: samples.F } };
  saveSession(partial);
  expect(loadSession()).toEqual(partial);
});

test.each([
  ['không có dữ liệu', undefined],
  ['JSON hỏng', '{'],
  ['null', 'null'],
  ['phiên bản khác', JSON.stringify({ ...guide, v: 0 })],
  ['màn hình lạ', JSON.stringify({ ...guide, screen: 'x' })],
  ['bước vượt quá', JSON.stringify({ ...guide, step: 4 })],
  ['bước âm', JSON.stringify({ ...guide, step: -1 })],
  ['lời giải không giải được', JSON.stringify({ ...guide, solution: ['R'] })],
  ['nước đi lạ', JSON.stringify({ ...guide, solution: ['X'] })],
  ['trạng thái sai độ dài', JSON.stringify({ ...guide, state: 'UUU' })],
  ['màn hình kiểm tra thiếu mặt', JSON.stringify({ ...guide, screen: 'review', samples: {} })],
  ['mẫu màu hỏng', JSON.stringify({ ...newSession(), samples: { F: [1] } })],
])('%s thì bắt đầu lại', (_, raw) => {
  if (raw !== undefined) store['rubik.session'] = raw;
  expect(loadSession()).toEqual(newSession());
});

test('localStorage bị chặn thì vẫn chạy', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => { throw new Error('bị chặn'); },
    setItem: () => { throw new Error('bị chặn'); },
  });
  expect(() => saveSession(guide)).not.toThrow();
  expect(loadSession()).toEqual(newSession());
});

test('đã xong bước cuối nhưng chưa kịp chuyển màn hình thì mở màn hình hoàn thành', () => {
  saveSession({ ...guide, step: 3 });
  expect(loadSession()).toEqual({ ...guide, step: 3, screen: 'done' });
});
