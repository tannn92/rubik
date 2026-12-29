import { frameInCover, frameInPhoto, OUTPUT_SIZE } from '../../src/camera/photo';
import { CAPTURE_ORDER } from '../../src/screens/order';

test('thứ tự chụp và chiều cầm', () => {
  expect(CAPTURE_ORDER.map((c) => [c.face, c.up])).toEqual([
    ['F', 'U'], ['R', 'U'], ['B', 'U'], ['L', 'U'], ['U', 'B'], ['D', 'F'],
  ]);
});

test('khung trên video tràn viền (cover) ứng với đúng vùng của video', () => {
  // Khung hiển thị 400x800, video 1600x1200: phóng 2/3, bề ngang hiển thị 1066,7 và bị cắt đều hai bên.
  const t = frameInCover({ width: 400, height: 800 }, { x: 50, y: 250, size: 300 }, 1600, 1200);
  expect(t.x).toBeCloseTo(575);
  expect(t.y).toBeCloseTo(375);
  expect(t.scale * OUTPUT_SIZE).toBeCloseTo(450);
});

test('khung trên ảnh đã kéo và phóng ứng với đúng vùng của ảnh', () => {
  const t = frameInPhoto({ x: -100, y: 20, zoom: 0.5 }, { x: 50, y: 250, size: 300 });
  expect(t).toEqual({ x: 300, y: 460, scale: 600 / OUTPUT_SIZE });
});
