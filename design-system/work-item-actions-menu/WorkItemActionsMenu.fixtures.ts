/** Story data for WorkItemActionsMenu. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    variant: 'all-issues', placement: 'ellipsis', stateGroup: 'started', canEdit: true, canArchive: true,
    canDelete: true, quickCreate: true,
  },
  open: { open: true, placement: 'context' },
  disabled: { disabled: true },
  draft: { draft: true },
  archived: { archived: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
export const variantFrames: Array<Record<string, unknown>> = [
  { variant: 'project' }, { variant: 'cycle' }, { variant: 'module' }, { variant: 'archived' },
  { variant: 'detail' }, { variant: 'copy' }, { placement: 'context' },
];
