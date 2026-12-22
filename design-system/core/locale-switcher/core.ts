/**
 * locale-switcher: every option renders its locale tag beside the flag, and the accessible name is the
 * richer Intl.DisplayNames one (the locale's name in its own language). A choice writes ui:locale,
 * which MessagesProvider and input-phone read.
 */
import { CONTRACT_VERSION, step, storageKey, type Attrs, type Core, type Env, type Host, type PartAttrs } from '../_kit/core';
import { FALLBACK_LOCALE, LOCALES, LOCALE_KEY, countryOfLocale, resolveLocale } from '../_shared/locale/core';

const MESSAGES = { none: 'No language', group: 'Language' } as const;

export type LSVariant = 'header' | 'footer' | 'profile';
export interface LSProps extends Host {
  value?: string | null; locales?: readonly string[] | null; variant?: LSVariant | null;
  /** The stored ui:locale and navigator.language, read by the binding. */
  stored?: string | null; browser?: string | null;
}
export interface LSState { open: boolean; active: number; value: string }
export type LSAction = { type: 'open' } | { type: 'close' } | { type: 'move'; by: 1 | -1 } | { type: 'choose'; index?: number };

/**
 * The built-in list of supported locale codes.
 *
 * @returns The default locale list.
 */
export const defaultLocales = (): readonly string[] => LOCALES;
/**
 * Resolve the locale list for the props, falling back to the defaults.
 *
 * @param p - Locale switcher props.
 * @returns The allowed locale list.
 */
export const localesOf = (p: LSProps): readonly string[] => (p.locales ?? defaultLocales());
/**
 * Resolve the component variant for the props, defaulting to header.
 *
 * @param p - Locale switcher props.
 * @returns The resolved variant.
 */
const variantOf = (p: LSProps): LSVariant => p.variant ?? 'header';
/**
 * Whether the props select the inline profile variant.
 *
 * @param p - Locale switcher props.
 * @returns True for the profile variant.
 */
const inline = (p: LSProps) => variantOf(p) === 'profile';

/**
 * Return the locale's name in its own language (or in displayLocale).
 *
 * @param locale - Locale code to name.
 * @param displayLocale - Locale used to render the name.
 * @returns The locale name, or the input locale when unavailable.
 */
export function localeName(locale: string, displayLocale: string = locale): string {
  try { return new Intl.DisplayNames([displayLocale], { type: 'language' }).of(locale) ?? locale; } catch { return locale; }
}
/**
 * Pick the active locale: prop, stored value, browser, fallback, then first.
 *
 * @param p - Locale switcher props.
 * @param l - Allowed locale list.
 * @returns The selected locale code.
 */
function pick(p: LSProps, l: readonly string[]): string {
  const found = [p.value, p.stored, p.browser].filter((x): x is string => Boolean(x)).map((x) => resolveLocale({ prop: x })).find((x) => l.includes(x));
  return found ?? (l.includes(FALLBACK_LOCALE) ? FALLBACK_LOCALE : l[0] ?? FALLBACK_LOCALE);
}
/**
 * Return the accessible name for a locale value.
 *
 * @param value - Locale code.
 * @param env - Core environment helpers.
 * @returns The locale name or the "none" message.
 */
const nameOf = (value: string, env: Env) => (countryOfLocale(value) ? localeName(value) : env.t('none'));

