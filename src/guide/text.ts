import type { Face, Move } from '../cube/types';
import { t, type Messages } from '../i18n';

export interface MoveText {
  title: string;
  amount: string;
}

export function moveText(m: Move, words: Messages = t): MoveText {
  const face = m[0] as Face;
  const half = m[1] === '2';
  return {
    title: words.turn(words.face[face], half ? words.half : words.direction[face][m[1] === "'" ? 1 : 0]),
    amount: half ? words.halfTurn : words.quarterTurn,
  };
}
