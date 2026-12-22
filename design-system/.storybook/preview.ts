// Storybook preview -- identical for every framework. The run never rewrites it; a defect here is fixed in the skill.
// The theme lives on <html>, so every portal (dialog, popover, toast) inherits the tokens: the portal container is inside the theme wrapper by construction.
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { dsOptions } from './ds-options';
import { DocsContainer, applyTheme, asTheme, storedTheme } from './docs-container';
import { restoreMotion } from '../core/_kit/visual';
import '../tailwind.css';
import './canvas.css';
import './docs-theme.css';

const themed = dsOptions.darkMode !== 'no';
// Theme source = storage. First load with `ui:theme:mode` unset: infer prefers-color-scheme and write it; from then on the key decides.
const inferred = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
const defaultTheme = themed ? storedTheme() ?? inferred : 'light';
const defaultThemeKey = defaultTheme === 'dark' ? 'Dark' : 'Light';
applyTheme(defaultTheme, themed);

/** The toolbar (and `globals=theme:<t>`) sets the `theme` global; this writes it to `ui:theme:mode` and `data-theme`, as the library's switcher does. */
const withStoredTheme = (story: () => unknown, context: { globals: Record<string, unknown> }) => {
  applyTheme(themed ? asTheme(context.globals.theme) ?? defaultTheme : 'light', themed);
  return story();
};
const withDirection = (story: () => unknown, context: { globals: Record<string, unknown> }) => {
  document.documentElement.dir = String(context.globals.direction ?? 'ltr');
  return story();
};

// The a11y pass (addon-a11y's preview `afterEach`) runs axe over `document.body`. Under the test runner the
// renderer parks every animation at its end keyframe before it (`pauseAnimations` in Storybook's runtime), so an
// ambient `ds-*` animation is sampled frozen mid-cycle: `ds-pct-breathe` parks at opacity .4, and axe reads the
// composited colour (#bcb7ca) instead of the token the element is authored with (#675f80) — a contrast the
// resting frame never has. Disarm motion for the a11y pass alone, on the elements that are actually animating
// (a blanket `* { animation: none }` stylesheet forces a full-document style recalc and pushed the suite into
// 12 s timeouts — measured 78 s against 18 s for the same chunk). The play has already run, so a play that
// asserts a RUNNING animation still holds. Live Storybook is untouched — the hook is inert outside the runner.
const inBrowserTestRun = () => Boolean((globalThis as { __vitest_browser__?: boolean }).__vitest_browser__);
// A pointer left hovering by the PREVIOUS file keeps `:hover` applied to whatever the next story mounts
// under it: badge measures 47.52 for its 44 (`hover:scale-[1.08]`), typography's metrics row 1204 for 1200
// (`group-hover:translate-x-1`), the social mark 26.377 for 24 (`hover:rotate-[-6deg]`). Each passes alone
// and fails in the full run, so the pointer is parked after every test. The import is LAZY and guarded -- a
// module-scope reach for the browser context makes Storybook refuse the whole story, which is the defect
// `plays-gate.mjs`'s rule 6 exists for.
const resetPointer = async () => {
  if (!inBrowserTestRun()) return;
  try {
    const mod = (await import('vitest/browser')) as unknown as {
      page: { elementLocator(node: Element): unknown };
      userEvent: {
        hover(target: unknown, options?: { force?: boolean; position?: { x: number; y: number } }): Promise<void>;
      };
    };
    // The pointer is parked by hovering `body` -- a box that always intersects the viewport, where a marker
    // element at the origin does not: the runner renders the preview in a SCALED tester iframe, so iframe
    // coordinates do not map to the page's and Playwright refuses it with "Element is outside of the
    // viewport", even under `force`. The point is chosen, not assumed: a full-bleed story (typography) puts
    // its own rows under the origin, and a hovered row paints its `group-hover` -- measured, the deepest
    // hovered element was `data-part="item"`, 4px of `translate-x-1`. So each candidate is checked and the
    // first that leaves no `data-part` under the pointer wins.
    const target = mod.page.elementLocator(document.body);
    const { clientWidth: w, clientHeight: h } = document.body;
    for (const position of [{ x: w - 1, y: h - 1 }, { x: 1, y: h - 1 }, { x: w - 1, y: 1 }, { x: 1, y: 1 }]) {
      await mod.userEvent.hover(target, { position, force: true });
      const over = [...document.querySelectorAll(':hover')].some((el) => el.closest('[data-part]'));
      if (!over) return;
    }
  } catch {
    // A teardown in flight is not this hook's to report.
  }
};

const disarmMotion = () => {
  if (!inBrowserTestRun()) return;
  for (const animation of document.getAnimations()) {
    const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
    if (target instanceof HTMLElement) {
      target.style.setProperty('animation', 'none', 'important');
      target.style.setProperty('transition', 'none', 'important');
    }
  }
};

const px = (w: number, h: number) => ({ width: `${w}px`, height: `${h}px` });
const viewports = {
  responsive: { name: 'Responsive', styles: { width: '100%', height: '100%' }, type: 'desktop' },
  phone320: { name: 'Phone 320', styles: px(320, 568), type: 'mobile' },
  phone375: { name: 'Phone 375', styles: px(375, 568), type: 'mobile' },
  phone390: { name: 'Phone 390', styles: px(390, 568), type: 'mobile' },
  tablet768: { name: 'Tablet 768', styles: px(768, 900), type: 'tablet' },
  desktop1440: { name: 'Desktop 1440', styles: px(1440, 900), type: 'desktop' },
};

const preview = {
  // MSW: the loader starts the worker (public file from `npx msw init assets --save`) and applies each story's `parameters.msw.handlers`.
  loaders: [mswLoader()],
  afterEach: async () => { restoreMotion(); disarmMotion(); await resetPointer(); },
  decorators: [
    ...(themed ? [withThemeByDataAttribute({ themes: { Light: 'light', Dark: 'dark' }, defaultTheme: defaultThemeKey, attributeName: 'data-theme', parentSelector: 'html' })] : []),
    withStoredTheme,
    withDirection,
  ],
  globalTypes: {
    locale: { description: 'Locale', toolbar: { icon: 'globe', items: ['pt-BR', 'en-US', 'en-CA', 'fr-FR', 'es-ES', 'en-AU'], dynamicTitle: true } },
    direction: { description: 'Direction', toolbar: { icon: 'transfer', items: ['ltr', 'rtl'], dynamicTitle: true } },
  },
  // No viewport is pinned: a fixed canvas (1440) made the preview wrapper scroll horizontally on every
  // story whenever the window was narrower than the canvas, which reads as a component overflow and is not one.
  initialGlobals: { ...(themed ? { theme: defaultThemeKey } : {}), locale: 'en-US', direction: 'ltr', viewport: { value: 'responsive', isRotated: false } },
  parameters: {
    viewport: { options: viewports },
    a11y: { options: { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }, test: 'error' },
    docs: { container: DocsContainer },
    // Storybook reads storySort statically from this file: a literal, never an import. Same list as story-groups.json `order`.
    options: { storySort: { order: ['Foundations', 'Buttons & Actions', 'Inputs', 'Pickers', 'Selection', 'Data Display', 'Charts', 'Navigation', 'Overlays', 'Feedback & States', 'Records & Process', 'Data Grids', 'Documents', 'Planning', 'Collaboration', 'Console', 'Surfaces', ['AnimatedBackgrounds', '*']] } },
    controls: { expanded: true },
  },
  tags: ['autodocs'],
};

export default preview;
