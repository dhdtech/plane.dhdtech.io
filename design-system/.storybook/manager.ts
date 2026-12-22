// Storybook UI (the MANAGER -- sidebar, toolbar, panels) themed like the library. The third painted surface (SKILL.md 5.1b).
// It follows the same source as the preview: `ui:theme:mode` on load, then every change of the `theme` global.
import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';
import brand from './brand.json';

type Theme = 'light' | 'dark';
const asTheme = (v: unknown): Theme | null => (v === 'light' || v === 'dark' ? v : null);
const themed = brand.darkMode !== 'no';
const stored = (): Theme | null => {
  try { return asTheme(localStorage.getItem('ui:theme:mode')); } catch { return null; }
};
const inferred: Theme = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const themeFor = (t: Theme) => {
  const c = brand[t];
  return create({
    base: t,
    brandTitle: brand.title,
    ...(brand.logo ? { brandImage: brand.logo } : {}),
    colorPrimary: c.brand, colorSecondary: c.brand,
    appBg: c.surface, appContentBg: c.surface, appBorderColor: c.border,
    textColor: c.text, textMutedColor: c.textMuted, barBg: c.surfaceRaised, barTextColor: c.text,
    fontBase: brand.fontSans,
  });
};

addons.setConfig({
  theme: themeFor(themed ? stored() ?? inferred : 'light'),
  initialActive: 'canvas',
  panelPosition: 'bottom',
  enableShortcuts: true,
  sidebar: { showRoots: false },
});

if (themed) {
  addons.register('library-theme', (api) => {
    const follow = ({ globals }: { globals?: Record<string, unknown> }) => {
      const t = asTheme(globals?.theme);
      if (t) api.setOptions({ theme: themeFor(t) });
    };
    api.on('setGlobals', follow);
    api.on('globalsUpdated', follow);
  });
}
