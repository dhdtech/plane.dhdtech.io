/** Story data for Collapsible. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Details', children: 'Collapsible content' },
  open: { label: 'Details', children: 'Collapsible content', isOpen: true },
  closed: { label: 'Details', children: 'Collapsible content', isOpen: false },
  disabled: { label: 'Details', children: 'Collapsible content', disabled: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
