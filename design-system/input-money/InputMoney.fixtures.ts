/** Story data for InputMoney, consumed by the generated stories. */
/** What a play cannot read off the DOM: the values the control emitted, in order. */
export const log = { emitted: [] as (number | null)[] };
/**
 * Record an emitted value for story assertions.
 *
 * @param value - Emitted input value.
 */
const onChange = (value: number | null): void => {
  log.emitted.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Project budget',
    value: 2000,
    helper: 'Per workspace, before tax',
    onChange,
  },
  disabled: { disabled: true, success: 'Saved!' },
  // The invalid state is reached by typing, never by a prop; its play tells it.
  invalid: {},
  error: { error: 'Over the approved budget' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

// One valid formatted value per country: the same number, read through six locales.
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { country: 'BR', value: 1234.56, label: 'Orçamento', onChange },
  US: { country: 'US', value: 1234.56, label: 'Budget', onChange },
  CA: { country: 'CA', value: 1234.56, label: 'Budget', onChange },
  FR: { country: 'FR', value: 1234.56, label: 'Budget', onChange },
  ES: { country: 'ES', value: 1234.56, label: 'Presupuesto', onChange },
  AU: { country: 'AU', value: 1234.56, label: 'Budget', onChange },
};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'huge-number': { value: 9876543210.99, label: 'Total contract value in the local currency' },
};
