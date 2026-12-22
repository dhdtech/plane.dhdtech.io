/** Story data for InputUrl; generated stories read these exports only. */
/** What a play cannot read off the DOM: the values the control emitted, in order. */
export const log = { emitted: [] as string[] };

/** Pushes each emitted URL into the shared log.
 *  @param value - value emitted by the control.
 */
const onChange = (value: string): void => {
  log.emitted.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Workspace URL',
    value: 'https://plane.so',
    placeholder: 'https://plane.so',
    helper: 'The public page for this workspace',
    onChange,
  },
  disabled: { disabled: true, success: 'Saved!' },
  // Invalid is reached by typing, never by a prop: the story's play proves it.
  invalid: {},
  error: { error: 'That domain could not be reached' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    value: 'https://example.com/a/considerably/longer/path/that/pushes/the/value/past/the/field/width?and=a+query',
    label: 'The canonical public address of the workspace',
  },
};
