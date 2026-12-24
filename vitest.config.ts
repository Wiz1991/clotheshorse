import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    setupFiles: ['tests/unit/setup.ts'],
    testTimeout: 120000,
    hookTimeout: 60000,
  },
});
