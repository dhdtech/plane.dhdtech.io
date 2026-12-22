/**
 * Storybook test wiring on Vite frameworks: every story's play in a real browser.
 * Preview annotations are applied by the plugin itself — no setup file.
 * Scoped to one component:
 * npx vitest run --config vitest.storybook.config.ts --project=storybook <id>/
 */
import { defineConfig } from 'vitest/config';
import { configDefaults } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';

export default defineConfig({
  test: {
    projects: [{
      extends: true,
      plugins: [storybookTest({ configDir: fileURLToPath(new URL('./.storybook', import.meta.url)) })],
      test: {
        name: 'storybook',
        // Skip node_modules; exclude `_probe` plays that throw on purpose.
        exclude: [...configDefaults.exclude, '**/node_modules/**', '**/_probe/**'],
        browser: {
          enabled: true,
          headless: true,
          // CHROME_PATH lets a local Chrome run the plays without a download.
          provider: playwright(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}),
          instances: [{ browser: 'chromium' }],
        },
      },
    }],
  },
});
