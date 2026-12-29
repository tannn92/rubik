import { expect, test, type Page } from '@playwright/test';
import { faceImage, tap } from './helpers';

test.skip(({ browserName }) => browserName !== 'chromium', 'chỉ Chromium có camera giả');
test.use({
  permissions: ['camera'],
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
});

test('chạm đúp nút chụp chỉ ghi một mặt', async ({ page }) => {
  await page.goto('./');
  const shutter = page.getByRole('button', { name: 'Chụp', exact: true });
  await shutter.dblclick();
  await expect(page.getByRole('heading')).toHaveText('Mặt 1 trên 6');
  await page.waitForTimeout(330);
  await page.getByRole('button', { name: 'Dùng ảnh này' }).dblclick();
  await expect(page.getByRole('heading')).toHaveText('Mặt 2 trên 6');
  await expect(shutter).toBeVisible();
});

test('chụp lại trước khi dùng', async ({ page }) => {
  await page.goto('./');
  await tap(page.getByRole('button', { name: 'Chụp', exact: true }));
  await tap(page.getByRole('button', { name: 'Chụp lại' }));
  await expect(page.getByRole('button', { name: 'Chụp', exact: true })).toBeVisible();
  await expect(page.getByRole('heading')).toHaveText('Mặt 1 trên 6');
});

test('camera bị ngắt thì tự mở lại, mặt đã chụp còn nguyên', async ({ page }) => {
  await page.goto('./');
  await tap(page.getByRole('button', { name: 'Chụp', exact: true }));
  await tap(page.getByRole('button', { name: 'Dùng ảnh này' }));
  const track = () =>
    page.evaluate(() => {
      const t = (document.querySelector('video')!.srcObject as MediaStream | null)?.getVideoTracks()[0];
      return t && { id: t.id, state: t.readyState };
    });
  const before = await track();
  await page.evaluate(() => {
    (document.querySelector('video')!.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(async () => (await track())?.state).toBe('live');
  expect((await track())!.id).not.toBe(before!.id);
  await expect(page.getByRole('heading')).toHaveText('Mặt 2 trên 6');
});

const isLive = (page: Page) =>
  page.evaluate(() => {
    const v = document.querySelector('video')!;
    return (v.srcObject as MediaStream | null)?.getVideoTracks()[0]?.readyState === 'live' && !v.paused;
  });

test('camera tắt khi app vẫn đang hiện thì tự mở lại', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => isLive(page)).toBe(true);
  await page.evaluate(() => {
    const [track] = (document.querySelector('video')!.srcObject as MediaStream).getVideoTracks();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  });
  await expect.poll(() => isLive(page)).toBe(true);
});

test('video bị dừng trong lúc xem ảnh thì chạy lại khi bấm Hủy', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => isLive(page)).toBe(true);
  await page.locator('input[type=file]').setInputFiles(await faceImage(page, 'F'.repeat(9)));
  await expect(page.getByRole('button', { name: 'Hủy' })).toBeVisible();
  await page.evaluate(() => document.querySelector('video')!.pause());
  await tap(page.getByRole('button', { name: 'Hủy' }));
  await expect.poll(() => isLive(page)).toBe(true);
});

test('camera lỗi một lần thì bấm thử lại là được', async ({ page }) => {
  await page.addInitScript(() => {
    const media = navigator.mediaDevices;
    const original = media.getUserMedia.bind(media);
    media.getUserMedia = async () => {
      media.getUserMedia = original;
      throw new DOMException('bận', 'NotAllowedError');
    };
  });
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('App chưa được dùng camera');
  await tap(page.getByRole('button', { name: 'Thử lại camera' }));
  await expect.poll(() => isLive(page)).toBe(true);
  await expect(page.getByRole('button', { name: 'Chụp', exact: true })).toBeEnabled();
});

test('ảnh không đọc được: lời báo không bị hình camera che', async ({ page }) => {
  await page.goto('./');
  await expect.poll(() => isLive(page)).toBe(true);
  await page.locator('input[type=file]').setInputFiles({ name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('x') });
  const message = page.getByRole('status');
  await expect(message).toHaveText('Không đọc được ảnh này. Hãy chọn ảnh khác.');
  await expect(message).toHaveCSS('position', 'absolute');
  await tap(page.getByRole('button', { name: 'Chụp', exact: true }));
  await expect(message).toHaveText('Đặt khối rubik vừa khung');
});
