/** Story data for Toast -- the model fills it; generated stories read only these exports. */

/** A message the body wraps rather than cuts, and one long enough to force the wrap at a phone width. */
export const MESSAGE = 'Work item updated.';
export const ERROR_MESSAGE = 'The import failed and no work items were created. Check the file and try again.';

/** Every `onClose` a play causes lands here, so the declared event is observed rather than assumed. */
export const closes: string[] = [];

/** Every `onAction` a play causes lands here, so the caller's own effect is observed rather than assumed. */
export const actions: string[] = [];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // autoDismiss false keeps the action toast open; no timer runs while shown.
  default: { variant: 'success', position: 'bottom-right', autoDismiss: false, children: MESSAGE, onAction: () => actions.push('action') },
  // Open at the opposite corner and tone: the corner and error glyph are read here.
  open: { variant: 'error', position: 'top-left', children: ERROR_MESSAGE },
  // `closed` has no prop driver: its play puts it there and its args carry nothing.
  closed: { onClose: () => closes.push('close') },
  // OVR-04: loading tone -- busy indicator, aria-busy, auto-dismiss suspended until updated.
  loading: { variant: 'info', position: 'bottom-right', loading: true, loadingLabel: 'Uploading work items…', autoDismiss: false },
};

/** `trigger` is the one part an argument turns on: an action toast offers it, an auto-dismissing one does not. */
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  trigger: {
    with: { autoDismiss: false, children: MESSAGE, onAction: () => actions.push('action') },
    without: { autoDismiss: true, children: MESSAGE },
  },
};

/** OVR-04 multi-action frames: both actions render and are keyboard reachable. */
export const actionsArgs: Record<string, Record<string, unknown>> = {
  multiple: {
    variant: 'info',
    position: 'bottom-right',
    autoDismiss: false,
    children: 'Work items were archived.',
    actions: [
      { key: 'undo', label: 'Undo', onAction: () => actions.push('undo') },
      { key: 'view', label: 'View archive', onAction: () => actions.push('view') },
    ],
  },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
