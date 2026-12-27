import { defineConfig } from 'vitest/config';

// Deliberately not the shelter's timezone: a rule that reads the machine's clock settings
// instead of the shelter's will fail here, as it would on a server.
process.env.TZ = 'America/Los_Angeles';

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
  },
});
