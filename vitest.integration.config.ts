import { defineConfig } from 'vitest/config';

// Needs the emulators: run it with `npm run test:integration`.
export default defineConfig({
  test: {
    include: ['test/integration/**/*.test.ts'],
    // The emulator starts processes for every function, so two files at once can use up the memory.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
  },
});
