import { defineConfig } from 'vitest/config';

// Needs the emulators: run it with `npm run test:integration`.
export default defineConfig({
  test: {
    include: ['test/integration/**/*.test.ts'],
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
