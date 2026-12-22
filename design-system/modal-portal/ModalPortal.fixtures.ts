/** Story data for ModalPortal; generated stories read only these exports. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    open: true,
    portalId: 'modal-portal',
    position: 'center',
    width: 'md',
    layer: 'dialog',
    title: 'Edit workspace',
    content: 'Change the workspace name and its default project visibility.',
  },
  open: {
    open: true,
    portalId: 'modal-portal-open',
    position: 'center',
    width: 'lg',
    title: 'Move to another project',
    content: 'Choose the destination project for the selected work items.',
  },
  closed: {
    open: false,
    portalId: 'modal-portal-closed',
    title: 'Edit workspace',
    content: 'Closed frames render no panel.',
  },
  fullscreen: {
    open: true,
    portalId: 'modal-portal-fullscreen',
    fullscreen: true,
    title: 'Full screen editor',
    content: 'The panel fills the viewport edge to edge.',
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
