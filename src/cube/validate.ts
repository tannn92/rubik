import { STICKERS } from './geometry';
import { FACES, SOLVED, type Face } from './types';

export type Validation =
  | { ok: true; solved: boolean }
  | { ok: false; kind: 'count'; over: Face[]; under: Face[] }
  | { ok: false; kind: 'piece'; stickers: number[] }
  | { ok: false; kind: 'unsolvable' };

/**
 * Ô của từng mảnh, theo thứ tự chuẩn: ô trên trục U/D đứng đầu (cạnh tầng giữa thì ô trên F/B),
 * góc đi theo chiều kim đồng hồ khi nhìn từ ngoài vào.
 */
const PIECES: readonly number[][] = (() => {
  const groups = new Map<string, number[]>();
  STICKERS.forEach((s, i) => {
    const k = String(s.pos);
    groups.set(k, [...(groups.get(k) ?? []), i]);
  });
  const rank = (i: number) => {
    const { normal } = STICKERS[i];
    return normal[1] !== 0 ? 0 : normal[2] !== 0 ? 1 : 2;
  };
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => {
      const sorted = [...g].sort((a, b) => rank(a) - rank(b));
      if (sorted.length === 3) {
        const [x, y, z] = STICKERS[sorted[0]].pos;
        // Tích ba tọa độ cho biết thứ tự (y, z, x) đang thuận hay ngược chiều kim đồng hồ.
        if (x * y * z > 0) [sorted[1], sorted[2]] = [sorted[2], sorted[1]];
      }
      return sorted;
    });
})();

const CORNERS = PIECES.filter((p) => p.length === 3);
const EDGES = PIECES.filter((p) => p.length === 2);

interface Placed {
  home: number;
  twist: number;
}

/** Tìm mảnh nào đang nằm ở `slot`; null nếu không có mảnh như vậy. */
function identify(state: string, slot: number[], homes: number[][]): Placed | null {
  const colors = slot.map((i) => state[i]);
  for (let home = 0; home < homes.length; home++) {
    const wanted = homes[home].map((i) => SOLVED[i]);
    for (let twist = 0; twist < slot.length; twist++) {
      if (wanted.every((c, k) => c === colors[(k + twist) % slot.length])) return { home, twist };
    }
  }
  return null;
}

function isOddPermutation(p: number[]): boolean {
  const seen = new Set<number>();
  let odd = false;
  for (let i = 0; i < p.length; i++) {
    for (let j = i, length = 0; !seen.has(j); j = p[j], length++) {
      seen.add(j);
      if (length > 0) odd = !odd;
    }
  }
  return odd;
}

export function validate(state: string): Validation {
  const count = (f: Face) => [...state].filter((c) => c === f).length;
  const over = FACES.filter((f) => count(f) > 9);
  const under = FACES.filter((f) => count(f) < 9);
  if (over.length || under.length) return { ok: false, kind: 'count', over, under };

  const corners = CORNERS.map((slot) => identify(state, slot, CORNERS));
  const edges = EDGES.map((slot) => identify(state, slot, EDGES));

  const bad = new Set<number>();
  const collectBad = (placed: (Placed | null)[], slots: number[][]) =>
    placed.forEach((p, i) => {
      if (!p || placed.some((q, j) => j !== i && q?.home === p.home)) slots[i].forEach((s) => bad.add(s));
    });
  collectBad(corners, CORNERS);
  collectBad(edges, EDGES);
  if (bad.size) return { ok: false, kind: 'piece', stickers: [...bad].sort((a, b) => a - b) };

  const sum = (placed: (Placed | null)[]) => placed.reduce((n, p) => n + p!.twist, 0);
  const homes = (placed: (Placed | null)[]) => placed.map((p) => p!.home);
  if (
    sum(corners) % 3 !== 0 ||
    sum(edges) % 2 !== 0 ||
    isOddPermutation(homes(corners)) !== isOddPermutation(homes(edges))
  ) {
    return { ok: false, kind: 'unsolvable' };
  }
  return { ok: true, solved: state === SOLVED };
}
