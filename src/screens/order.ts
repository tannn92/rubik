import type { Face } from '../cube/types';

/** Mặt cần chụp và mặt nằm ở phía trên trong ảnh. Khớp hướng đọc của chuỗi trạng thái. */
export const CAPTURE_ORDER: readonly { face: Face; up: Face }[] = [
  { face: 'F', up: 'U' },
  { face: 'R', up: 'U' },
  { face: 'B', up: 'U' },
  { face: 'L', up: 'U' },
  { face: 'U', up: 'B' },
  { face: 'D', up: 'F' },
];
