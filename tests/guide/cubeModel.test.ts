import { Quaternion, Vector3 } from 'three';
import { applyMove, applyMoves } from '../../src/cube/cube';
import { STICKERS } from '../../src/cube/geometry';
import { ALL_MOVES, COLOR_HEX, SOLVED, type Face } from '../../src/cube/types';
import { CubeModel } from '../../src/guide/cubeModel';
import { Color } from 'three';

const START = applyMoves(SOLVED, ['R', 'U2', "F'", 'L', 'D', 'B2']);
const FACE_BY_HEX = new Map(Object.entries(COLOR_HEX).map(([f, hex]) => [new Color(hex).getHexString(), f as Face]));

/** Đọc màu đang nhìn thấy ở 54 vị trí, từ tọa độ thật của các ô trong cảnh 3D. */
function visibleState(model: CubeModel): string {
  model.root.updateMatrixWorld(true);
  const seen = new Map<string, Face>();
  for (const s of model.stickers) {
    const p = s.getWorldPosition(new Vector3());
    const n = new Vector3(0, 0, 1).applyQuaternion(s.getWorldQuaternion(new Quaternion()));
    const key = [p.x, p.y, p.z, n.x, n.y, n.z].map((v) => Math.round(v) + 0).join();
    seen.set(key, FACE_BY_HEX.get(s.material.color.getHexString())!);
  }
  return STICKERS.map(({ pos, normal }) => {
    const p = pos.map((v, i) => Math.round(v + normal[i] * 0.505));
    return seen.get([...p, ...normal].join());
  }).join('');
}

test.each(ALL_MOVES)('%s: động tác chạy hết thì khớp mô hình', (m) => {
  const model = new CubeModel();
  model.setState(START);
  model.turn(m, 1);
  expect(visibleState(model)).toBe(applyMove(START, m));
});

test('trở về đầu động tác thì như chưa xoay', () => {
  const model = new CubeModel();
  model.setState(START);
  model.turn('R', 1);
  model.turn('U', 0.4);
  model.turn('U', 0);
  expect(visibleState(model)).toBe(START);
});
