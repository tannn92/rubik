import { expect, test, type Page } from '@playwright/test';
import { applyMoves } from '../src/cube/cube';
import { SOLVED, type Move } from '../src/cube/types';
import { openWith, tap } from './helpers';

// Bản store chạy trong trình duyệt; AdMob ở đây là bản giả của thư viện, không gọi mạng.
const solution: Move[] = ["F'", 'U2', "R'"];
const state = applyMoves(SOLVED, ['R', 'U2', 'F']);
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const noApps = (page: Page) => page.route('**/apps.json', (r) => r.fulfill({ json: { apps: [] } }));
const asAge = (page: Page, age: string) => page.addInitScript((a) => localStorage.setItem('app.age', a), age);

test('lần đầu mở: chào, hỏi năm sinh, không gợi ý tuổi, rồi vào chụp', async ({ page }) => {
  await page.goto('./');
  await expect(heading(page)).toHaveText('Welcome to Cube Rescue');
  await expect(page.getByText('Completely free')).toBeVisible();
  const year = page.getByLabel('What year were you born?');
  await expect(year).toHaveValue('');
  const go = page.getByRole('button', { name: 'Continue' });
  await expect(go).toBeDisabled();
  await year.selectOption(String(new Date().getFullYear() - 8));
  await tap(go);
  await expect(heading(page)).toHaveText('Side 1 of 6');
  expect(await page.evaluate(() => localStorage.getItem('app.age'))).toBe('child');
  await page.reload();
  await expect(heading(page)).toHaveText('Side 1 of 6');
});

test('Giới thiệu có chính sách, hỗ trợ và câu không liên quan nhãn hiệu', async ({ page }) => {
  await asAge(page, 'adult');
  await page.goto('./');
  await tap(page.getByRole('button', { name: 'About' }));
  const about = page.getByRole('dialog', { name: 'Cube Rescue' });
  await expect(about.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', /^https:.*privacy\.html$/);
  await expect(about.getByRole('link', { name: 'Support' })).toHaveAttribute('href', /^https:.*support\.html$/);
  await expect(about).toContainText('not affiliated');
  await tap(about.getByRole('button', { name: 'Close' }));
  await expect(about).toBeHidden();
});

for (const age of ['child', 'adult']) {
  test(`${age}: giải xong rồi giải khối khác không bị kẹt vì quảng cáo`, async ({ page }) => {
    await asAge(page, age);
    await noApps(page);
    await openWith(page, { screen: 'guide', state, solution, step: 2 });
    await tap(page.getByRole('button', { name: 'Next' }));
    await expect(heading(page)).toHaveText('Done! Your cube is solved.');
    await expect(page.getByText('More apps')).toBeHidden();
    await tap(page.getByRole('button', { name: 'Solve another cube' }));
    await expect(heading(page)).toHaveText('Side 1 of 6');
  });
}

test('App khác hiện sau khi giải xong, có nhãn quảng cáo', async ({ page }) => {
  await asAge(page, 'child');
  const app = {
    id: 'com.x.draw', name: { en: 'Draw', vi: 'Vẽ' }, icon: 'https://tannn92.github.io/rubik/icons/192.png',
    ios: 'https://apps.apple.com/app/id123', android: 'https://play.google.com/store/apps/details?id=com.x.draw',
  };
  await page.route('**/apps.json', (r) => r.fulfill({ json: { apps: [app] }, headers: { 'access-control-allow-origin': '*' } }));
  await openWith(page, { screen: 'guide', state, solution, step: 2 });
  await tap(page.getByRole('button', { name: 'Next' }));
  await expect(page.getByText('More apps from us (ad)')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Draw' })).toHaveAttribute('href', app.ios);
});

const SIZES = { 'iPhone SE': [375, 667], 'iPad mini': [744, 1133], 'iPad ngang': [1194, 834] } as const;
for (const [device, [width, height]] of Object.entries(SIZES)) {
  test(`${device}: mọi nút và chữ nằm trong màn hình`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await noApps(page);
    const fits = async () => {
      const out = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('main h1, main p, main button, main select, main a')]
          .filter((e) => e.checkVisibility() && !e.closest('dialog'))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1;
          })
          .map((e) => e.className + ':' + e.textContent),
      );
      expect(out).toEqual([]);
    };
    await page.goto('./');
    await expect(heading(page)).toHaveText('Welcome to Cube Rescue');
    await fits();
    await page.evaluate(() => localStorage.setItem('app.age', 'child'));
    await page.reload();
    await expect(heading(page)).toHaveText('Side 1 of 6');
    await fits();
    for (const session of [
      { screen: 'review' as const, state },
      { screen: 'guide' as const, state, solution },
      { screen: 'guide' as const, state, solution: ['B' as Move, "B'" as Move, ...solution], step: 1 },
      { screen: 'done' as const, state, solution, step: 3 },
    ]) {
      await openWith(page, session);
      await expect(heading(page)).toBeVisible();
      await fits();
    }
  });
}

test('phần quảng cáo không nạp được thì app vẫn mở', async ({ page }) => {
  await asAge(page, 'adult');
  await page.route('**/src/monetize/index.ts*', (r) => r.abort());
  await page.goto('./');
  await expect(heading(page)).toHaveText('Side 1 of 6');
});
