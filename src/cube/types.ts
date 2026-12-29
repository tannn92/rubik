export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export type Move = Face | `${Face}'` | `${Face}2`;
/** x sang phải, y lên trên, z về phía người xem. */
export type Vec3 = readonly [number, number, number];

export const FACES: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
export const ALL_MOVES: readonly Move[] = FACES.flatMap((f): Move[] => [f, `${f}'`, `${f}2`]);
export const SOLVED = FACES.map((f) => f.repeat(9)).join('');

export const COLOR_HEX: Record<Face, string> = {
  U: '#f5f5f2',
  R: '#d3222a',
  F: '#16a34a',
  D: '#ffd21f',
  L: '#ff7a1a',
  B: '#1f5fd6',
};

export const COLOR_NAME: Record<Face, string> = {
  U: 'trắng',
  R: 'đỏ',
  F: 'xanh lá',
  D: 'vàng',
  L: 'cam',
  B: 'xanh dương',
};
