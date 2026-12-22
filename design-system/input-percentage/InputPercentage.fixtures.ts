/** Story data for InputPercentage consumed by the generated stories. */
// Story data for InputPercentage; generated stories read these exports only.
/** What a play cannot read off the DOM: the values the control emitted, in order. */
export const log = { emitted: [] as (number | null)[] };
/**
 * Record a value emitted by the percentage control.
 * @param value - Emitted numeric value or null.
 */
const onChange = (value: number | null): void => {
  log.emitted.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Cycle progress',
    value: 35.55,
    force_locale: 'en-US',
    helper: 'Share of work items completed in this cycle',
    onChange,
  },
  disabled: { disabled: true, success: 'Saved!' },
  // The range is the page's: an out-of-range value is invalid the moment it renders.
  invalid: { value: 150 },
  error: { error: 'Outside the cycle window' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'huge-number': { value: 9876543210.99, label: 'Share of the total contract value' },
};
