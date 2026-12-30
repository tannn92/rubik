import { isCameraEnded, isCameraLive, openCamera, resume, type CameraError } from '../camera/camera';
import { cropSquare, frameInCover, frameInPhoto, panAndZoom, type Frame, type PhotoView } from '../camera/photo';
import { FACES, type Face } from '../cube/types';
import { CubeView } from '../guide/cubeView';
import { t } from '../i18n';
import { IS_NATIVE } from '../platform';
import { button, el, restartDialog } from '../ui';
import type { FaceSamples } from '../vision/classify';
import type { Rgb } from '../vision/color';
import { sampleFace } from '../vision/sample';
import { CAPTURE_ORDER } from './order';

const CAMERA_MESSAGE: Record<CameraError, string> = {
  denied: IS_NATIVE ? t.cameraDeniedApp : t.cameraDeniedWeb,
  unavailable: t.cameraUnavailable,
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
  /** Hộp giới thiệu, chỉ có ở bản store. */
  about?: HTMLDialogElement;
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
    button(t.retryCamera, 'btn secondary', () => void startCamera()),
  );
  const hint = el('p', { class: 'hint', role: 'status' });
  const stage = el('div', { class: 'stage' }, video, photo, frame, alert, hint);
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, change: () => void loadPhoto() });

  const pick = button(t.pickPhoto, 'btn secondary', () => file.click());
  const shutter = button('', 'shutter', takeShot, { 'aria-label': t.shutter });
  const spacer = o.onCancel
    ? button(t.goBack, 'btn secondary', o.onCancel)
    : el('span', { class: 'spacer' });
  const back = button('', 'btn secondary', backToCamera);
  const use = button(t.usePhoto, 'btn primary', accept);
  const updateShutter = () => (shutter.disabled = !video.videoWidth || !isCameraLive(video));
  video.addEventListener('loadedmetadata', updateShutter);
  video.addEventListener('emptied', updateShutter);
  updateShutter();
  const dialog = restartDialog(t.restartCapture, o.onRestart);
  const restart = button(t.startOver, 'link restart', () => dialog.showModal());
  const about = o.about ? [button(t.about, 'link about', () => o.about!.showModal())] : [];
  root.replaceChildren(
    el(
      'main',
      { class: 'screen capture' },
      el('header', {}, cubeCanvas, el('div', {}, title, hold), restart, ...about),
      stage,
      el('footer', {}, pick, shutter, spacer, back, use, file),
      dialog,
      ...(o.about ? [o.about] : []),
    ),
  );
  const cube = new CubeView(cubeCanvas);
  cube.setState(CENTERS_ONLY);

  function showStep(): void {
    const { face, up } = queue[0];
    title.textContent = o.only
      ? t.retakeFace(t.color[face])
      : t.faceOf(CAPTURE_ORDER.length - queue.length + 1, CAPTURE_ORDER.length);
    hold.textContent = t.holdFace(t.color[face], t.color[up]);
    restart.hidden = !!o.only || queue.length === CAPTURE_ORDER.length;
    for (const b of about) b.hidden = !restart.hidden;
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
    hint.textContent = mode === 'photo' ? t.fitPhoto : t.fitCube;
    pick.hidden = !live;
    shutter.hidden = !live || cameraFailed;
    spacer.hidden = !live;
    back.hidden = use.hidden = live;
    back.textContent = mode === 'photo' ? t.cancel : t.retake;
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
      hint.textContent = t.badPhoto;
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
