/** Story data for EditorShell. */
const SAMPLE = [
  '# Release notes',
  '',
  'A **rich** editor with *safe* markdown paste, `inline code`, lists and tasks:',
  '',
  '- First bullet',
  '- [x] Completed task',
  '',
  '> A short quote',
].join('\n');

const base = {
  defaultValue: SAMPLE,
  placeholder: 'Write something…',
  ariaLabel: 'Document body',
  fontSize: 'base' as const,
  fontFamily: 'sans' as const,
  wide: false,
  borderOnFocus: true,
  characterCount: true,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { ...base, readOnly: true },
  loading: { ...base, loading: true },
  ready: { ...base, ready: true },
  disabled: { ...base, disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, defaultValue: `${SAMPLE}\n\n${'Um texto longo com acentuação e detalhes. '.repeat(20)}` },
  emoji: { ...base, defaultValue: '\u{1F680} Ship it :rocket:' },
  diacritics: { ...base, defaultValue: 'Ação, coração, configuração' },
};
