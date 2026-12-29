import { FACES, type Face } from '../cube/types';
import { labDistance, median, rgbToLab, type Lab, type Rgb } from './color';

/** 9 mẫu mỗi mặt, theo thứ tự đọc. */
export type FaceSamples = Record<Face, readonly Rgb[]>;

const UNCERTAIN_MARGIN = 0.15;
const MAX_ROUNDS = 10;

/** Thuật toán Hungary cho ma trận vuông. Trả về cột được gán cho từng hàng. */
function assign(cost: number[][]): number[] {
  const n = cost.length;
  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(n + 1).fill(0);
  const rowOf = new Array<number>(n + 1).fill(0);
  const way = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    rowOf[0] = i;
    let col = 0;
    const best = new Array<number>(n + 1).fill(Infinity);
    const used = new Array<boolean>(n + 1).fill(false);
    do {
      used[col] = true;
      const row = rowOf[col];
      let delta = Infinity;
      let next = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const reduced = cost[row - 1][j - 1] - u[row] - v[j];
        if (reduced < best[j]) {
          best[j] = reduced;
          way[j] = col;
        }
        if (best[j] < delta) {
          delta = best[j];
          next = j;
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[rowOf[j]] += delta;
          v[j] -= delta;
        } else best[j] -= delta;
      }
      col = next;
    } while (rowOf[col] !== 0);
    while (col) {
      rowOf[col] = rowOf[way[col]];
      col = way[col];
    }
  }
  const result = new Array<number>(n);
  for (let j = 1; j <= n; j++) result[rowOf[j] - 1] = j - 1;
  return result;
}

const isCenter = (i: number) => i % 9 === 4;

/** Phân loại 54 ô: mỗi màu đúng 9 ô, mốc màu là chính các ô tâm của khối này. */
export function classify(samples: FaceSamples): { state: string; uncertain: number[] } {
  const labs: Lab[] = FACES.flatMap((f) => samples[f].map(rgbToLab));
  const free = labs.map((_, i) => i).filter((i) => !isCenter(i));
  const groups = labs.map((_, i) => Math.floor(i / 9)); // ô tâm luôn giữ nhóm của mặt
  let anchors = FACES.map((_, g) => labs[g * 9 + 4]);

  for (let round = 0; round < MAX_ROUNDS; round++) {
    // Mỗi màu còn 8 chỗ, nên cột j thuộc màu j / 8.
    const cost = free.map((i) => free.map((_, j) => labDistance(labs[i], anchors[j >> 3])));
    let changed = round === 0;
    assign(cost).forEach((column, row) => {
      const g = column >> 3;
      if (groups[free[row]] !== g) changed = true;
      groups[free[row]] = g;
    });
    if (!changed) break;
    anchors = FACES.map((_, g) => {
      const members = labs.filter((_, i) => groups[i] === g);
      const channel = (k: 0 | 1 | 2) => median(members.map((m) => m[k]));
      return [channel(0), channel(1), channel(2)] as const;
    });
  }

  const uncertain = free.filter((i) => {
    const own = labDistance(labs[i], anchors[groups[i]]);
    const other = Math.min(...anchors.filter((_, g) => g !== groups[i]).map((a) => labDistance(labs[i], a)));
    return own + other === 0 || (other - own) / (own + other) < UNCERTAIN_MARGIN;
  });
  return { state: groups.map((g) => FACES[g]).join(''), uncertain };
}
