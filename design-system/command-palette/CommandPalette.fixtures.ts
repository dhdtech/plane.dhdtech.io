/** Story data for CommandPalette; generated stories read only these exports. */
const COMMANDS = [
  {
    id: 'goto-inbox',
    label: 'Go to inbox',
    group: 'Navigation',
    icon: 'inbox',
    shortcut: 'G I',
    keywords: ['notifications'],
    workspace: true,
  },
  {
    id: 'goto-projects',
    label: 'Go to projects',
    group: 'Navigation',
    icon: 'folder',
    shortcutSequence: ['G', 'P'],
    workspace: false,
  },
  {
    id: 'create-item',
    label: 'Create work item',
    group: 'Actions',
    icon: 'plus',
    shortcut: 'C',
    workspace: true,
  },
  {
    id: 'move-project',
    label: 'Move to project',
    group: 'Actions',
    icon: 'arrow-right',
    children: [
      { id: 'move-website', label: 'Website Redesign', group: 'Projects', workspace: true },
      { id: 'move-mobile', label: 'Mobile App', group: 'Projects', workspace: true },
    ],
  },
  {
    id: 'archive-workspace',
    label: 'Archive workspace',
    group: 'Danger',
    icon: 'archive',
    disabled: true,
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    open: true,
    label: 'Command palette',
    context: 'Website Redesign',
    commands: COMMANDS,
  },
  open: {
    open: true,
    label: 'Command palette',
    context: 'Mobile App',
    commands: COMMANDS,
  },
  closed: {
    open: false,
    label: 'Command palette',
    context: 'Website Redesign',
    commands: COMMANDS,
  },
  loading: {
    open: true,
    label: 'Command palette',
    context: 'Website Redesign',
    loading: true,
    commands: COMMANDS,
  },
  empty: {
    open: true,
    label: 'Command palette',
    context: 'Website Redesign',
    empty: true,
    commands: [],
  },
  error: {
    open: true,
    label: 'Command palette',
    context: 'Website Redesign',
    error: 'Could not load commands. Check your connection and try again.',
    onRetry: () => undefined,
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  empty: {
    with: { open: true, label: 'Command palette', context: 'Empty frame', empty: true, commands: [] },
    without: { open: true, label: 'Command palette', context: 'Without empty frame', commands: COMMANDS },
  },
  error: {
    with: { open: true, label: 'Command palette', context: 'Error frame', error: 'Search failed.' },
    without: { open: true, label: 'Command palette', context: 'Error frame without error', commands: COMMANDS },
  },
  retry: {
    with: { open: true, label: 'Command palette', context: 'Retry frame', error: 'Search failed.', onRetry: () => undefined },
    without: { open: true, label: 'Command palette', context: 'Retry frame without retry', error: 'Search failed.' },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
