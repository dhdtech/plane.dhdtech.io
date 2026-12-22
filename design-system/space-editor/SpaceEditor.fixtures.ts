/** Story data for SpaceEditor; the generated stories read these exports only. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    variant: 'rich',
    content: 'Update the onboarding checklist and share it with the team.',
    placeholder: 'Write a description…',
    activeFormats: ['bold'],
    mentions: [
      { id: 'm1', name: 'Ada Lovelace', avatar: null },
      { id: 'm2', name: 'Grace Hopper', avatar: null },
    ],
    mentionStatus: 'results',
    mentionOpen: true,
    uploads: [
      { id: 'up1', name: 'mockup.png', status: 'success', progress: 100, message: null },
      { id: 'up2', name: 'spec.pdf', status: 'uploading', progress: 40, message: null },
    ],
    uploadAccept: ['image/png', 'application/pdf'],
    uploadMaxBytes: 1048576,
    uploadSlot: 'Drop files here',
    connection: 'online',
    label: 'Description',
  },
  loading: { loading: true },
  error: { error: 'Could not save the description.' },
  empty: { empty: true, content: '' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
