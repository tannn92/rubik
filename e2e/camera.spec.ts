import { expect, test } from '@playwright/test';
import { tap } from './helpers';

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
