/** Story data for InputNumber read by the generated stories. */
/** Every number the component emitted, in order: plays read the payload type, not the frame. */
export const emitted: Array<number | null> = [];
/** Record one emitted number value.
 *
 * @param value - Emitted number or null.
 * @returns Nothing.
 */
const record = (value: number | null) => { emitted.push(value); };

export const stateArgs: Record<string, Record<string, unknown>> = {
  // precision 2 uses inputmode decimal; the bounds give the field a declared range.
  default: { label: 'Story points', value: 1234.5, precision: 2, min: 0, max: 10000, helper: 'Points estimated for this work item.', onChange: record },
  disabled: { label: 'Story points', value: 1234.5, precision: 2, disabled: true, onChange: record },
  // Out-of-range value is invalid on the frame before any gesture.
  invalid: { label: 'Story points', value: 25000, precision: 2, min: 0, max: 10000, onChange: record },
  error: { label: 'Story points', value: 1234.5, precision: 2, max: 10000, error: 'This estimate is not available', onChange: record },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

/** One row per country: the same magnitude renders in each locale's own separators. */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { value: 1234.56, precision: 2, country: 'BR', onChange: record },
  US: { value: 1234.56, precision: 2, country: 'US', onChange: record },
  CA: { value: 1234.56, precision: 2, country: 'CA', onChange: record },
  FR: { value: 1234.56, precision: 2, country: 'FR', onChange: record },
  ES: { value: 1234.56, precision: 2, country: 'ES', onChange: record },
  AU: { value: 1234.56, precision: 2, country: 'AU', onChange: record },
};

// `value` is a number, not a string prop: its one declared kind is carried here.
export const stressArgs: Record<string, Record<string, unknown>> = {
  value: { 'huge-number': 9007199254740991 },
};
