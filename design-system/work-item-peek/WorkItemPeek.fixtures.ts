/** Story data for WorkItemPeek. */
const PROPERTIES = [
  { kind: 'state', label: 'State', value: 'In progress' },
  { kind: 'priority', label: 'Priority', value: 'High' },
  { kind: 'date', label: 'Due', value: '2026-03-20', overdue: true },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    mode: 'side', identifier: 'PROJECT-123', title: 'Work-item peek overview', link: 'https://example.com/issues/PROJECT-123',
    properties: PROPERTIES, subscribed: false, outsideClickExclusions: ['[data-part="property"]'],
  },
  open: { open: true, mode: 'modal' },
  loading: { loading: true },
  error: { error: 'Could not load the work item.' },
  'read-only': { readOnly: true },
  archived: { archived: true },
  active: { subscribed: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
export const variantFrames: Array<Record<string, unknown>> = [{ mode: 'modal' }, { mode: 'fullscreen' }, { mode: 'embed' }];
