/** Story data for IntakePreview. */
export const ITEM = {
  id: 'i1', title: 'Billing export fails on large invoices', status: 'pending',
  description: 'Exporting more than 1000 invoices times out.', priority: 'high', createdAt: '2026-03-01T10:00:00.000Z',
};
export const ITEMS = [
  ITEM,
  { id: 'i2', title: 'Refund request for order 42', status: 'accepted', description: 'Customer request', priority: 'medium' },
  { id: 'i3', title: 'Duplicate invoice 99', status: 'declined', description: 'Duplicate filed', priority: 'low' },
  { id: 'i4', title: 'Follow up next week', status: 'snoozed', description: 'Waiting on billing', priority: 'low' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { item: ITEM, items: ITEMS, role: 'owner', variant: 'full', editable: true },
  pending: { item: { ...ITEM, title: 'Pending intake item' } },
  accepted: { item: { ...ITEM, status: 'accepted' } },
  declined: { item: { ...ITEM, status: 'declined' } },
  snoozed: { item: { ...ITEM, status: 'snoozed' } },
  loading: { loading: true },
  error: { error: 'Could not load intake items.' },
  embed: { variant: 'embed' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
export const variantFrames: Array<Record<string, unknown>> = [{ role: 'admin' }, { role: 'guest' }];
