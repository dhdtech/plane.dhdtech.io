/** Story data for Tooltip; generated stories read only these exports. */

/**
 * `content` is the tip and `children` is the caller's control, which the `trigger` wraps without changing it
 * (M11). One distinct string per state, so no two states render the same frame (PF-3 L6). `open` is the open
 * state's driver on the page: `closed` is the resting frame, so it is not emitted as a story of its own.
 */
const TIP = 'Copies the work item link to the clipboard';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { content: TIP, children: 'Copy link' },
  'open': { content: TIP, children: 'Copy link', open: true },
  'closed': { content: TIP, children: 'Copy link' },
  'disabled': { content: 'Copy the work item link — unavailable while the work item is locked', children: 'Copy link', disabled: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // One distinct tip per prop frame, so no two frames render the same string (PF-3 L6).
  placement: {
    with: { placement: 'start', content: 'Opens beside the control, on the writing-direction start edge' },
    without: { content: 'Opens above the control by default' },
  },
  openDelay: {
    with: { openDelay: 300, content: 'Opens only after the pointer rests for 300ms' },
    without: { openDelay: 0, content: 'Opens as soon as the pointer arrives' },
  },
  trigger: {
    with: { trigger: 'focus-visible', content: 'Opens on keyboard focus alone, never on pointer hover' },
    without: { trigger: 'hover', content: 'Opens on pointer hover alone, never on focus' },
  },
  // OVR-03 rich layout: heading and secondary content render as their own parts when supplied.
  title: {
    with: { open: true, content: 'Copy link', heading: 'Copy link', children: 'Copy link' },
    without: { open: true, content: 'Opens without a heading', children: 'Copy link' },
  },
  description: {
    with: { open: true, content: 'Copies the link', secondary: 'Press to copy it to the clipboard', children: 'Copy link' },
    without: { open: true, content: 'Opens without secondary content', children: 'Copy link' },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {
};
export const stressArgs: Record<string, Record<string, unknown>> = {};
