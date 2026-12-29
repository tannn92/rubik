import { type Group, Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import { NORMAL } from '../cube/geometry';
import type { Face, Move, Vec3 } from '../cube/types';
import { moveArrow } from './arrow';
import { CubeModel } from './cubeModel';

/** Bán kính vùng khối chiếm khi một lớp đang xoay. */
const REACH = 2.5;
const CAMERA_MS = 400;
const PAUSE_MS = 500;
const TURN_MS = 900;
const HOLD_MS = 700;

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Hướng camera nhìn về tâm khối từ phía `from`. */
export function lookFrom(from: Vec3, up: Vec3): Quaternion {
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().lookAt(new Vector3(...from), new Vector3(), new Vector3(...up)),
  );
}

/** Nhìn gần như thẳng vào mặt `f`, hé một chút mặt `up` để biết chiều cầm. */
export function faceView(f: Face, up: Face): Quaternion {
  const from = new Vector3(...NORMAL[f]).addScaledVector(new Vector3(...NORMAL[up]), 0.5);
  return lookFrom([from.x, from.y, from.z], NORMAL[up]);
}

/** Góc nhìn của người đang cầm khối: thấy mặt trên, trước, phải. */
const HOLDING = lookFrom([0.75, 0.8, 1.2], [0, 1, 0]);
/**
 * Góc nghiêng để thấy ba mặt bị khuất. Trái và phải trên hình luôn trùng với tay người cầm,
 * nên mặt sau được nhìn từ trên xuống chứ không đi vòng ra sau.
 */
const TILTED: Partial<Record<string, Quaternion>> = {
  L: lookFrom([-1, 0.6, 1], [0, 1, 0]),
  D: lookFrom([0.55, -1, 0.95], [0, 1, 0]),
  B: lookFrom([0.45, 1, -0.95], [0, 0, -1]),
};

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class CubeView {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(32, 1, 1, 30);
  private readonly model = new CubeModel();
  private readonly resize: ResizeObserver;
  private cameraFrom = new Quaternion();
  private cameraTo: Quaternion | null = null;
  private cameraStart = 0;
  private distance = 9;
  private frame = 0;
  private move: Move | null = null;
  private moveStart = 0;
  private arrow: Group | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene.add(this.model.root);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(canvas);
    canvas.addEventListener('webglcontextrestored', () => this.requestFrame());
    this.fit();
  }

  setState(state: string): void {
    this.model.setState(state);
    this.requestFrame();
  }

  showFace(f: Face, up: Face): void {
    this.lookAlong(faceView(f, up));
  }

  showHolding(): void {
    this.lookAlong(HOLDING);
  }

  /** Lặp lại động tác mẫu của `m` cho đến khi gọi `stop` hoặc `demo` khác. */
  demo(m: Move): void {
    this.stop();
    this.move = m;
    this.moveStart = performance.now() + CAMERA_MS;
    this.model.highlight(m);
    this.arrow = moveArrow(m);
    this.scene.add(this.arrow);
    this.lookAlong(TILTED[m[0]] ?? HOLDING);
  }

  stop(): void {
    if (this.move) this.model.turn(this.move, 0);
    if (this.arrow) this.scene.remove(this.arrow);
    this.model.highlight(null);
    this.move = this.arrow = null;
    this.requestFrame();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private lookAlong(target: Quaternion): void {
    const first = this.cameraTo === null;
    this.cameraFrom.copy(this.camera.quaternion);
    this.cameraTo = target;
    this.cameraStart = first || reducedMotion() ? -Infinity : performance.now();
    this.requestFrame();
  }

  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const vertical = (this.camera.fov * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(vertical) * this.camera.aspect);
    this.distance = REACH / Math.sin(Math.min(vertical, horizontal));
    this.requestFrame();
  }

  private requestFrame(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame((now) => this.draw(now));
  }

  private draw(now: number): void {
    let moving = false;
    if (this.cameraTo) {
      const t = Math.min(1, Math.max(0, (now - this.cameraStart) / CAMERA_MS));
      this.camera.quaternion.slerpQuaternions(this.cameraFrom, this.cameraTo, smooth(t));
      this.camera.position.set(0, 0, this.distance).applyQuaternion(this.camera.quaternion);
      moving = t < 1;
    }
    if (this.move && !reducedMotion()) {
      const t = Math.max(0, now - this.moveStart) % (PAUSE_MS + TURN_MS + HOLD_MS);
      this.model.turn(this.move, smooth(Math.min(1, Math.max(0, (t - PAUSE_MS) / TURN_MS))));
      moving = true;
    }
    this.renderer.render(this.scene, this.camera);
    if (moving) this.requestFrame();
  }
}