export const core: Core<LSProps, LSState, LSAction> = {
  id: 'locale-switcher', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => { const l = localesOf(p); const value = pick(p, l); return { open: false, active: Math.max(0, l.indexOf(value)), value }; },
  reduce(s, a, p) {
    const l = localesOf(p);
    switch (a.type) {
      case 'open': return inline(p) || s.open ? step(s) : step({ ...s, open: true, active: Math.max(0, l.indexOf(s.value)) }, { name: '$focus', payload: 'item' });
      case 'close': return s.open ? step({ ...s, open: false }, { name: '$focus', payload: 'trigger' }) : step(s);
      case 'move': {
        // no item to move onto: the modulo would be NaN
        if (!l.length) return step(s);
        const active = (s.active + a.by + l.length) % l.length;
        // a radio group selects as it moves (APG); a listbox only moves
        return inline(p) ? core.reduce({ ...s, active }, { type: 'choose', index: active }, p) : step({ ...s, active });
      }
      case 'choose': {
        const value = l[a.index ?? s.active];
        if (value === undefined) return step(s);
        const next = { ...s, value, active: l.indexOf(value), open: false };
        const back = inline(p) ? [] : [{ name: '$focus', payload: 'trigger' }];
        return value === s.value ? step(next, ...back)
          : step(next, { name: 'onChange', payload: value }, { name: '$persist', payload: { [LOCALE_KEY]: value } }, ...back);
      }
    }
  },
  states: (s, p) => [s.open && !inline(p) ? 'open' : 'closed', 'selected'],
  keyboard: {
    Enter: (s, p) => (s.open || inline(p) ? { type: 'choose' } : { type: 'open' }),
    Space: (s, p) => (s.open || inline(p) ? { type: 'choose' } : { type: 'open' }),
    ArrowDown: (s, p) => (s.open || inline(p) ? { type: 'move', by: 1 } : { type: 'open' }),
    ArrowUp: (s, p) => (s.open || inline(p) ? { type: 'move', by: -1 } : null),
    ArrowLeft: (s, p) => (s.open || inline(p) ? { type: 'move', by: -1 } : null),
    ArrowRight: (s, p) => (s.open || inline(p) ? { type: 'move', by: 1 } : null),
    Escape: (s) => (s.open ? { type: 'close' } : null),
  },
  attrs(s, p, env): PartAttrs {
    // The profile root is a radiogroup, which must be named with a catalogue message.
    if (inline(p)) return { root: { 'data-variant': 'profile', role: 'radiogroup', 'aria-label': env.t('group') } };
    return {
      root: { 'data-variant': variantOf(p) },
      trigger: {
        id: `${env.baseId}-trigger`, 'aria-label': nameOf(s.value, env), 'aria-haspopup': 'listbox', 'aria-expanded': String(s.open),
        'aria-controls': `${env.baseId}-panel`, 'data-country': countryOfLocale(s.value) ?? undefined,
      },
      panel: { id: `${env.baseId}-panel`, role: 'listbox', hidden: s.open ? undefined : true },
      image: { 'data-country': countryOfLocale(s.value) ?? undefined, 'aria-hidden': 'true' },
    };
  },
  persistKeys: () => [storageKey(LOCALE_KEY, null)],
  persist: {
    save: (s) => ({ [LOCALE_KEY]: s.value }),
    restore: (s, p, stored) => {
      const v = stored[LOCALE_KEY];
      const l = localesOf(p);
      return typeof v === 'string' && l.includes(v) ? { ...s, value: v, active: l.indexOf(v) } : s;
    },
  },
};

/**
 * The item (option in the panel, radio in profile) and its flag image for localesOf(p)[index].
 *
 * @param s - Current locale switcher state.
 * @param p - Locale switcher props.
 * @param env - Core environment helpers.
 * @param index - Item index in the locale list.
 * @returns Item and image attribute maps.
 */
export function localeItemAttrs(s: LSState, p: LSProps, env: Env, index: number): { item: Attrs; image: Attrs } {
  const l = localesOf(p)[index];
  if (l === undefined) return { item: {}, image: {} };
  const on = l === s.value;
  const image = { 'data-country': countryOfLocale(l) ?? undefined, 'aria-hidden': 'true' };
  if (inline(p)) {
    return { item: { id: `${env.baseId}-opt-${index}`, type: 'radio', name: `${env.baseId}-locale`, value: l, checked: on ? true : undefined,
      'aria-checked': String(on), 'aria-label': nameOf(l, env), tabindex: index === s.active ? '0' : '-1' }, image };
  }
  return { item: { id: `${env.baseId}-opt-${index}`, role: 'option', 'aria-selected': String(on), 'aria-label': nameOf(l, env),
    'data-active': index === s.active ? 'true' : undefined }, image };
}
