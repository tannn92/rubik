import { DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector3 } from 'three';
import { moveGeometry } from '../cube/geometry';
import type { Move, Vec3 } from '../cube/types';

const FRONT: Vec3 = [0, 0, 1];
const TOP: Vec3 = [0, 1, 0];

export interface ArrowPlacement {
  /** Mặt mang mũi tên: luôn là một trong hai mặt nhìn thấy, trước hoặc trên. */
  on: Vec3;
  /** Ô giữa của hàng hoặc cột cần xoay. */
  at: Vec3;
  /** Hướng ô đó đi; null khi xoay chính mặt trước, vì lúc đó mũi tên là vòng cung. */
  direction: Vec3 | null;
}

export function arrowPlacement(m: Move): ArrowPlacement {
  const { axis, angle } = moveGeometry(m);
  if (m[0] === 'F') return { on: FRONT, at: FRONT, direction: null };
  const on = m[0] === 'B' ? TOP : FRONT;
  const s = Math.sign(angle);
  return {
    on,
    at: [axis[0] + on[0], axis[1] + on[1], axis[2] + on[2]],
    direction: [
      s * (axis[1] * on[2] - axis[2] * on[1]) + 0,
      s * (axis[2] * on[0] - axis[0] * on[2]) + 0,
      s * (axis[0] * on[1] - axis[1] * on[0]) + 0,
    ],
  };
}

/** Mũi tên thẳng dọc trục x. Nửa vòng có hai đầu nhọn nối nhau. */
function straight(half: boolean, grow: number): Shape {
  const w = 0.12 + grow;
  const head = 0.32 + grow * 1.6;
  const shape = new Shape();
  shape.moveTo(-1.2 - grow, -w);
  const heads = half ? [0.35, 0.85] : [0.8];
  const outline: [number, number][] = [];
  heads.forEach((x, i) => {
    outline.push([x - grow * 0.6, -w], [x - grow * 0.6, -head]);
    const last = i === heads.length - 1;
    outline.push(last ? [x + 0.42 + grow * 1.4, 0] : [x + 0.42 - w, -w]);
  });
  outline.forEach(([x, y]) => shape.lineTo(x, y));
  [...outline].reverse().slice(1).forEach(([x, y]) => shape.lineTo(x, -y));
  shape.lineTo(-1.2 - grow, w);
  return shape;
}

/** Vòng cung quanh gốc, đi ngược chiều kim đồng hồ từ -span/2 tới span/2. */
function curved(span: number, grow: number): Shape {
  const w = 0.13 + grow;
  const head = 0.34 + grow * 1.8;
  const [start, end] = [-span / 2 - grow, span / 2 - 0.3];
  const at = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;
  const shape = new Shape();
  shape.moveTo(...at(1 - w, start));
  shape.absarc(0, 0, 1 + w, start, end, false);
  shape.lineTo(...at(1 + head, end));
  shape.lineTo(...at(1, span / 2 + 0.12 + grow * 1.6));
  shape.lineTo(...at(1 - head, end));
  shape.absarc(0, 0, 1 - w, end, start, true);
  return shape;
}

export function moveArrow(m: Move): Group {
  const { on, at, direction } = arrowPlacement(m);
  const half = m[1] === '2';
  const group = new Group();
  [
    { color: '#ffffff', grow: 0.07 },
    { color: '#111111', grow: 0 },
  ].forEach(({ color, grow }, i) => {
    const shape = direction ? straight(half, grow) : curved(half ? Math.PI * 0.95 : Math.PI / 2, grow);
    // Luôn vẽ đè lên trên, vì góc của lớp đang xoay nhô ra phía trước mũi tên.
    const material = new MeshBasicMaterial({ color, side: DoubleSide, depthTest: false, transparent: true });
    const mesh = new Mesh(new ShapeGeometry(shape, 32), material);
    mesh.renderOrder = 10 + i;
    group.add(mesh);
  });

  const z = new Vector3(...on);
  if (direction) {
    const x = new Vector3(...direction);
    group.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
  } else {
    group.rotation.z = Math.PI / 2;
    if (moveGeometry(m).angle < 0) group.scale.y = -1;
  }
  group.position.set(...at).addScaledVector(z, 0.53);
  return group;
}
