/** Story data for InputTextarea -- the model fills it; generated stories read only these exports. */
/** Every text the component emitted, in order: a play asserts the payload, not just the frame. */
export const emitted: string[] = [];
/**
 * Record one emitted textarea value for play assertions.
 *
 * @param value - textarea value emitted by the component.
 * @returns Nothing.
 */
const record = (value: string) => { emitted.push(value); };

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Limit 20, value length 16: typing reaches the cap that shows the badge warning.
  default: { label: 'Notes', value: 'Kickoff at 09:00.', maxLength: 20, rows: 4, helper: 'Visible to the whole team.', onChange: record },
  disabled: { label: 'Notes', value: 'Locked for this quarter.', rows: 3, disabled: true, onChange: record },
  // `required` and empty: invalid on blur, never on a pristine frame.
  invalid: { label: 'Notes', value: '', rows: 3, required: true, helper: 'A note is needed.', onChange: record },
  error: { label: 'Notes', value: 'Kickoff at 09:00.', rows: 3, error: 'This note is too long for the record', onChange: record },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

// A textarea has no per-kind payload: string prop kinds come from the table.
export const stressArgs: Record<string, Record<string, unknown>> = {};
