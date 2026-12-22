/** Story data for CommandPaletteScreen. */
const noop = () => undefined;

const base = {
  context: 'Northwind App',
  query: '',
  commands: [
    { id: 'new-issue', label: 'New issue', group: 'Create', shortcut: 'C', keywords: ['task'], enabled: true, visible: true, page: null, description: 'Create a new issue' },
    { id: 'new-page', label: 'New page', group: 'Create', shortcut: 'P', enabled: true, visible: true, page: null },
    { id: 'go-settings', label: 'Open project settings', group: 'Navigate', shortcut: 'G then S', enabled: true, visible: true, page: 'settings' },
    { id: 'hidden-command', label: 'Hidden command', group: 'Navigate', enabled: true, visible: false },
  ],
  pages: [
    {
      id: 'settings',
      title: 'Project settings',
      commands: [
        { id: 'settings-general', label: 'General', group: 'Settings', enabled: true, visible: true, page: null },
        { id: 'settings-members', label: 'Members', group: 'Settings', enabled: true, visible: true, page: null },
      ],
    },
  ],
  scope: 'workspace',
  results: [
    { id: 'r1', title: 'Issue NWA-104: Fix login redirect', subtitle: 'Northwind App' },
    { id: 'r2', title: 'Page: Release notes', subtitle: 'Northwind App' },
  ],
  sequences: [{ id: 'goto-inbox', keys: ['g', 'i'], label: 'Go to inbox' }],
  loading: false,
  error: false,
  disabled: false,
  onOpenChange: noop,
  onQueryChange: noop,
  onScopeChange: noop,
  onSelectResult: noop,
  onSelectCommand: noop,
  onBack: noop,
  onClose: noop,
  onSequence: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { open: true },
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
