import { defineConfig } from 'vitest/config';

// .mjs because the server package is CommonJS; the app code itself stays CommonJS.
export default defineConfig({
  test: {
    environment: 'node',
    // Separate child processes, no vm sandbox: Jest's vm-based sandbox broke the MongoDB
    // driver's connection handshake ("Missing required sub-document 'driver'").
    pool: 'forks',
    // The API tests share one database, so run test files one at a time.
    fileParallelism: false,
    include: ['tests/**/*.test.js'],
    testTimeout: 30000,
    hookTimeout: 120000, // the first run downloads a MongoDB binary
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/server.js'],
      reporter: ['text', 'html'],
    },
  },
});
