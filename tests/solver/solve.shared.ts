import { applyMoves } from '../../src/cube/cube';
import { SOLVED } from '../../src/cube/types';
import { solve } from '../../src/solver/solve';
import { randomStates } from '../helpers';

/** 1000 khối chia thành 4 file để Vitest chạy song song. */
export function solveBatch(seed: number) {
  test(`250 khối ngẫu nhiên (hạt giống ${seed}): đúng và tối đa 22 bước`, () => {
    for (const s of randomStates(250, seed)) {
      const moves = solve(s);
      expect(moves.length).toBeLessThanOrEqual(22);
      expect(applyMoves(s, moves)).toBe(SOLVED);
    }
  }, 180_000);
}
