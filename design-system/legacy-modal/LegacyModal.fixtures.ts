/** Story data for LegacyModal; generated stories read only these exports. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    open: true,
    variant: 'modal',
    position: 'center',
    width: 'md',
    title: 'Rename workspace',
    content: 'Enter the new name for this workspace.',
    primaryButtonText: 'Save',
  },
  open: {
    open: true,
    variant: 'alert',
    position: 'top',
    width: 'lg',
    title: 'Discard changes?',
    content: 'Your unsaved edits will be lost.',
    primaryButtonText: 'Discard',
  },
  closed: {
    open: false,
    variant: 'modal',
    title: 'Rename workspace',
    content: 'Closed frames render no panel.',
  },
  submitting: {
    open: true,
    variant: 'danger',
    title: 'Delete workspace?',
    content: 'Every project and member in this workspace is removed.',
    primaryButtonText: 'Delete',
    submitting: true,
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  icon: {
    with: { open: true, variant: 'danger', title: 'Delete workspace?', content: 'Every project is removed.', primaryButtonText: 'Delete' },
    without: { open: true, variant: 'modal', position: 'top', title: 'Add a comment', content: 'Write your comment in the box.', primaryButtonText: 'Post' },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
