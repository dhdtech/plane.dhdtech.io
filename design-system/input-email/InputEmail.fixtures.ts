/** Story data for InputEmail; the generated stories read these exports only. */
/** What a play cannot read off the DOM: the values the control emitted, in order. */
export const log = { emitted: [] as string[] };
/**
 * Records an emitted value into the shared log.
 * @param value - Emitted field value.
 */
const onChange = (value: string): void => {
  log.emitted.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Work email',
    value: 'ada@plane.so',
    placeholder: 'you@plane.so',
    helper: 'We only use it to sign you in to your workspace',
    required: true,
    onChange,
  },
  disabled: { disabled: true, success: 'Saved!' },
  // The invalid state is typed, never a prop: the story's play drives it.
  invalid: {},
  error: { error: 'That address is already registered' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    value: 'ada.lovelace.countess.of.lovelace.and.first.programmer@analytical-engine-society.example.org',
    label: 'The address where the invoice for this workspace should be delivered',
    helper: 'A copy goes to the workspace owners as well, at the end of every billing period',
  },
  diacritics: { value: 'joão.gonçalves@ação.example.com', label: 'E-mail — cobrança' },
};
