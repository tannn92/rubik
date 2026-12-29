import { DoubleSide, Group, Mesh, MeshBasicMaterial, Quaternion, Shape, ShapeGeometry, Vector3 } from 'three';
import { moveGeometry } from '../cube/geometry';
import type { Move } from '../cube/types';

const RADIUS = 1;

/** Cung mũi tên dẹt quanh gốc, đi ngược chiều kim đồng hồ từ -span/2 tới span/2. */
function arrowShape(span: number, grow: number): Shape {
  const half = 0.13 + grow;
  const head = 0.34 + grow * 1.8;
  const [start, end] = [-span / 2 - grow, span / 2 - 0.3];
  const tip = span / 2 + 0.12 + grow * 1.6;
  const at = (r: number, a: number) => [r * Math.cos(a), r * Math.sin(a)] as const;
  const shape = new Shape();
  shape.moveTo(...at(RADIUS - half, start));
  shape.absarc(0, 0, RADIUS + half, start, end, false);
  shape.lineTo(...at(RADIUS + head, end));
  shape.lineTo(...at(RADIUS, tip));
  shape.lineTo(...at(RADIUS - head, end));
  shape.absarc(0, 0, RADIUS - half, end, start, true);
  return shape;
}

/** Mũi tên nằm trên mặt đang xoay, ở phía cạnh mà câu lệnh nhắc tới. */
export function moveArrow(m: Move): Group {
  const { axis, angle } = moveGeometry(m);
  const span = m[1] === '2' ? Math.PI * 0.95 : Math.PI / 2;
  const group = new Group();
  const flat = new Group();
  [
    { color: '#ffffff', grow: 0.07, z: 0 },
    { color: '#111111', grow: 0, z: 0.01 },
  ].forEach(({ color, grow, z }) => {
    const mesh = new Mesh(
      new ShapeGeometry(arrowShape(span, grow), 32),
      new MeshBasicMaterial({ color, side: DoubleSide }),
    );
    mesh.position.z = z;
    flat.add(mesh);
  });

  const normal = new Vector3(...axis);
  group.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal));
  group.position.copy(normal).multiplyScalar(1.53);
  const toward = (axis[2] !== 0 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1)).applyQuaternion(
    group.quaternion.clone().invert(),
  );
  flat.rotation.z = Math.atan2(toward.y, toward.x);
  if (angle < 0) flat.scale.y = -1;
  group.add(flat);
  return group;
}
