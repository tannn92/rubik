import { expect, test } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED } from '../src/cube/types';
import { addAllFaces, addFace, faceOf, openWith, readState, tap, type Shape } from './helpers';

const STATE = applyMoves(SOLVED, ['R', 'U', "F'", 'L2', 'D', 'B', "U'", 'R2']);

for (const shape of ['square', 'landscape', 'exif6'] as Shape[]) {
  test(`không có camera: chọn 6 ảnh (${shape}) thì nhận đúng 54 ô`, async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Chọn ảnh' })).toBeVisible();
    await expect(page.getByRole('heading')).toHaveText('Mặt 1 trên 6');
    await expect(page.getByText('Tâm xanh lá, mặt trắng ở trên')).toBeVisible();
    await addAllFaces(page, STATE, shape);
    expect(await readState(page)).toBe(STATE);
  });
}

test('không có camera thì giải thích và không hiện nút chụp', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('alert')).toContainText('chọn ảnh có sẵn');
  await expect(page.getByRole('button', { name: 'Chụp', exact: true })).toBeHidden();
});

test('đang chụp dở có thể bắt đầu lại', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Chụp lại từ đầu' })).toBeHidden();
  await addFace(page, faceOf(STATE, 'F'));
  await expect(page.getByRole('heading')).toHaveText('Mặt 2 trên 6');
  await tap(page.getByRole('button', { name: 'Chụp lại từ đầu' }));
  await tap(page.getByRole('dialog').getByRole('button', { name: 'Chụp lại khối' }));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mặt 1 trên 6');
});

test('đủ 6 mặt nhưng chưa kịp chuyển màn hình thì mở màn hình kiểm tra', async ({ page }) => {
  await openWith(page, { screen: 'capture', state: STATE });
  expect(await readState(page)).toBe(STATE);
});

test('màn hình đã lưu không mở được thì quay về từ đầu', async ({ page }) => {
  await openWith(page, { screen: 'guide', state: applyMoves(SOLVED, ['R']), solution: ["R'"] });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function () {
      HTMLCanvasElement.prototype.getContext = original;
      throw new Error('hỏng');
    } as typeof original;
  });
  await page.reload();
  await expect(page.getByRole('heading')).toHaveText('Mặt 1 trên 6');
});

test('ảnh không đọc được thì báo lỗi nhìn thấy được', async ({ page }) => {
  await page.goto('./');
  await page.locator('input[type=file]').setInputFiles({ name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('x') });
  await expect(page.getByRole('status')).toHaveText('Không đọc được ảnh này. Hãy chọn ảnh khác.');
});
