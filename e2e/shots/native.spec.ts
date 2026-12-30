// Tạo ảnh cho App Store: SHOTS=1 npx playwright test e2e/shots --project=native
import { test } from '@playwright/test';
import { applyMoves } from '../../src/cube/cube';
import { SOLVED, type Move } from '../../src/cube/types';
import { openWith } from '../helpers';

test.skip(!process.env.SHOTS, 'chỉ chạy khi cần ảnh');
const scramble: Move[] = ['R', 'U2', "F'", 'L', 'D', "B'", 'R2', 'U', 'F', "L'", 'D2', 'B'];
const solution = [...scramble].reverse().map((m) => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`) as Move);
const state = applyMoves(SOLVED, scramble);
const CAPTION = {
  en: ['One clear move at a time', 'Always hold it the same way', 'Fix any color with a tap', 'Solved!'],
  vi: ['Mỗi lần chỉ một bước', 'Cầm một kiểu từ đầu tới cuối', 'Sai màu? Chạm để sửa', 'Xong đủ 6 mặt!'],
};
const DEVICE = { iphone: [440, 956, 3], ipad: [1032, 1376, 2] } as const;

for (const [device, [width, height, scale]] of Object.entries(DEVICE)) {
  for (const lang of ['en', 'vi'] as const) {
    test(`${device} ${lang}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width, height }, deviceScaleFactor: scale, locale: lang === 'vi' ? 'vi-VN' : 'en-US', baseURL: 'http://localhost:5197/',
      });
      const page = await context.newPage();
      await page.addInitScript(() => localStorage.setItem('app.age', 'child'));
      await page.route('**/apps.json', (r) => r.fulfill({ json: { apps: [] } }));
      const sessions = [
        { screen: 'guide' as const, state, solution, step: 4 },
        { screen: 'guide' as const, state, solution, step: 0 },
        { screen: 'review' as const, state },
        { screen: 'done' as const, state, solution, step: solution.length },
      ];
      for (const [i, session] of sessions.entries()) {
        await openWith(page, session);
        await page.getByRole('heading', { level: 1 }).waitFor();
        await page.evaluate((text) => {
          const top = Math.round(innerHeight * 0.13);
          const caption = document.createElement('div');
          caption.textContent = text;
          caption.style.cssText = `position:fixed;inset:0 0 auto;height:${top}px;display:grid;place-items:center;text-align:center;padding:0 20px;background:#ffd21f;color:#1b1d3a;font-weight:800;font-size:${Math.round(innerWidth * 0.066)}px;line-height:1.15;z-index:9`;
          document.body.append(caption);
          const main = document.querySelector('main')!;
          main.style.height = `${innerHeight - top}px`;
          main.style.marginTop = `${top}px`;
        }, CAPTION[lang][i]);
        await page.waitForTimeout(1100);
        await page.screenshot({ path: `store/screenshots/${lang}/${device}-${i + 1}.png` });
      }
      await context.close();
    });
  }
}
