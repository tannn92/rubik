import { FACES, type Face, type Move, type Vec3 } from './types';

export const NORMAL: Record<Face, Vec3> = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
};

/** Vị trí ô ở hàng r, cột c khi nhìn thẳng vào mặt (U có B ở trên, D có F ở trên). */
const POSITION: Record<Face, (r: number, c: number) => Vec3> = {
  U: (r, c) => [c - 1, 1, r - 1],
  R: (r, c) => [1, 1 - r, 1 - c],
  F: (r, c) => [c - 1, 1 - r, 1],
  D: (r, c) => [c - 1, -1, 1 - r],
  L: (r, c) => [-1, 1 - r, c - 1],
  B: (r, c) => [1 - c, 1 - r, -1],
};

export interface Sticker {
  pos: Vec3;
  normal: Vec3;
}

export const STICKERS: readonly Sticker[] = FACES.flatMap((f) =>
  Array.from({ length: 9 }, (_, i) => ({
    pos: POSITION[f](Math.floor(i / 3), i % 3),
    normal: NORMAL[f],
  })),
);

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export interface MoveGeometry {
  axis: Vec3;
  layer: (p: Vec3) => boolean;
  /** Radian, theo quy tắc bàn tay phải quanh `axis`. */
  angle: number;
}

export function moveGeometry(m: Move): MoveGeometry {
  const axis = NORMAL[m[0] as Face];
  const quarterTurns = m[1] === "'" ? 1 : m[1] === '2' ? -2 : -1;
  return { axis, layer: (p) => dot(p, axis) === 1, angle: (quarterTurns * Math.PI) / 2 };
}

/** Xoay v quanh trục đơn vị (công thức Rodrigues), làm tròn về lưới nguyên. */
export function rotateOnGrid(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const k = dot(axis, v) * (1 - cos);
  const cross: Vec3 = [
    axis[1] * v[2] - axis[2] * v[1],
    axis[2] * v[0] - axis[0] * v[2],
    axis[0] * v[1] - axis[1] * v[0],
  ];
  const at = (i: 0 | 1 | 2) => Math.round(v[i] * cos + cross[i] * sin + axis[i] * k) + 0;
  return [at(0), at(1), at(2)];
}
