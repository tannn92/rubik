import { dot, moveGeometry, rotateOnGrid } from '../../src/cube/geometry';
import { ALL_MOVES, type Vec3 } from '../../src/cube/types';
import { arrowPlacement } from '../../src/guide/arrow';

test.each(ALL_MOVES)('%s: mũi tên nằm trên mặt trước hoặc mặt trên, đúng lớp', (m) => {
  const { on, at } = arrowPlacement(m);
  expect(on).toEqual(m[0] === 'B' ? [0, 1, 0] : [0, 0, 1]);
  expect(moveGeometry(m).layer(at)).toBe(true);
});

test.each(ALL_MOVES.filter((m) => m[0] !== 'F' && !m.endsWith('2')))('%s: mũi tên thẳng chỉ đúng chiều xoay', (m) => {
  const { at, direction } = arrowPlacement(m);
  const { axis, angle } = moveGeometry(m);
  const to = rotateOnGrid(at, axis, angle);
  const moved: Vec3 = [to[0] - at[0], to[1] - at[1], to[2] - at[2]];
  expect(dot(direction!, moved)).toBe(1);
});
