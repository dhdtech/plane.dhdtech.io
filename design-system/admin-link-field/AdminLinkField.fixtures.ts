/** Story data for AdminLinkField -- consumed by the generated stories. */
export const copies: string[] = [];

const base = {
  label: 'Service address',
  value: 'https://status.example.com/admin',
  linkLabel: 'Open status page',
  description: 'Copy this address into your monitoring client.',
  onCopy: (value: string) => {
    copies.push(value);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  error: {
    ...base,
    value: 'javascript:alert(1)',
    error: 'Only http, https and mailto links are allowed',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  link: {
    with: { value: 'https://status.example.com/admin', linkLabel: 'Open status page' },
    without: { value: 'javascript:alert(1)', linkLabel: 'Rejected link' },
  },
  value: {
    with: { value: 'javascript:alert(1)', linkLabel: 'Rejected link' },
    without: { value: 'https://status.example.com/admin', linkLabel: 'Open status page' },
  },
};
