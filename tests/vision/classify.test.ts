import { FACES, type Face } from '../../src/cube/types';
import { classify, type FaceSamples } from '../../src/vision/classify';
import type { Rgb } from '../../src/vision/color';
import { randomStates, rng } from '../helpers';

const PAINT: Record<Face, Rgb> = {
  U: [235, 235, 230],
  R: [190, 30, 40],
  F: [20, 150, 70],
  D: [235, 205, 40],
  L: [240, 105, 30],
  B: [25, 80, 180],
};

const toSamples = (colors: Rgb[]) =>
  Object.fromEntries(FACES.map((f, i) => [f, colors.slice(i * 9, i * 9 + 9)])) as unknown as FaceSamples;

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));

test.each([
  ['trung tính', [1, 1, 1]],
  ['ám vàng', [1, 0.88, 0.65]],
  ['thiếu sáng', [0.5, 0.47, 0.42]],
])('ánh sáng %s: đúng cả 54 ô ở 50 khối', (_, gain) => {
  const rand = rng(3);
  for (const truth of randomStates(50, 11)) {
    const samples = toSamples(
      [...truth].map((c) => {
        const p = PAINT[c as Face];
        return [0, 1, 2].map((k) => clamp(p[k] * gain[k] + (rand() * 12 - 6))) as unknown as Rgb;
      }),
    );
    expect(classify(samples).state).toBe(truth);
  }
});

test('luôn đủ 9 ô mỗi màu và giữ nguyên ô tâm', () => {
  const rand = rng(5);
  for (let n = 0; n < 20; n++) {
    const noise = Array.from({ length: 54 }, () => [0, 1, 2].map(() => clamp(rand() * 255)) as unknown as Rgb);
    const { state } = classify(toSamples(noise));
    for (const f of FACES) expect([...state].filter((c) => c === f)).toHaveLength(9);
    FACES.forEach((f, i) => expect(state[i * 9 + 4]).toBe(f));
  }
});

test('chỉ đánh dấu ô có màu nằm giữa đỏ và cam', () => {
  const [truth] = randomStates(1, 21);
  const colors = [...truth].map((c) => PAINT[c as Face]);
  const idx = [...truth].findIndex((c, i) => c === 'R' && i % 9 !== 4);
  colors[idx] = [215, 68, 35];
  expect(classify(toSamples(colors)).uncertain).toEqual([idx]);
});
