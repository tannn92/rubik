import { moveGeometry, rotateOnGrid, STICKERS, type Sticker } from './geometry';
import { ALL_MOVES, type Move } from './types';

const key = (s: Sticker) => `${s.pos}|${s.normal}`;
const INDEX = new Map(STICKERS.map((s, i) => [key(s), i]));

/** destination[i]: ô thứ i chuyển tới đâu. Suy ra từ hình học để luôn khớp với khối 3D. */
function destinations(m: Move): number[] {
  const { axis, layer, angle } = moveGeometry(m);
  return STICKERS.map((s, i) =>
    layer(s.pos)
      ? INDEX.get(
          key({ pos: rotateOnGrid(s.pos, axis, angle), normal: rotateOnGrid(s.normal, axis, angle) }),
        )!
      : i,
  );
}

const DESTINATIONS = new Map(ALL_MOVES.map((m) => [m, destinations(m)]));

export function applyMove(state: string, m: Move): string {
  const next = new Array<string>(54);
  DESTINATIONS.get(m)!.forEach((to, from) => (next[to] = state[from]));
  return next.join('');
}

export function applyMoves(state: string, ms: readonly Move[]): string {
  return ms.reduce(applyMove, state);
}
