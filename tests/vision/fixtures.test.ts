import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { classify, type FaceSamples } from '../../src/vision/classify';

interface Fixture {
  device: string;
  light: string;
  samples: FaceSamples;
  truth: string;
}

const dir = join(import.meta.dirname, 'fixtures');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

test.skipIf(files.length === 0)('mẫu thật từ điện thoại: trung bình không quá 2 ô sai', () => {
  const wrong = files.map((file) => {
    const fx = JSON.parse(readFileSync(join(dir, file), 'utf8')) as Fixture;
    const { state } = classify(fx.samples);
    const n = [...state].filter((c, i) => c !== fx.truth[i]).length;
    console.log(`${file}: ${n} ô sai`);
    return n;
  });
  expect(wrong.reduce((a, b) => a + b, 0) / wrong.length).toBeLessThanOrEqual(2);
});
