import { expect, test } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED } from '../src/cube/types';
import { addAllFaces, readState, type Shape } from './helpers';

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
