/** Story data for StickiesBoard. */
const noop = () => undefined;

const base = {
  layout: 'masonry',
  stickies: [
    { id: 's1', content: 'Ship the design-system gap closure', color: 'yellow', updatedAt: '2026-03-01T10:00:00Z' },
    { id: 's2', content: 'Review PLANE-5 coverage evidence', color: 'blue', updatedAt: '2026-03-02T10:00:00Z' },
  ],
  readOnly: false,
  maxItems: 6,
  hasMore: false,
  saveDelayMs: 600,
  loading: false,
  error: false,
  disabled: false,
  onSave: noop,
  onColorChange: noop,
  onReorder: noop,
  onMove: noop,
  onCreate: noop,
  onRequestDelete: noop,
  onDelete: noop,
  onOpenAll: noop,
  onLoadMore: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { readOnly: true },
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
