/**
 * Messages provider core: locale resolution and catalog merging for the translation layer.
 */
import { CONTRACT_VERSION, step, type Core, type Translate } from '../_kit/core';
import { resolveLocale } from '../_shared/locale/core';

export type Catalog = Readonly<Record<string, Readonly<Record<string, string>>>>;
export type Overrides = Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;
export interface MPProps { defaults: Catalog; locale?: string | null; messages?: Overrides; stored?: string | null; browser?: string | null }
export interface MPState { locale: string; catalog: Catalog }

/**
 * Interpolate `{name}` placeholders in a template from the given vars.
 *
 * @param template - Message template.
 * @param vars - Values keyed by placeholder name.
 * @returns The interpolated string.
 */
export function interpolate(template: string, vars?: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (m, name: string) => (vars && Object.hasOwn(vars, name) ? String(vars[name]) : m));
}
/**
 * Build the merged catalog for a locale from defaults and message overrides.
 *
 * @param defaults - Default messages catalog.
 * @param messages - Optional per-locale override layers.
 * @param locale - Resolved locale tag.
 * @returns Merged catalog keyed by component id.
 */
export function buildCatalog(defaults: Catalog, messages: Overrides | undefined, locale: string): Catalog {
  const lang = locale.split('-')[0] ?? locale;
  const layers = [messages?.[lang], messages?.[locale]]; // exact locale wins
  const out: Record<string, Record<string, string>> = {};
  for (const [id, keys] of Object.entries(defaults)) {
    const entry: Record<string, string> = { ...keys };
    out[id] = entry;
    for (const layer of layers) {
      const o = layer?.[id];
      if (!o) continue;
      for (const k of Object.keys(keys)) {
        const v = Object.hasOwn(o, k) ? o[k] : undefined;
        if (typeof v === 'string') entry[k] = v;
      }
    }
  }
  return out;
}
/**
 * Create a translator function bound to one component id and catalog.
 *
 * @param catalog - Merged messages catalog.
 * @param componentId - Component key inside the catalog.
 * @returns A translator resolving keys and variables.
 */
export const translator = (catalog: Catalog, componentId: string): Translate =>
  (key, vars) => interpolate(catalog[componentId]?.[key] ?? key, vars);

/**
 * Resolve the locale and build the initial provider state.
 *
 * @param p - Messages provider props.
 * @returns Initial provider state.
 */
const init = (p: MPProps): MPState => {
  const locale = resolveLocale({ prop: p.locale, stored: p.stored, browser: p.browser });
  return { locale, catalog: buildCatalog(p.defaults, p.messages, locale) };
};
export const core: Core<MPProps, MPState, { type: 'props' }> = {
  id: 'messages-provider', contractVersion: CONTRACT_VERSION, messages: {},
  init,
  reduce: (_s, _a, p) => step(init(p)),          // a prop change rebuilds the catalogue
  states: () => [], keyboard: {}, attrs: () => ({ root: {} }), persistKeys: () => [],
};
