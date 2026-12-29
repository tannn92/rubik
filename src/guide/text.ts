import type { Face, Move } from '../cube/types';

const FACE_NAME: Record<Face, string> = {
  U: 'mặt trên',
  R: 'mặt phải',
  F: 'mặt trước',
  D: 'mặt dưới',
  L: 'mặt trái',
  B: 'mặt sau',
};

/** Phần chữ chỉ chiều, theo mắt người đang cầm khối: [thuận, ngược]. */
const DIRECTION: Record<Face, readonly [string, string]> = {
  U: [' sang trái', ' sang phải'],
  R: [' lên trên', ' xuống dưới'],
  F: [' theo chiều kim đồng hồ', ' ngược chiều kim đồng hồ'],
  D: [' sang phải', ' sang trái'],
  L: [' xuống dưới', ' lên trên'],
  B: [', cạnh trên đi sang trái', ', cạnh trên đi sang phải'],
};

export interface MoveText {
  title: string;
  amount: 'Một phần tư vòng' | 'Nửa vòng';
  note?: string;
}

export function moveText(m: Move): MoveText {
  const face = m[0] as Face;
  const half = m[1] === '2';
  const direction = half ? ' nửa vòng' : DIRECTION[face][m[1] === "'" ? 1 : 0];
  return {
    title: `Xoay ${FACE_NAME[face]}${direction}`,
    amount: half ? 'Nửa vòng' : 'Một phần tư vòng',
    ...('LBD'.includes(face) && { note: 'Hình đang nghiêng để bạn thấy rõ. Vẫn cầm khối như cũ.' }),
  };
}
