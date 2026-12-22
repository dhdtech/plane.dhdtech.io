/** Story data for Card. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { shadow: true, direction: 'column', spacing: 'small', children: 'Card content' },
  flat: { shadow: false, direction: 'row', spacing: 'large', children: 'Card content' },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
