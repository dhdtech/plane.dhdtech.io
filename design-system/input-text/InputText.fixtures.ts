/** Story data for InputText -- the model fills it; the generated stories read these exports. */
/** What a play cannot read off the DOM: the values the control emitted, in order. */
export const log = { emitted: [] as string[] };
/**
 * Records an emitted value into the play log.
 *
 * @param value - The value emitted by the control.
 */
const onChange = (value: string): void => {
  log.emitted.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Work item title',
    value: 'Fix login redirect',
    placeholder: 'Add dark mode toggle',
    helper: 'Shown on the work item and in search results',
    required: true,
    autoComplete: 'off',
    enterKeyHint: 'next',
    onChange,
  },
  // Disabled carries the success state too: a disabled field has no open question left.
  disabled: { disabled: true, success: 'Saved!' },
  // A pristine field never nags, so the play clears the required value instead.
  invalid: {},
  error: { error: 'A work item with this title already exists' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    value: 'Ada Lovelace, Countess of Lovelace and the first programmer of the analytical engine',
    label: 'Full legal name as it appears on the identity document you presented',
    helper: 'Exactly as it is printed, including every middle name and any accent',
  },
  emoji: { value: '✅ Ada Lovelace', label: '✅ Name', helper: '✅ Saved' },
  diacritics: { value: 'João Gonçalves Ação', label: 'Nome completo — ação', helper: 'Conforme o documento' },
  rtl: { value: 'محمد بن موسى', label: 'الاسم الكامل', helper: 'كما يظهر في الهوية' },
};
