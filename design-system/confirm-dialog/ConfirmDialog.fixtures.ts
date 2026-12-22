/** Story data for ConfirmDialog; generated stories read only these exports. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    open: true,
    variant: 'archive',
    title: 'Archive this workspace?',
    description: 'Archived workspaces are removed from active views until restored.',
  },
  open: {
    open: true,
    variant: 'restore',
    title: 'Restore this workspace?',
    description: 'Restored workspaces return to active views for every member.',
  },
  closed: {
    open: false,
    variant: 'archive',
    title: 'Archive this workspace?',
  },
  loading: {
    open: true,
    variant: 'delete',
    itemName: 'Website Redesign',
    loading: true,
  },
  disabled: {
    open: true,
    variant: 'leave',
    title: 'Leave this workspace?',
    disabled: true,
    permissionMessage: 'You need the workspace admin role to leave this workspace.',
  },
  error: {
    open: true,
    variant: 'publish',
    title: 'Publish this project?',
    error: 'Could not publish the project. Check your connection and try again.',
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  field: {
    with: { variant: 'delete', itemName: 'Website Redesign', title: 'Delete work item?' },
    without: { variant: 'delete', title: 'Delete work item?' },
  },
  error: {
    with: { variant: 'publish', title: 'Publish this project?', error: 'Could not publish. Try again.' },
    without: { variant: 'publish', title: 'Publish this project?', error: null },
  },
  banner: {
    with: { variant: 'restore', title: 'Restore this workspace?', upgrade: true, upgradeLabel: 'Upgrade to Pro' },
    without: { variant: 'restore', title: 'Restore this workspace?', upgrade: false },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
