/** Core state, actions and attributes for the dialog component. */
import { CONTRACT_VERSION, step, type Attrs, type Core } from '../_kit/core';
import type { LayerEntry, StackAction } from '../_shared/overlay-stack/core';
import { isPhone } from '../_shared/phone-sheet/core';

const MESSAGES = {"close": "Close", "confirm": "Confirm", "cancel": "Cancel", "loading": "Loading…"} as const;

export interface DialogProps {
  /** Layer id in the app-wide overlay stack. */
  id: string;
  /** Controlled: see DialogState. */
  open: boolean;
  title?: string | null;
  size?: 'sm' | 'md' | 'lg' | null;
  variant?: 'default' | 'confirm' | null;
  tone?: 'default' | 'danger' | null;
  loading?: boolean | null;
  /** The binding passes true only when a trigger was supplied; otherwise no trigger part is rendered. */
  hasTrigger?: boolean;
  viewportWidth: number;
  /** breakpoint.sm in px. */
  breakpointPx: number;
}
/** Mirrors the controlled `open` prop: the binding dispatches `open` / `close` whenever the prop changes, mount included. */
export interface DialogState { open: boolean }
export type DialogAction =
  | { type: 'open'; trigger?: LayerEntry['trigger'] } | { type: 'close' } | { type: 'confirm' } | { type: 'cancel' };

/**
 * Build a layer stack action.
 *
 * @param payload - Overlay stack action payload.
 * @returns An emit payload for the layer stack.
 */
const layer = (payload: StackAction) => ({ name: '$layer', payload });
/**
 * Tell whether the dialog renders as a confirm dialog.
 *
 * @param p - Dialog props.
 * @returns True for the confirm variant.
 */
const confirmVariant = (p: DialogProps) => p.variant === 'confirm';

/**
 * The panel width token for a size step (contract component.dialog.width.*).
 *
 * @param size - Requested dialog size or null.
 * @returns The contract token for the panel width.
 */
export const sizeToken = (size: DialogProps['size']) => `component.dialog.width.${size ?? 'md'}`;
/**
 * The confirm control in the footer slot: danger tone, inert while loading.
 *
 * @param p - Dialog props.
 * @returns The attributes for the confirm button.
 */
export const confirmAttrs = (p: DialogProps): Attrs => ({
  type: 'button',
  'data-tone': p.tone === 'danger' ? 'error' : undefined,
  'aria-disabled': p.loading ? 'true' : undefined,
  inert: p.loading ? true : undefined,
});

/**
 * Close the dialog when it is open.
 *
 * @param s - Current dialog state.
 * @param p - Dialog props.
 * @returns The next state and emitted actions.
 */
function close(s: DialogState, p: DialogProps) {
  return s.open ? step({ open: false }, { name: 'onOpenChange', payload: false }, layer({ type: 'close', id: p.id })) : step(s);
}

export const core: Core<DialogProps, DialogState, DialogAction> = {
  id: 'dialog', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: () => ({ open: false }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'open': {
        if (s.open) return step(s);
        const entry: LayerEntry = { id: p.id, kind: 'dialog', modal: true, locksScroll: true, trigger: a.trigger ?? null, lastFocusId: null };
        return step({ open: true }, { name: 'onOpenChange', payload: true }, layer({ type: 'open', entry }),
          { name: '$focus', payload: confirmVariant(p) ? 'confirm' : 'first' });
      }
      case 'close': return close(s, p);
      case 'cancel': return close(s, p);
      case 'confirm': return s.open && confirmVariant(p) && !p.loading ? step(s, { name: '$confirm' }) : step(s);
    }
  },
  states(s, p) {
    const out = [s.open ? 'open' : 'closed'];
    if (p.loading) out.push('loading');
    if (isPhone(p.viewportWidth, p.breakpointPx)) out.push('sheet');
    return out;
  },
  keyboard: { Escape: (s, p) => (s.open && !p.loading ? { type: 'close' } : null) },
  attrs(s, p, env) {
    const titleId = `${env.baseId}-title`;
    const panelId = `${env.baseId}-panel`;
    const busy = p.loading ? 'true' : undefined;
    return {
      root: {
        'aria-busy': busy,
        'data-state': core.states(s, p).join(' '), 'data-sheet': isPhone(p.viewportWidth, p.breakpointPx) ? '' : undefined,
      },
      scrim: { 'aria-hidden': 'true' },
      panel: {
        id: panelId, role: confirmVariant(p) ? 'alertdialog' : 'dialog', 'aria-modal': 'true',
        'aria-labelledby': p.title ? titleId : undefined,
        'data-size': p.size ?? 'md', 'data-width-token': sizeToken(p.size),
      },
      header: { id: titleId },
      body: { 'aria-busy': busy, 'aria-label': p.loading ? env.t('loading') : undefined },
      footer: {},
      close: { type: 'button', 'aria-label': env.t('close') },
      ...(p.hasTrigger ? { trigger: { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': s.open ? 'true' : 'false', 'aria-controls': panelId } } : {}),
    };
  },
  persistKeys: () => [],
};
