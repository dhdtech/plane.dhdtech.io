// The library's own browser tests, run against a running Storybook:
//   npx playwright test --config tests/playwright.config.ts
// SB_URL defaults to the dev server `npm run storybook`... which is 6006; the harness's own instance is on
// 6007, so a run against a plain `storybook dev` needs `SB_URL=http://127.0.0.1:6006` set.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'kanban-board.spec.ts',
  reporter: [['line']],
  use: { browserName: 'chromium' },
});
