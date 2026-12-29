import Cube from 'cubejs';
import { ALL_MOVES, FACES, SOLVED } from '../../src/cube/types';
import { STICKERS } from '../../src/cube/geometry';
import { applyMove, applyMoves } from '../../src/cube/cube';

test.each(ALL_MOVES)('%s khớp cubejs', (m) => {
  const c = new Cube();
  c.move("R U2 F' L D B2");
  const before = c.asString();
  c.move(m);
  expect(applyMove(before, m)).toBe(c.asString());
});

test.each(FACES)('%s bốn lần về như cũ', (f) => {
  expect(applyMoves(SOLVED, [f, f, f, f])).toBe(SOLVED);
});

test('có đủ 18 bước khác nhau', () => {
  expect(new Set(ALL_MOVES).size).toBe(18);
});

test('54 ô có vị trí và hướng khác nhau', () => {
  expect(new Set(STICKERS.map((s) => JSON.stringify(s))).size).toBe(54);
});
