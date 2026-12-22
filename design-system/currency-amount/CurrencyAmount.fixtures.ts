/**
 * Story data for CurrencyAmount; the generated stories read these exports and nothing else.
 */

/** Every value the control emitted, and every rate the field emitted: the plays read these back. */
export const values: Array<number | null> = [];
export const rates: Array<number> = [];
/**
 * Clear the recorded values and rates.
 *
 * @returns Nothing.
 */
export const reset = () => {
  values.length = 0;
  rates.length = 0;
};

const base = {
  value: 2000,
  currency: 'BRL',
  baseCurrency: 'USD',
  rate: 5.4321,
  precision: 2,
  country: 'US',
  force_locale: 'en-US',
  serverBase: 372.4,
  // A posted record: the rate is locked, which draws the lock part.
  rateLocked: true,
  rateRefused: false,
  label: 'Project budget',
  helper: 'Entered in the project currency; the ledger is kept in USD.',
  onChange: (value: number | null) => {
    values.push(value);
  },
  onRateChange: (rate: number) => {
    rates.push(rate);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // A posted record is read-only and its derived amount is frozen with the rate.
  'read-only': base,
  disabled: { ...base, disabled: true },
  // No prop driver: the play types extra decimals into an unlocked record.
  invalid: { ...base, rateLocked: false, serverBase: null },
  // Server-refused rate is the error message; a separate error would announce it twice.
  error: { ...base, rateRefused: true },
  // The field cluster's required row: the label is marked and the control states it.
  required: { ...base, required: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

/** One entry per country the library supports: the same numbers, read in that country's own format. */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', currency: 'BRL', baseCurrency: 'USD' },
  US: { country: 'US', currency: 'USD', baseCurrency: 'BRL' },
  CA: { country: 'CA', currency: 'CAD', baseCurrency: 'USD' },
  FR: { country: 'FR', currency: 'EUR', baseCurrency: 'USD' },
  ES: { country: 'ES', currency: 'EUR', baseCurrency: 'USD' },
  AU: { country: 'AU', currency: 'AUD', baseCurrency: 'USD' },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  value: { ...base, value: 999999999.99 },
  rate: { ...base, rate: 12345.6789 },
  label: { ...base, label: 'Transaction amount — the figure as it appears on the settlement advice' },
  helper: { ...base, helper: 'Entered in the transaction currency; the ledger is kept in USD and the rate is the one on file.' },
  error: { ...base, error: 'The rate could not be applied; the amount on the settlement advice has not changed.' },
  success: { ...base, success: 'The amount matches the settlement advice.' },
};
