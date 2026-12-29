import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { STICKERS } from '../cube/geometry';
import { COLOR_HEX, type Face } from '../cube/types';

const NEUTRAL = '#59606b';
const PLASTIC = '#0c0e11';

/** Khối rubik 3D: 27 khối con, 54 ô màu. Không phụ thuộc WebGL. */
export class CubeModel {
  readonly root = new Group();
  readonly cubies: Group[] = [];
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
          this.cubies.push(cubie);
          this.root.add(cubie);
        }
    const front = new Vector3(0, 0, 1);
    for (const { pos, normal } of STICKERS) {
      const n = new Vector3(...normal);
      const sticker = new Mesh(plane, new MeshBasicMaterial());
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
}
