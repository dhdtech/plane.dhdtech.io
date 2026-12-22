// Docs page + ArgTypes table themed from the `theme` global, in both themes. Docs always render in React, whatever the framework.
// Also owns the theme storage the preview uses: `ui:theme:mode` is the library's only theme source, applied as `data-theme` on <html>.
import React, { useEffect, useState } from 'react';
import { DocsContainer as Base, type DocsContainerProps } from '@storybook/addon-docs/blocks';
import { themes } from 'storybook/theming';
import { dsOptions } from './ds-options';

export type Theme = 'light' | 'dark';
export const THEME_KEY = 'ui:theme:mode';
export const asTheme = (v: unknown): Theme | null => (v === 'light' || v === 'dark' ? v : v === 'Light' ? 'light' : v === 'Dark' ? 'dark' : null);

export const storedTheme = (): Theme | null => {
  try { return asTheme(localStorage.getItem(THEME_KEY)); } catch { return null; }
};

/** Apply a theme the way the library does: `data-theme` on <html>, and the same value written to `ui:theme:mode`. */
export function applyTheme(theme: Theme, persist = true) {
  document.documentElement.setAttribute('data-theme', theme);
  if (!persist) return;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage blocked: the attribute still applies */ }
}

const readTheme = (context: DocsContainerProps['context']): Theme => {
  if (dsOptions.darkMode === 'no') return 'light';
  const globals = (context as unknown as { store: { userGlobals: { get(): Record<string, unknown> } } }).store.userGlobals.get();
  return asTheme(globals.theme) ?? storedTheme() ?? 'light';
};

export const DocsContainer = (props: React.PropsWithChildren<DocsContainerProps>) => {
  const [theme, setTheme] = useState(() => readTheme(props.context));
  useEffect(() => {
    const onGlobals = () => setTheme(readTheme(props.context));
    props.context.channel.on('globalsUpdated', onGlobals);
    return () => props.context.channel.off('globalsUpdated', onGlobals);
  }, [props.context]);
  // The docs chrome has TWO theme sources: Storybook's own (`themes.dark`/`themes.light`, which paints
  // the block backgrounds) and ours (`data-theme`, which paints the tokens docs-theme.css maps onto the
  // ArgTypes table). The toolbar moves both because it goes through the `theme` global. The library's own
  // `ThemeSwitcher` moves only `data-theme`, so the table's TEXT followed it while the block behind it
  // stayed on Storybook's dark -- dark text on a dark cell. Observing the attribute keeps the two in step
  // for any writer, the switcher included.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      const fromAttr = asTheme(root.getAttribute('data-theme'));
      if (fromAttr) setTheme((current) => (current === fromAttr ? current : fromAttr));
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    sync();
    return () => observer.disconnect();
  }, []);
  useEffect(() => applyTheme(theme, dsOptions.darkMode !== 'no'), [theme]);
  return <Base {...props} theme={theme === 'dark' ? themes.dark : themes.light} />;
};
