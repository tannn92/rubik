import { expect, test, type Page } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED } from '../src/cube/types';
import { addFace, faceOf, openWith, readState, tap } from './helpers';

const STATE = applyMoves(SOLVED, ['R', 'U', "F'", 'L2', 'D', 'B', "U'", 'R2']);
const replace = (s: string, i: number, c: string) => s.slice(0, i) + c + s.slice(i + 1);
const swap = (s: string, i: number, j: number) => replace(replace(s, i, s[j]), j, s[i]);
const sticker = (page: Page, i: number) => page.locator(`[data-sticker="${i}"]`);
const solveButton = (page: Page) => page.getByRole('button', { name: 'Tìm lời giải' });

test('sửa một ô bằng cách chạm ô rồi chạm màu, tải lại vẫn còn', async ({ page }) => {
  await openWith(page, { state: replace(STATE, 0, STATE[0] === 'D' ? 'U' : 'D'), uncertain: [0, 5] });
  await expect(page.locator('.uncertain')).toHaveCount(2);
  await sticker(page, 0).click();
  const name = { U: 'trắng', R: 'đỏ', F: 'xanh lá', D: 'vàng', L: 'cam', B: 'xanh dương' }[STATE[0]]!;
  await page.getByRole('group', { name: 'Chọn màu' }).getByRole('button', { name, exact: true }).click();
  expect(await readState(page)).toBe(STATE);
  await expect(page.locator('.uncertain')).toHaveCount(1);
  await page.reload();
  expect(await readState(page)).toBe(STATE);
});

test('thừa thiếu màu', async ({ page }) => {
  await openWith(page, { state: 'R' + SOLVED.slice(1) });
  await tap(solveButton(page));
  await expect(page.getByRole('alert')).toHaveText('Thừa màu đỏ, thiếu màu trắng. Mỗi màu phải đủ 9 ô.');
});

test('mảnh không có thật thì đánh dấu đúng ô', async ({ page }) => {
  await openWith(page, { state: swap(SOLVED, 9, 20) });
  await tap(solveButton(page));
  await expect(page.getByRole('alert')).toContainText('Các ô được đánh dấu không khớp với khối thật.');
  const marked = await page.locator('.bad').evaluateAll((e) => e.map((x) => Number((x as HTMLElement).dataset.sticker)));
  expect(marked.sort((a, b) => a - b)).toEqual([8, 9, 20]);
});

test('khối không giải được', async ({ page }) => {
  await openWith(page, { state: swap(SOLVED, 7, 19) });
  await tap(solveButton(page));
  await expect(page.getByRole('alert')).toContainText('khối từng bị tháo và lắp sai');
});

test('khối đã giải sẵn', async ({ page }) => {
  await openWith(page, { state: SOLVED });
  await tap(solveButton(page));
  await expect(page.getByRole('alert')).toHaveText('Khối này đã đủ 6 mặt rồi.');
  await tap(page.getByRole('button', { name: 'Giải khối khác' }));
  await expect(page.getByRole('heading')).toHaveText('Mặt 1 trên 6');
});

test('chụp lại một mặt không đổi 5 mặt kia, kể cả ô đã sửa tay', async ({ page }) => {
  // Ô 0 được sửa tay thành màu khác với lúc chụp.
  const edited = replace(STATE, 0, STATE[0] === 'D' ? 'U' : 'D');
  await openWith(page, { state: edited }, STATE);
  await tap(page.getByRole('button', { name: 'Chụp lại mặt đỏ' }));
  await expect(page.getByRole('heading')).toHaveText('Chụp lại mặt đỏ');
  await tap(page.getByRole('button', { name: 'Quay lại' }));
  expect(await readState(page)).toBe(edited);
  await tap(page.getByRole('button', { name: 'Chụp lại mặt đỏ' }));
  const flipped = [...faceOf(STATE, 'R')].reverse().join('');
  await addFace(page, flipped);
  expect(await readState(page)).toBe(edited.slice(0, 9) + flipped + edited.slice(18));
});

test('lỗi khi tìm lời giải: giữ màu và cho thử lại', async ({ page }) => {
  await page.route(/solver\/worker|worker-/, (r) => r.abort());
  await openWith(page, { state: STATE });
  await tap(solveButton(page));
  await expect(page.getByRole('alert')).toHaveText('Chưa tìm được lời giải. Màu bạn nhập vẫn còn.');
  expect(await readState(page)).toBe(STATE);
  await page.unroute(/solver\/worker|worker-/);
  await tap(page.getByRole('button', { name: 'Thử lại' }));
  await expect(page.getByRole('heading')).toHaveText('Cầm khối như hình');
});

for (const width of [360, 412]) {
  test(`mọi ô nằm trọn trong khung ở bề ngang ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await openWith(page, { state: STATE });
    const overflow = await page.locator('.net').evaluate((net) => {
      const right = net.getBoundingClientRect().right;
      return Math.max(...[...net.querySelectorAll('.sticker')].map((s) => s.getBoundingClientRect().right - right));
    });
    expect(overflow).toBeLessThan(1);
  });
}

test('Chụp lại từ đầu có hỏi lại', async ({ page }) => {
  await openWith(page, { state: STATE });
  await tap(page.getByRole('button', { name: 'Chụp lại từ đầu' }));
  await tap(page.getByRole('dialog').getByRole('button', { name: 'Hủy' }));
  expect(await readState(page)).toBe(STATE);
  await tap(page.getByRole('button', { name: 'Chụp lại từ đầu' }));
  await tap(page.getByRole('dialog').getByRole('button', { name: 'Chụp lại khối' }));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mặt 1 trên 6');
});
