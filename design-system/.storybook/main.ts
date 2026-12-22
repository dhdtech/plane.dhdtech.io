// Picked when Q5 = React + TypeScript + Vite. Copied to .storybook/main.ts; the run changes nothing but the stories extension.
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';

// Every runtime dependency is pre-optimised in one place, so no run meets a mid-run
// `504 Outdated Optimize Dep`, and Tailwind v4 compiles the token theme (5b).
const viteFinal = async (config: Record<string, unknown>) => {
  const { mergeConfig } = await import('vite');
  return mergeConfig(config, {
    plugins: [
      tailwindcss(),
      {
        // A STATIC build must SHIP MapLibre's worker. The bundle builds the worker's URL at RUNTIME, by
        // replacing its own chunk's filename with `maplibre-gl-worker.mjs`, so Vite never sees a static
        // reference to emit -- and the dep is excluded from optimization besides. Without this the built
        // Storybook boots no worker: the map errors on load and never draws a marker. Measured: the served
        // build carried no `maplibre*` file at all, and 17 sweep cases were gated behind that absence.
        name: 'copy-maplibre-worker',
        apply: 'build',
        closeBundle() {
          const out = resolve(
            String((config as { build?: { outDir?: string } }).build?.outDir ?? 'storybook-static'),
            'assets',
          );
          // Storybook never creates `assets/` for a fresh `-o` target, and `copyFileSync` makes no parent.
          mkdirSync(out, { recursive: true });
          for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) {
            copyFileSync(resolve('node_modules/maplibre-gl/dist', f), resolve(out, f));
          }
        },
      },
    ],
    // Every provider mark ships as a FILE: a small SVG below Vite's inline threshold resolves to a data
    // URL with no file path, and the contract requires the component to import the local asset.
    build: { assetsInlineLimit: 0 },
    optimizeDeps: {
      include: [
        'react', 'react-dom', 'react/jsx-runtime', 'react-dom/client',
        'react-aria-components', 'downshift', '@radix-ui/react-slider', 'lucide-react',
        '@visx/shape', '@visx/scale', '@tanstack/react-table', '@tanstack/react-virtual',
        '@ark-ui/react', '@radix-ui/react-dialog', '@radix-ui/react-tooltip',
        '@radix-ui/react-popover', '@floating-ui/react', 'vaul', 'motion',
        'libphonenumber-js', 'msw-storybook-addon',
      ],
      // §61's basemap boots MapLibre's web worker from its own bundle. The dep optimizer rewrites that
      // worker URL, so the worker never loads (`Error: Worker failed to load`, and the map renders
      // nothing): maplibre-gl is left out of optimization. react-map-gl's `/maplibre` entry also pulls
      // `@vis.gl/react-maplibre`, which imports maplibre-gl, so both are excluded together.
      exclude: ['maplibre-gl', '@vis.gl/react-maplibre'],
    },
  });
};

// The manager is a separate bundle: the preview's stylesheets never reach it, so its bars kept Chrome's
// default. `managerHead` is the supported way in -- the same file the preview would have used, inlined.
const managerHead = (head = ''): string =>
  `${head}<style>${readFileSync(new URL('./manager.css', import.meta.url), 'utf8')}</style>`;

const config: StorybookConfig = {
  managerHead,
  viteFinal,
  framework: { name: '@storybook/react-vite', options: {} },
  stories: ['./overview.mdx', '../**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-docs', '@storybook/addon-themes', '@storybook/addon-a11y', '@storybook/addon-vitest', 'msw-storybook-addon'],
  staticDirs: ['../assets'],
  core: { disableTelemetry: true },
  features: {
    sidebarOnboardingChecklist: false, menuOnboardingChecklist: false,
    highlight: false, measure: false, outline: false, actions: false,
    experimentalDocgenServer: true,
  },
};
export default config;
