/**
 * Story data for Popover; the generated stories read these exports and nothing else.
 */
import { createElement, type ReactNode } from 'react';
import { Button } from '../button/Button';
import { Label } from '../label/Label';

/**
 * §35: `trigger` is `whole` and `panel` and `body` carry no text of their own -- so the component's only node
 * channel is `children`, read positionally: the first node is the trigger's label, every node after it is the
 * panel's body. The trigger's label is also the panel's `aria-label`, so the visible label and the accessible
 * name agree (PF-3 L1).
 */
/**
 * The library's Label, never a raw label element; bare because this row is its own layout.
 *
 * @param key - React key for the child element.
 * @param text - Label text describing the control.
 * @param control - Control rendered beside the label.
 * @returns The Label element wrapping the control.
 */
const field = (key: string, text: string, control: ReactNode): ReactNode =>
  createElement(Label, { key, bare: true, className: 'flex flex-col gap-1' }, text, control);

/** M9/contract focus.entry: the first focusable control in the panel gains focus. */
/** §12's Button, never a raw button element: no default border or system font. */
/**
 * Builds the panel's primary action button.
 *
 * @param key - React key for the button element.
 * @param text - Visible button label.
 * @returns The primary Button element.
 */
const apply = (key: string, text: string): ReactNode =>
  createElement(Button, { key, variant: 'primary' }, text);

/** One distinct label per state, so no two states render the same frame (PF-3 L6). */
export const stateArgs: Record<string, Record<string, unknown>> = {
  // Resting frame is open; geometry reads body here and the trigger reopens it.
  default: {
    children: ['Priority: High', field('priority', 'Filter work items', apply('apply', 'Apply'))],
    open: true,
    'aria-label': 'Priority: High',
  },
  open: {
    children: ['Priority: High', field('priority', 'Filter work items', apply('apply', 'Apply'))],
    open: true,
    placement: 'bottom',
    'aria-label': 'Priority: High',
  },
  // `closed` differs only by `open: false`; the label tells its frame apart.
  closed: {
    children: ['State: Triage', field('state', 'Choose the state', apply('apply-state', 'Apply'))],
    open: false,
    'aria-label': 'State: Triage',
  },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
