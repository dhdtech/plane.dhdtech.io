/** Vitest configuration for the design-system test suite. */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The contract suite is generated into .contract/; its setup runs only when present.
const contractSetup = fileURLToPath(new URL('./.contract/setup.ts', import.meta.url));

// Component and contract suites; plays use vitest.storybook.config.ts.
export default defineConfig({
  plugins: [react()],
  // Every provider mark ships as a file; small inline SVGs would resolve to data URLs.
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', '.sweep/**', 'storybook-static/**'],
    setupFiles: existsSync(contractSetup) ? ['.contract/setup.ts'] : [],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'lcov'],
      include: ['**/*.{ts,tsx}'],
      exclude: [
        '**/node_modules/**',
        '.sweep/**',
        '.contract/**',
        'storybook-static/**',
        'tests/**',
        '.storybook/**',
        '**/*.test.*',
        '**/*.stories.*',
        '**/*.fixtures.*',
        '**/*.plays.*',
        '**/*.more.stories.*',
        '**/*.preview.*',
        'assets/brand/Frame.tsx',
        '**/*.d.ts',
        '**/*.config.{ts,tsx}',
      ],
      thresholds: { lines: 100, statements: 100, functions: 100, branches: 100 },
    },
  },
});
