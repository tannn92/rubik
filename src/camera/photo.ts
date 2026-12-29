export const OUTPUT_SIZE = 480;

/** Vùng vuông trong ảnh gốc: góc trên trái và số điểm ảnh gốc trên mỗi điểm ảnh kết quả. */
export interface Crop {
  x: number;
  y: number;
  scale: number;
}

/** Khung ngắm, tính theo góc trên trái của vùng hiển thị. */
export interface Frame {
  x: number;
  y: number;
  size: number;
}

/** Vị trí ảnh trong vùng hiển thị: góc trên trái và độ phóng. */
export interface PhotoView {
  x: number;
  y: number;
  zoom: number;
}

export function frameInPhoto(view: PhotoView, frame: Frame): Crop {
  return {
    x: (frame.x - view.x) / view.zoom,
    y: (frame.y - view.y) / view.zoom,
    scale: frame.size / view.zoom / OUTPUT_SIZE,
  };
}

/** Như `frameInPhoto`, cho nguồn hiển thị kiểu `object-fit: cover`. */
export function frameInCover(
  stage: { width: number; height: number },
  frame: Frame,
  srcW: number,
  srcH: number,
): Crop {
  const zoom = Math.max(stage.width / srcW, stage.height / srcH);
  return frameInPhoto(
    { x: (stage.width - srcW * zoom) / 2, y: (stage.height - srcH * zoom) / 2, zoom },
    frame,
  );
}

export function cropSquare(src: CanvasImageSource, crop: Crop): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = OUTPUT_SIZE;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const side = OUTPUT_SIZE * crop.scale;
  g.drawImage(src, crop.x, crop.y, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  return g.getImageData(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
}

/** Cho phép kéo bằng một ngón và phóng bằng hai ngón. Trả về hàm gỡ bỏ. */
export function panAndZoom(stage: HTMLElement, view: PhotoView, onChange: () => void): () => void {
  const points = new Map<number, { x: number; y: number }>();
  const abort = new AbortController();
  const { signal } = abort;

  const summary = () => {
    const p = [...points.values()];
    const x = p.reduce((n, q) => n + q.x, 0) / p.length;
    const y = p.reduce((n, q) => n + q.y, 0) / p.length;
    return { x, y, spread: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  };
  const local = (e: PointerEvent | WheelEvent) => {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const zoomAt = (at: { x: number; y: number }, factor: number) => {
    const zoom = Math.max(0.02, Math.min(20, view.zoom * factor));
    const k = zoom / view.zoom;
    view.x = at.x - (at.x - view.x) * k;
    view.y = at.y - (at.y - view.y) * k;
    view.zoom = zoom;
  };

  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    points.set(e.pointerId, local(e));
  }, { signal });
  stage.addEventListener('pointermove', (e) => {
    if (!points.has(e.pointerId)) return;
    const before = summary();
    points.set(e.pointerId, local(e));
    const after = summary();
    view.x += after.x - before.x;
    view.y += after.y - before.y;
    if (before.spread && after.spread) zoomAt(after, after.spread / before.spread);
    onChange();
  }, { signal });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    stage.addEventListener(type, (e) => points.delete(e.pointerId), { signal });
  }
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(local(e), Math.exp(-e.deltaY / 400));
    onChange();
  }, { signal, passive: false });

  return () => abort.abort();
}
