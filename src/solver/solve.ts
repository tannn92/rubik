import Cube from 'cubejs';
import { applyMoves } from '../cube/cube';
import { SOLVED, type Move } from '../cube/types';
import { validate } from '../cube/validate';

let ready = false;

/** Tạo bảng tra, mất khoảng một giây. Chỉ làm một lần. */
export function prepare(): void {
  if (ready) return;
  Cube.initSolver();
  ready = true;
}

export function solve(state: string): Move[] {
  const v = validate(state);
  if (!v.ok) throw new Error(`Khối không hợp lệ: ${v.kind}`);
  if (v.solved) return [];
  prepare();
  const moves = Cube.fromString(state).solve(22).trim().split(/\s+/) as Move[];
  if (applyMoves(state, moves) !== SOLVED) throw new Error('Lời giải không qua được bước kiểm chứng');
  return moves;
}
