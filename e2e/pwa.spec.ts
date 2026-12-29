import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED } from '../src/cube/types';
import { addAllFaces, openWith, readState, tap } from './helpers';

const STATE = applyMoves(SOLVED, ['R', 'U', "F'", 'L2', 'D', 'B', "U'", 'R2']);

test('tắt mạng vẫn đi hết luồng, không gọi ra ngoài', async ({ page, context }) => {
  test.setTimeout(60_000);
  const foreign: string[] = [];
  page.on('request', (r) => {
    if (!/^(blob:|data:|http:\/\/localhost:5198\/)/.test(r.url())) foreign.push(r.url());
  });
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();

  await addAllFaces(page, STATE);
  expect(await readState(page)).toBe(STATE);
  await tap(page.getByRole('button', { name: 'Tìm lời giải' }));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cầm khối như hình', { timeout: 20_000 });
  await tap(page.getByRole('button', { name: 'Bắt đầu' }));
  const total = Number((await page.getByRole('heading', { level: 1 }).textContent())!.split(' ').at(-1));
  expect(total).toBeLessThanOrEqual(22);
  for (let i = 0; i < total; i++) await tap(page.getByRole('button', { name: 'Tiếp' }));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xong! Khối rubik đã đủ 6 mặt.');
  expect(foreign).toEqual([]);
});

test('manifest và biểu tượng', async ({ page, request }) => {
  await page.goto('./');
  const url = (href: string | null) => new URL(href!, page.url()).href;
  const manifestUrl = url(await page.locator('link[rel=manifest]').getAttribute('href'));
  const manifest = await (await request.get(manifestUrl)).json();
  expect(manifest).toMatchObject({
    name: 'Giải Rubik', start_url: '/rubik/', scope: '/rubik/', display: 'standalone', lang: 'vi',
  });
  const icons = manifest.icons.map((i: { src: string }) => new URL(i.src, manifestUrl).href);
  icons.push(url(await page.locator('link[rel=apple-touch-icon]').getAttribute('href')));
  expect(icons).toHaveLength(4);
  for (const icon of icons) {
    expect((await request.get(icon)).headers()['content-type']).toBe('image/png');
  }
});

test('?mau=1: lưu mẫu màu kèm đáp án đã sửa; bình thường không có nút', async ({ page }) => {
  await openWith(page, { state: STATE });
  await expect(page.getByRole('button', { name: 'Lưu mẫu' })).toHaveCount(0);
  await page.goto('./?mau=1');
  const download = page.waitForEvent('download');
  await tap(page.getByRole('button', { name: 'Lưu mẫu' }));
  const fixture = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
  expect(fixture.truth).toBe(STATE);
  expect(Object.keys(fixture.samples).sort()).toEqual(['B', 'D', 'F', 'L', 'R', 'U']);
  expect(typeof fixture.device).toBe('string');
});
