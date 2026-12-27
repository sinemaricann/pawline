import { defineConfig } from 'vitest/config';

// Shelters work in Turkish time. Pinning it keeps date tests identical on every machine.
process.env.TZ = 'Europe/Istanbul';

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
  },
});
