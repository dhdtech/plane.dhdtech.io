/** Story data for PagesShell. */
const noop = () => undefined;

const base = {
  view: 'list',
  pages: [
    { id: 'p1', title: 'Release notes', updatedAt: '2026-03-02T10:00:00Z', favorite: true },
    { id: 'p2', title: 'Architecture decisions', updatedAt: '2026-03-01T09:00:00Z', locked: true },
  ],
  search: '',
  filterTab: 'all',
  order: 'updated',
  activePage: {
    id: 'p1',
    title: 'Release notes',
    logo: null,
    access: 'workspace',
    locked: false,
    favorite: true,
  },
  toolbar: 'Bold · Italic · Link',
  toolbarSticky: false,
  fullWidth: false,
  outline: [{ id: 'o1', label: 'Summary', level: 1 }, { id: 'o2', label: 'Changes', level: 2 }],
  info: 'Last edited 2 hours ago',
  assets: [{ id: 'as1', name: 'Diagram.png', url: 'https://example.com/diagram.png' }],
  versions: [
    { id: 'v1', label: 'Earlier draft', createdAt: '2026-02-28T10:00:00Z', current: false },
    { id: 'v2', label: 'Current version', createdAt: '2026-03-02T10:00:00Z', current: true },
  ],
  selectedVersionId: 'v1',
  contentLimit: 1000,
  contentLength: 240,
  aiMenu: 'Ask AI',
  exportStatus: 'idle',
  offline: false,
  syncing: false,
  saveError: false,
  loading: false,
  error: false,
  disabled: false,
  onSearchChange: noop,
  onFilterTabChange: noop,
  onOrderChange: noop,
  onSelectPage: noop,
  onCreatePage: noop,
  onTitleChange: noop,
  onToggleFavorite: noop,
  onCopyLink: noop,
  onVersionSelect: noop,
  onRestoreVersion: noop,
  onExport: noop,
  onRetryExport: noop,
  onRetrySave: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
  offline: { offline: true },
  syncing: { syncing: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
