import { isCameraEnded, isCameraLive, openCamera, resume, type CameraError } from '../camera/camera';
import { cropSquare, frameInCover, frameInPhoto, panAndZoom, type Frame, type PhotoView } from '../camera/photo';
import { COLOR_NAME, FACES, type Face } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { button, el, restartDialog } from '../ui';
import type { FaceSamples } from '../vision/classify';
import type { Rgb } from '../vision/color';
import { sampleFace } from '../vision/sample';
import { CAPTURE_ORDER } from './order';

const CAMERA_MESSAGE: Record<CameraError, string> = {
  denied:
    'App chưa được dùng camera. Bấm Thử lại camera rồi chọn Cho phép. Nếu máy không hỏi: trên iPhone, mở Cài đặt, Ứng dụng, Safari, Camera; trên Android, giữ biểu tượng app, mở Thông tin ứng dụng, Quyền. Bạn cũng có thể chọn ảnh có sẵn.',
  unavailable: 'Không mở được camera trên máy này. Hãy thử lại hoặc chọn ảnh có sẵn.',
};

/** Khối xám, chỉ các ô tâm có màu: tâm là thứ duy nhất chắc chắn đúng với khối của người dùng. */
const CENTERS_ONLY = FACES.map((f) => `????${f}????`).join('');

interface Options {
  samples: Partial<FaceSamples>;
  only?: Face;
  onFace(f: Face, s: Rgb[]): void;
  onDone(): void;
  /** Chỉ dùng khi chụp lại một mặt. */
  onCancel?(): void;
  onRestart(): void;
}

type Mode = 'camera' | 'photo' | 'frozen';

