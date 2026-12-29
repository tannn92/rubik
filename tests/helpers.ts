import { applyMoves } from '../src/cube/cube';
import { ALL_MOVES, SOLVED } from '../src/cube/types';

/** Bộ sinh số giả ngẫu nhiên có hạt giống (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomStates(n: number, seed: number): string[] {
  const rand = rng(seed);
  return Array.from({ length: n }, () =>
    applyMoves(
      SOLVED,
      Array.from({ length: 25 }, () => ALL_MOVES[Math.floor(rand() * ALL_MOVES.length)]),
    ),
  );
}
