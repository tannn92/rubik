export type CameraError = 'denied' | 'unavailable';

/** Mở camera sau vào thẻ video. Khi không mở được, reject với một `CameraError`. */
export async function openCamera(video: HTMLVideoElement): Promise<{ stop(): void }> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
    });
  } catch (e) {
    const denied = e instanceof DOMException && e.name === 'NotAllowedError';
    throw (denied ? 'denied' : 'unavailable') satisfies CameraError;
  }
  video.srcObject = stream;
  // Trình duyệt có thể hoãn phát khi trang đang ẩn; lúc trang hiện lại sẽ phát tiếp.
  await video.play().catch(() => {});
  return {
    stop() {
      stream.getTracks().forEach((t) => t.stop());
      if (video.srcObject === stream) video.srcObject = null;
    },
  };
}

export function isCameraLive(video: HTMLVideoElement): boolean {
  const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
  return track?.readyState === 'live' && !track.muted;
}
