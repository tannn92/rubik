import { median, type Rgb } from './color';

export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const INNER = 0.7;
/** Ô tâm hay có logo ở giữa, nên chỉ lấy vành bên ngoài. */
const CENTER_RING = [0.55, 0.75] as const;

/** Lấy màu 9 ô từ ảnh vuông đã cắt sát một mặt, theo thứ tự đọc. */
export function sampleFace({ width, height, data }: Pixels): Rgb[] {
  const cellW = width / 3;
  const cellH = height / 3;
  return Array.from({ length: 9 }, (_, i) => {
    const cx = ((i % 3) + 0.5) * cellW;
    const cy = (Math.floor(i / 3) + 0.5) * cellH;
    const [min, max] = i === 4 ? CENTER_RING : [0, INNER];
    const channels: [number[], number[], number[]] = [[], [], []];
    for (let y = Math.ceil(cy - (max * cellH) / 2); y < cy + (max * cellH) / 2; y++) {
      for (let x = Math.ceil(cx - (max * cellW) / 2); x < cx + (max * cellW) / 2; x++) {
        const distance = Math.max(Math.abs(x - cx) / (cellW / 2), Math.abs(y - cy) / (cellH / 2));
        if (distance < min) continue;
        const p = (y * width + x) * 4;
        for (let k = 0; k < 3; k++) channels[k].push(data[p + k]);
      }
    }
    return [median(channels[0]), median(channels[1]), median(channels[2])];
  });
}
