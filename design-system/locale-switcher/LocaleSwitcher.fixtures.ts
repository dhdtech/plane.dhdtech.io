/**
 * Story data for LocaleSwitcher -- the model fills it; generated stories read only these exports.
 * Every state story carries its own fixtures so no two render the same frame: `closed` shows a
 * locale other than the browser's, `selected` shows the profile form with a chosen flag, and
 * each optional pair uses a different locale so with/without differ by more than the part under test.
 */

/** The six locales the library defines, in `core/_shared/locale/core.ts`'s order. */
const ALL_LOCALES: readonly string[] = ['pt-BR', 'en-US', 'en-CA', 'fr-FR', 'es-ES', 'en-AU'];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {},
  'open': {},
  'closed': { value: 'fr-FR' },
  'selected': { variant: 'profile', value: 'pt-BR' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // `trigger` renders only when the variant supplies it: `profile` has none.
  'trigger': { with: { value: 'en-CA' }, without: { variant: 'profile' } },
  'panel': { with: { value: 'en-AU' }, without: { variant: 'profile', value: 'es-ES' } },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `locales` declares stress ["empty","one","many"]: the empty list renders no item (§83 behaviour 3). */
export const stressArgs: Record<string, Record<string, unknown>> = {
  'empty': { locales: [] },
  'one': { locales: ['fr-FR'] },
  'many': { locales: [...ALL_LOCALES, 'en-GB', 'de-DE', 'it-IT', 'nl-NL'] },
};

export { ALL_LOCALES };
