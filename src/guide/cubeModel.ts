import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { moveGeometry, STICKERS } from '../cube/geometry';
import { COLOR_HEX, type Face, type Move, type Vec3 } from '../cube/types';

const NEUTRAL = '#59606b';
const PLASTIC = '#0c0e11';
const DIMMED = 0.35;

/** Khối rubik 3D: 27 khối con, 54 ô màu. Không phụ thuộc WebGL. */
export class CubeModel {
  readonly root = new Group();
  private readonly cubies: { group: Group; home: Vec3 }[] = [];
  readonly stickers: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];

  constructor() {
    const box = new BoxGeometry(1, 1, 1);
    const plane = new PlaneGeometry(0.86, 0.86);
    const plastic = new MeshBasicMaterial({ color: PLASTIC });
    const byPosition = new Map<string, Group>();
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const cubie = new Group();
          cubie.position.set(x, y, z);
          cubie.add(new Mesh(box, plastic));
          byPosition.set(String([x, y, z]), cubie);
          this.cubies.push({ group: cubie, home: [x, y, z] });
          this.root.add(cubie);
        }
    const front = new Vector3(0, 0, 1);
    for (const { pos, normal } of STICKERS) {
      const n = new Vector3(...normal);
      const sticker = new Mesh(plane, new MeshBasicMaterial({ transparent: true }));
      sticker.position.copy(n).multiplyScalar(0.505);
      sticker.quaternion.copy(new Quaternion().setFromUnitVectors(front, n));
      byPosition.get(String(pos))!.add(sticker);
      this.stickers.push(sticker);
    }
  }

  /** Ký tự không phải tên mặt được tô màu xám trung tính. */
  setState(state: string): void {
    this.stickers.forEach((s, i) => s.material.color.set(COLOR_HEX[state[i] as Face] ?? NEUTRAL));
  }

  /** Xoay lớp của `m` từ trạng thái đầu; `progress` từ 0 đến 1. */
  turn(m: Move, progress: number): void {
    const { axis, layer, angle } = moveGeometry(m);
    const pivot = new Vector3(...axis);
    for (const { group, home } of this.cubies) {
      group.position.set(...home);
      group.quaternion.identity();
      if (!layer(home)) continue;
      group.position.applyAxisAngle(pivot, angle * progress);
      group.quaternion.setFromAxisAngle(pivot, angle * progress);
    }
  }

  /** Làm mờ mọi ô ngoài lớp của `m`; null thì hiện rõ tất cả. */
  highlight(m: Move | null): void {
    const layer = m && moveGeometry(m).layer;
    this.stickers.forEach((s, i) => (s.material.opacity = !layer || layer(STICKERS[i].pos) ? 1 : DIMMED));
  }
}
