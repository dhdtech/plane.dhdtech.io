// Story data for Logo -- the model fills it. The generated stories read these exports and nothing else.

/** The app's name: the root's accessible name in every frame, and the title the full form draws beside the mark. */
export const ALT = 'Plane';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { alt: ALT },
};
/**
 * `title` renders only in the full form and the fallback state, and the run's own asset registry supplies
 * the mark in every frame that has one -- so the pair of optional frames IS the two drawn forms: `with` the
 * title is the full logo, `without` it is the mark alone. A `wordmark` frame the run supplied no asset for
 * reads the full lockup; the fallback frame, with no registry at all, is the title alone.
 */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  'title': { with: { variant: 'full' }, without: { variant: 'mark' } },
};
/** One frame per tone (survey 7b's labels): `auto` follows the active theme, `light`/`dark` pin that cut
 *  whatever the theme is. Read by the gallery's `Tones` story, whose play sweeps the theme axis. */
export const toneArgs: Record<string, Record<string, unknown>> = {
  auto: { tone: 'auto' },
  light: { tone: 'light' },
  dark: { tone: 'dark' },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { alt: 'A rather long application name that will not fit on one line at 320' },
  diacritics: { alt: 'Aplicação Ação' },
  rtl: { alt: 'تطبيق' },
};
