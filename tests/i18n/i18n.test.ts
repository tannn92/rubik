import { chooseLanguage, MESSAGES } from '../../src/i18n';
import { moveText } from '../../src/guide/text';
import { ALL_MOVES } from '../../src/cube/types';

test('bản web luôn là tiếng Việt, trừ khi địa chỉ yêu cầu khác', () => {
  expect(chooseLanguage({ native: false, device: ['en-US'], query: '' })).toBe('vi');
  expect(chooseLanguage({ native: false, device: ['vi-VN'], query: '?lang=en' })).toBe('en');
});

test('bản store theo ngôn ngữ đầu tiên của máy, mặc định tiếng Anh', () => {
  const pick = (...device: string[]) => chooseLanguage({ native: true, device, query: '' });
  expect(pick('vi-VN', 'en-US')).toBe('vi');
  expect(pick('vi')).toBe('vi');
  expect(pick('en-US', 'vi-VN')).toBe('en');
  expect(pick('de-DE', 'vi-VN')).toBe('en');
  expect(pick()).toBe('en');
});

test('tiếng Anh không còn sót chữ tiếng Việt', () => {
  const texts: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') texts.push(v);
    else if (typeof v === 'function') walk((v as (...a: unknown[]) => unknown)('1', '2', '3'));
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(MESSAGES.en);
  expect(texts.length).toBeGreaterThan(40);
  for (const s of texts) expect(s).toMatch(/^[\x20-\x7e…’↻]+$/);
});

test.each([
  ['U', 'Turn the top to the left'],
  ["U'", 'Turn the top to the right'],
  ['R', 'Turn the right side up'],
  ["L'", 'Turn the left side up'],
  ['F', 'Turn the front clockwise'],
  ['D', 'Turn the bottom to the right'],
  ["B'", 'Turn the back, its top edge moves right'],
  ['F2', 'Turn the front halfway'],
] as const)('%s: %s', (move, title) => {
  expect(moveText(move, MESSAGES.en).title).toBe(title);
});

test('18 bước có 18 câu tiếng Anh khác nhau', () => {
  expect(new Set(ALL_MOVES.map((m) => moveText(m, MESSAGES.en).title)).size).toBe(18);
});
