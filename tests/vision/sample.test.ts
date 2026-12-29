import type { Rgb } from '../../src/vision/color';
import { sampleFace } from '../../src/vision/sample';

const SIZE = 300;
const COLORS: Rgb[] = [
  [211, 34, 42], [22, 163, 74], [31, 95, 214],
  [255, 210, 31], [245, 245, 242], [255, 122, 26],
  [22, 163, 74], [211, 34, 42], [255, 210, 31],
];

function draw() {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4).fill(255);
  const rect = (x0: number, y0: number, w: number, h: number, [r, g, b]: Rgb) => {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) data.set([r, g, b, 255], (y * SIZE + x) * 4);
  };
  rect(0, 0, SIZE, SIZE, [15, 15, 15]);
  COLORS.forEach((c, i) => rect((i % 3) * 100 + 12, Math.floor(i / 3) * 100 + 12, 76, 76, c));
  return { img: { width: SIZE, height: SIZE, data }, rect };
}

test('mỗi ô trả về đúng màu dù có viền đen', () => {
  expect(sampleFace(draw().img)).toEqual(COLORS);
});

test('vệt chói chiếm 20% ô không làm đổi màu', () => {
  const { img, rect } = draw();
  rect(30, 30, 45, 45, [255, 255, 255]);
  expect(sampleFace(img)[0]).toEqual(COLORS[0]);
});

test('logo ở ô tâm không làm đổi màu', () => {
  const { img, rect } = draw();
  rect(128, 128, 45, 45, [31, 95, 214]);
  expect(sampleFace(img)[4]).toEqual([245, 245, 242]);
});