export function captureScreen(root: HTMLElement, o: Options): () => void {
  const queue = o.only
    ? CAPTURE_ORDER.filter((c) => c.face === o.only)
    : CAPTURE_ORDER.filter((c) => !o.samples[c.face]);
  let mode: Mode = 'camera';
  let camera: { stop(): void } | null = null;
  let opening = false;
  let checkAgain = false;
  let cameraFailed = false;
  let disposed = false;
  let shot: ImageData | null = null;
  let stopPan = () => {};
  const view: PhotoView = { x: 0, y: 0, zoom: 1 };

  const title = el('h1');
  const hold = el('p', { class: 'hold' });
  const cubeCanvas = el('canvas', { class: 'hold-cube', 'aria-hidden': 'true' });
  const video = el('video', { playsinline: true, muted: true, autoplay: true });
  video.muted = true;
  const photo = el('img', { class: 'photo', alt: '', draggable: 'false' });
  const still = el('canvas', { class: 'still' });
  const frame = el('div', { class: 'frame' }, still, ...Array.from({ length: 9 }, () => el('i')));
  const alertText = el('p');
  const alert = el(
    'div',
    { class: 'camera-error', role: 'alert' },
    alertText,
    button('Thử lại camera', 'btn secondary', () => void startCamera()),
  );
  const hint = el('p', { class: 'hint', role: 'status' });
  const stage = el('div', { class: 'stage' }, video, photo, frame, alert, hint);
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, change: () => void loadPhoto() });

  const pick = button('Chọn ảnh', 'btn secondary', () => file.click());
  const shutter = button('', 'shutter', takeShot, { 'aria-label': 'Chụp' });
  const spacer = o.onCancel
    ? button('Quay lại', 'btn secondary', o.onCancel)
    : el('span', { class: 'spacer' });
  const back = button('', 'btn secondary', backToCamera);
  const use = button('Dùng ảnh này', 'btn primary', accept);
  const updateShutter = () => (shutter.disabled = !video.videoWidth || !isCameraLive(video));
  video.addEventListener('loadedmetadata', updateShutter);
  video.addEventListener('emptied', updateShutter);
  updateShutter();
  const dialog = restartDialog('Các mặt đã chụp sẽ bị bỏ.', o.onRestart);
  const restart = button('Chụp lại từ đầu', 'link restart', () => dialog.showModal());
  root.replaceChildren(
    el(
      'main',
      { class: 'screen capture' },
      el('header', {}, cubeCanvas, el('div', {}, title, hold), restart),
      stage,
      el('footer', {}, pick, shutter, spacer, back, use, file),
      dialog,
    ),
  );
  const cube = new CubeView(cubeCanvas);
  cube.setState(CENTERS_ONLY);

  function showStep(): void {
    const { face, up } = queue[0];
    title.textContent = o.only
      ? `Chụp lại mặt ${COLOR_NAME[face]}`
      : `Mặt ${CAPTURE_ORDER.length - queue.length + 1} trên ${CAPTURE_ORDER.length}`;
    hold.textContent = `Tâm ${COLOR_NAME[face]}, mặt ${COLOR_NAME[up]} ở trên`;
    restart.hidden = !!o.only || queue.length === CAPTURE_ORDER.length;
    cube.showFace(face, up);
    setMode('camera');
  }

  function setMode(next: Mode): void {
    mode = next;
    const live = mode === 'camera';
    const noCamera = live && cameraFailed;
    video.hidden = mode === 'photo' || cameraFailed;
    photo.hidden = mode !== 'photo';
    still.hidden = mode !== 'frozen';
    frame.hidden = noCamera;
    alert.hidden = !noCamera;
    hint.hidden = noCamera;
    hint.textContent = mode === 'photo' ? 'Kéo và phóng ảnh cho khối vừa khung' : 'Đặt khối rubik vừa khung';
    pick.hidden = !live;
    shutter.hidden = !live || cameraFailed;
    spacer.hidden = !live;
    back.hidden = use.hidden = live;
    back.textContent = mode === 'photo' ? 'Hủy' : 'Chụp lại';
    if (mode !== 'photo') stopPan();
    if (live) resume(video);
    updateShutter();
  }

  function frameRect(): Frame {
    const s = stage.getBoundingClientRect();
    const f = frame.getBoundingClientRect();
    return { x: f.left - s.left, y: f.top - s.top, size: f.width };
  }

  function takeShot(): void {
    shot = cropSquare(
      video,
      frameInCover(stage.getBoundingClientRect(), frameRect(), video.videoWidth, video.videoHeight),
    );
    still.width = shot.width;
    still.height = shot.height;
    still.getContext('2d')!.putImageData(shot, 0, 0);
    setMode('frozen');
  }

  async function loadPhoto(): Promise<void> {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    if (photo.src) URL.revokeObjectURL(photo.src);
    photo.src = URL.createObjectURL(chosen);
    try {
      await photo.decode();
    } catch {
      hint.textContent = 'Không đọc được ảnh này. Hãy chọn ảnh khác.';
      hint.hidden = false;
      return;
    }
    if (disposed) return;
    setMode('photo');
    const f = frameRect();
    view.zoom = f.size / Math.min(photo.naturalWidth, photo.naturalHeight);
    view.x = f.x + (f.size - photo.naturalWidth * view.zoom) / 2;
    view.y = f.y + (f.size - photo.naturalHeight * view.zoom) / 2;
    const place = () => {
      photo.style.width = `${photo.naturalWidth * view.zoom}px`;
      photo.style.transform = `translate(${view.x}px, ${view.y}px)`;
    };
    place();
    stopPan();
    stopPan = panAndZoom(stage, view, place);
  }

  function accept(): void {
    const image = mode === 'photo' ? cropSquare(photo, frameInPhoto(view, frameRect())) : shot;
    if (!image) return;
    shot = null;
    o.onFace(queue.shift()!.face, sampleFace(image));
    if (queue.length) showStep();
    else o.onDone();
  }

  function backToCamera(): void {
    shot = null;
    setMode('camera');
  }

  async function startCamera(): Promise<void> {
    if (opening || disposed) return;
    opening = true;
    camera?.stop();
    camera = null;
    try {
      const opened = await openCamera(video, onCameraChange);
      if (disposed) return opened.stop();
      camera = opened;
      cameraFailed = false;
    } catch (e) {
      cameraFailed = true;
      alertText.textContent = CAMERA_MESSAGE[e as CameraError] ?? CAMERA_MESSAGE.unavailable;
    } finally {
      opening = false;
    }
    if (disposed) return;
    setMode(mode);
    if (checkAgain) {
      checkAgain = false;
      onVisible();
    }
  }

  /** Camera bị hệ thống ngắt, tạm dừng hoặc trả lại trong lúc đang dùng. */
  function onCameraChange(): void {
    updateShutter();
    if (isCameraEnded(video)) onVisible();
    else resume(video);
  }

  function onVisible(): void {
    if (document.visibilityState !== 'visible') return;
    if (opening) checkAgain = true;
    else if (isCameraLive(video)) resume(video);
    else void startCamera();
  }

  document.addEventListener('visibilitychange', onVisible);
  showStep();
  void startCamera();

  return () => {
    disposed = true;
    document.removeEventListener('visibilitychange', onVisible);
    stopPan();
    camera?.stop();
    if (photo.src) URL.revokeObjectURL(photo.src);
    cube.dispose();
  };
}
