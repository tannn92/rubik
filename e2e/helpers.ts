import type { Locator, Page } from '@playwright/test';
import { FACES, type Face } from '../src/cube/types';
import type { Session } from '../src/session';
import { CAPTURE_ORDER } from '../src/screens/order';

export const PAINT: Record<Face, string> = {
  U: 'rgb(235,235,230)',
  R: 'rgb(190,30,40)',
  F: 'rgb(20,150,70)',
  D: 'rgb(235,205,40)',
  L: 'rgb(240,105,30)',
  B: 'rgb(25,80,180)',
};

export type Shape = 'square' | 'landscape' | 'exif6';

/** Vẽ ảnh JPEG của một mặt. `exif6` lưu điểm ảnh nằm ngang kèm cờ "xoay 90 độ khi hiển thị". */
export async function faceImage(page: Page, colors: string, shape: Shape = 'square') {
  const base64 = await page.evaluate(
    ({ paints, shape }) => {
      const face = document.createElement('canvas');
      face.width = face.height = 600;
      const g = face.getContext('2d')!;
      g.fillStyle = '#111';
      g.fillRect(0, 0, 600, 600);
      paints.forEach((p, i) => {
        g.fillStyle = p;
        g.fillRect((i % 3) * 200 + 16, Math.floor(i / 3) * 200 + 16, 168, 168);
      });
      const out = document.createElement('canvas');
      out.width = shape === 'square' ? 600 : 900;
      out.height = 600;
      const o = out.getContext('2d')!;
      o.fillStyle = '#765';
      o.fillRect(0, 0, out.width, out.height);
      o.translate(out.width / 2, out.height / 2);
      if (shape === 'exif6') o.rotate(-Math.PI / 2);
      o.drawImage(face, -300, -300);
      return out.toDataURL('image/jpeg', 0.95).split(',')[1];
    },
    { paints: [...colors].map((c) => PAINT[c as Face]), shape },
  );
  let buffer = Buffer.from(base64, 'base64');
  if (shape === 'exif6') {
    const tiff = Buffer.from('4d4d002a00000008000101120003000000010006000000000000', 'hex');
    const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
    const head = Buffer.from([0xff, 0xe1, 0, body.length + 2]);
    buffer = Buffer.concat([buffer.subarray(0, 2), head, body, buffer.subarray(2)]);
  }
  return { name: 'mat.jpg', mimeType: 'image/jpeg', buffer };
}

/** Bấm như người thật: cách lần bấm trước hơn 300 ms. */
export async function tap(target: Locator) {
  await target.page().waitForTimeout(330);
  await target.click();
}

export async function addFace(page: Page, colors: string, shape?: Shape) {
  await page.locator('input[type=file]').setInputFiles(await faceImage(page, colors, shape));
  await tap(page.getByRole('button', { name: 'Dùng ảnh này' }));
}

export const faceOf = (state: string, f: Face) => state.slice(FACES.indexOf(f) * 9, FACES.indexOf(f) * 9 + 9);

export async function addAllFaces(page: Page, state: string, shape?: Shape) {
  for (const { face } of CAPTURE_ORDER) await addFace(page, faceOf(state, face), shape);
}

/** Đọc 54 màu đang hiện trên màn hình kiểm tra. */
export async function readState(page: Page) {
  await page.locator('[data-sticker]').first().waitFor();
  return page.locator('[data-sticker]').evaluateAll((els) =>
    (els as HTMLElement[])
      .sort((a, b) => Number(a.dataset.sticker) - Number(b.dataset.sticker))
      .map((e) => e.dataset.color)
      .join(''),
  );
}

/** Mở app với một phiên có sẵn. `photographed` là màu thật lúc chụp, nếu khác `state`. */
export async function openWith(
  page: Page,
  session: Partial<Session> & { state: string },
  photographed = session.state,
) {
  const colors = [...photographed].map((c) => PAINT[c as Face].match(/\d+/g)!.map(Number));
  const samples = Object.fromEntries(FACES.map((f, i) => [f, colors.slice(i * 9, i * 9 + 9)]));
  const full = { v: 1, screen: 'review', samples, uncertain: [], solution: [], step: 0, ...session };
  await page.goto('./');
  // App tự lưu phiên khi mở; phải chờ xong mới ghi đè.
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.evaluate((s) => localStorage.setItem('rubik.session', s), JSON.stringify(full));
  await page.reload();
}
