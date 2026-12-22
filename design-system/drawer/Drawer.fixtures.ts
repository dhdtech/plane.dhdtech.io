/** Story data for Drawer, consumed by the generated stories. */
import { createElement as h, type ReactNode } from 'react';

/**
 * Render the body sentence for a Drawer state.
 *
 * @param text - Body sentence to render.
 * @returns Paragraph element for the drawer body.
 */
const body = (text: string): ReactNode => h('p', { key: text }, text);

/** No two frames render the same DOM (PF-3 L6), so every state names itself in the panel's title. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { open: true, placement: 'right', trigger: 'Open work item', 'aria-label': 'Work item', children: body('Fix login redirect') },
  'open': { open: true, placement: 'bottom', 'aria-label': 'Work item — sheet', children: body('Update the work item from the sheet') },
  'closed': { open: false, placement: 'left', 'aria-label': 'Work item — closed', children: body('Filter work items by assignee') },
  'expanded': { open: true, placement: 'right', variant: 'persistent', 'aria-label': 'Work item — expanded', children: body('Pinned beside the issue list') },
  'collapsed': { open: true, placement: 'right', variant: 'persistent', size: 'sm', 'aria-label': 'Work item — collapsed', children: body('Narrowed while the issue list is open') },
  // `permanent` is a region pinned beside the content, never a modal.
  'permanent': { open: true, placement: 'right', variant: 'permanent', 'aria-label': 'Work item — permanent', children: body('Pinned beside the content') },
  // `fullscreen` is the phone form; its play resizes to the viewport.
  'fullscreen': { open: true, placement: 'right', 'aria-label': 'Work item — fullscreen', children: body('Opens below the persistent header') },
};

/**
 * Render the external heading that names the panel through `aria-labelledby`.
 *
 * @returns Heading element naming the drawer.
 */
const namedBy = (): ReactNode =>
  h('h3', { id: 'drawer-external-title', key: 'named' }, 'Work item — named by the caller');
export const labelledbyArgs: Record<string, unknown> = {
  open: true,
  placement: 'right',
  'aria-labelledby': 'drawer-external-title',
  children: namedBy(),
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  'trigger': {
    with: { open: false, placement: 'right', trigger: 'Open work item', 'aria-label': 'Work item details', children: body('Fix login redirect') },
    without: { open: true, placement: 'right', trigger: null, 'aria-label': 'Work item details — no trigger', children: body('Fix login redirect') },
  },
};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
