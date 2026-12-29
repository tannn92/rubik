import { moveGeometry, rotateOnGrid } from '../../src/cube/geometry';
import { ALL_MOVES, type Move, type Vec3 } from '../../src/cube/types';
import { moveText } from '../../src/guide/text';

const TITLES: Record<Move, string> = {
  R: 'Xoay mặt phải lên trên',
  "R'": 'Xoay mặt phải xuống dưới',
  R2: 'Xoay mặt phải nửa vòng',
  L: 'Xoay mặt trái xuống dưới',
  "L'": 'Xoay mặt trái lên trên',
  L2: 'Xoay mặt trái nửa vòng',
  U: 'Xoay mặt trên sang trái',
  "U'": 'Xoay mặt trên sang phải',
  U2: 'Xoay mặt trên nửa vòng',
  D: 'Xoay mặt dưới sang phải',
  "D'": 'Xoay mặt dưới sang trái',
  D2: 'Xoay mặt dưới nửa vòng',
  F: 'Xoay mặt trước theo chiều kim đồng hồ',
  "F'": 'Xoay mặt trước ngược chiều kim đồng hồ',
  F2: 'Xoay mặt trước nửa vòng',
  B: 'Xoay mặt sau, cạnh trên đi sang trái',
  "B'": 'Xoay mặt sau, cạnh trên đi sang phải',
  B2: 'Xoay mặt sau nửa vòng',
};

test.each(ALL_MOVES)('%s: câu lệnh, số vòng, lời nhắc', (m) => {
  expect(moveText(m)).toEqual({
    title: TITLES[m],
    amount: m.endsWith('2') ? 'Nửa vòng' : 'Một phần tư vòng',
    ...('LBD'.includes(m[0]) && { note: 'Hình đang nghiêng để bạn thấy rõ. Vẫn cầm khối như cũ.' }),
  });
});

// Điểm nhìn thấy được của từng lớp; hướng nó dịch chuyển phải khớp với chữ trong câu lệnh.
const WATCHED: [Move, Vec3][] = [
  ['R', [1, 0, 1]], ["R'", [1, 0, 1]],
  ['L', [-1, 0, 1]], ["L'", [-1, 0, 1]],
  ['U', [0, 1, 1]], ["U'", [0, 1, 1]],
  ['D', [0, -1, 1]], ["D'", [0, -1, 1]],
  ['B', [0, 1, -1]], ["B'", [0, 1, -1]],
];
test.each(WATCHED)('%s: chữ khớp chiều xoay thật', (m, from) => {
  const { axis, layer, angle } = moveGeometry(m);
  expect(layer(from)).toBe(true);
  const to = rotateOnGrid(from, axis, angle);
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const word = 'RL'.includes(m[0]) ? (dy > 0 ? 'lên' : 'xuống') : dx > 0 ? 'sang phải' : 'sang trái';
  expect(moveText(m).title).toContain(word);
});
