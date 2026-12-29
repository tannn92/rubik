import { expect, test, type Page } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED, type Move } from '../src/cube/types';
import { openWith, tap } from './helpers';

const solution: Move[] = ["F'", 'U2', "R'"];
const state = applyMoves(SOLVED, ['R', 'U2', 'F']);
const next = (page: Page) => page.getByRole('button', { name: 'Tiếp' });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

test('cách cầm, từng bước, lùi, tải lại, hoàn thành', async ({ page }) => {
  await openWith(page, { screen: 'guide', state, solution });
  await expect(heading(page)).toHaveText('Cầm khối như hình');
  await expect(page.getByText('Trắng ở trên, xanh lá ở trước')).toBeVisible();
  await tap(page.getByRole('button', { name: 'Bắt đầu' }));
  await expect(heading(page)).toHaveText('Bước 1 trên 3');
  await expect(page.getByText('Xoay mặt trước ngược chiều kim đồng hồ')).toBeVisible();

  await page.waitForTimeout(330);
  await next(page).dblclick();
  await expect(heading(page)).toHaveText('Bước 2 trên 3');
  await expect(page.getByText('Nửa vòng', { exact: true })).toBeVisible();

  await page.reload();
  await expect(heading(page)).toHaveText('Bước 2 trên 3');
  await tap(page.getByRole('button', { name: 'Lùi' }));
  await expect(heading(page)).toHaveText('Bước 1 trên 3');

  for (let i = 0; i < 3; i++) await tap(next(page));
  await expect(heading(page)).toHaveText('Xong! Khối rubik đã đủ 6 mặt.');
  await tap(page.getByRole('button', { name: 'Giải khối khác' }));
  await expect(heading(page)).toHaveText('Mặt 1 trên 6');
});

test('Tôi xoay nhầm: hỏi lại trước khi bỏ tiến độ', async ({ page }) => {
  await openWith(page, { screen: 'guide', state, solution, step: 1 });
  await tap(page.getByRole('button', { name: 'Tôi xoay nhầm' }));
  await tap(page.getByRole('dialog').getByRole('button', { name: 'Hủy' }));
  await expect(heading(page)).toHaveText('Bước 2 trên 3');
  await tap(page.getByRole('button', { name: 'Tôi xoay nhầm' }));
  await tap(page.getByRole('dialog').getByRole('button', { name: 'Chụp lại khối' }));
  await expect(heading(page)).toHaveText('Mặt 1 trên 6');
});

test('nút Lùi và Tiếp cao ít nhất 56 px và nằm trọn trong màn hình', async ({ page }) => {
  await openWith(page, { screen: 'guide', state, solution, step: 1 });
  for (const name of ['Lùi', 'Tiếp']) {
    const box = (await page.getByRole('button', { name }).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(56);
    expect(box.y + box.height).toBeLessThanOrEqual(874);
  }
});

test('mất ngữ cảnh WebGL rồi có lại thì khối đứng yên vẫn hiện', async ({ page }) => {
  await openWith(page, { screen: 'guide', state, solution });
  const canvas = page.locator('canvas.cube');
  await page.waitForTimeout(500);
  const before = await canvas.screenshot();
  await canvas.evaluate(async (c: HTMLCanvasElement) => {
    const lose = c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    lose.loseContext();
    await new Promise((r) => setTimeout(r, 200));
    lose.restoreContext();
    await new Promise((r) => setTimeout(r, 400));
  });
  expect((await canvas.screenshot()).equals(before)).toBe(true);
});
