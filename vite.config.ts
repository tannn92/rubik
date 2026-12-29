import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/rubik/',
  test: { globals: true, include: ['tests/**/*.test.ts'] },
});
