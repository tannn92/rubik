export type CameraError = 'denied' | 'unavailable';

/**
 * Mở camera sau vào thẻ video. Khi không mở được, reject với một `CameraError`.
 * `onChange` được gọi khi hệ thống ngắt, tạm dừng hoặc trả lại camera.
 */
export async function openCamera(
  video: HTMLVideoElement,
  onChange: () => void = () => {},
): Promise<{ stop(): void }> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
    });
  } catch (e) {
    const denied = e instanceof DOMException && e.name === 'NotAllowedError';
    throw (denied ? 'denied' : 'unavailable') satisfies CameraError;
  }
  const events = new AbortController();
  for (const track of stream.getTracks()) {
    for (const type of ['ended', 'mute', 'unmute']) {
      track.addEventListener(type, onChange, { signal: events.signal });
    }
  }
  video.srcObject = stream;
  resume(video);
  return {
    stop() {
      events.abort();
      stream.getTracks().forEach((t) => t.stop());
      if (video.srcObject === stream) video.srcObject = null;
    },
  };
}

/** Không chờ kết quả: Safari có thể treo lời hứa này khi trang đang ẩn. */
export function resume(video: HTMLVideoElement): void {
  if (video.srcObject && video.paused) void video.play().catch(() => {});
}

const track = (video: HTMLVideoElement) => (video.srcObject as MediaStream | null)?.getVideoTracks()[0];

export const isCameraEnded = (video: HTMLVideoElement) => track(video)?.readyState !== 'live';
export const isCameraLive = (video: HTMLVideoElement) => !isCameraEnded(video) && !track(video)!.muted;
