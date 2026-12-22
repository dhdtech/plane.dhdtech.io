/** Story data for Footer consumed by the generated stories. */
// Story data for Footer -- the model fills it; generated stories read these exports.

/** The operator's name, the component's only input: the frame uses the scaffold's own default title. */
export const SITE_NAME = 'Plane HQ';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { siteName: SITE_NAME },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
/** `siteName` is the whole surface, so the stress set is the one prop stressed. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { siteName: 'A rather long operator name that will not fit on one 40px row at 320' },
  emoji: { siteName: 'App ✅' },
  diacritics: { siteName: 'Aplicação Ação' },
  rtl: { siteName: 'تطبيق' },
};
