import { SOLVED } from '../../src/cube/types';
import { solve } from '../../src/solver/solve';

test('khối đã giải thì không có bước nào', () => {
  expect(solve(SOLVED)).toEqual([]);
});

test('khối không hợp lệ thì báo lỗi', () => {
  expect(() => solve('R' + SOLVED.slice(1))).toThrow();
});
