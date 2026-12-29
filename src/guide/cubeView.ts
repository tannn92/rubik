import { Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import { NORMAL } from '../cube/geometry';
import type { Face, Vec3 } from '../cube/types';
import { CubeModel } from './cubeModel';

const DISTANCE = 9;
const CAMERA_MS = 400;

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
  private frame = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene.add(this.model.root);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(canvas);
    this.fit();
  }

  setState(state: string): void {
    this.model.setState(state);
    this.requestFrame();
  }

  showFace(f: Face, up: Face): void {
    this.lookAlong(faceView(f, up));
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
      this.camera.quaternion.slerpQuaternions(this.cameraFrom, this.cameraTo, t * t * (3 - 2 * t));
      this.camera.position.set(0, 0, DISTANCE).applyQuaternion(this.camera.quaternion);
      moving = t < 1;
    }
    this.renderer.render(this.scene, this.camera);
    if (moving) this.requestFrame();
  }
}
