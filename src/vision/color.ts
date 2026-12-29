export type Rgb = readonly [number, number, number];
export type Lab = readonly [number, number, number];

const linear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (t * 24389) / 27 / 116 + 16 / 116);

/** sRGB sang CIELAB, điểm trắng D65. */
export function rgbToLab([r8, g8, b8]: Rgb): Lab {
  const [r, g, b] = [linear(r8), linear(g8), linear(b8)];
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const LIGHTNESS_WEIGHT = 0.5;

export function labDistance(a: Lab, b: Lab): number {
  return Math.hypot((a[0] - b[0]) * LIGHTNESS_WEIGHT, a[1] - b[1], a[2] - b[2]);
}

export function median(values: number[]): number {
  const s = values.sort((a, b) => a - b);
  return s[s.length >> 1];
}
