/**
 * ModalPortal: imperative portal container, portal wrapper and target manager with a documented
 * layer stacking policy (BR-4: base < sticky < drawer < dialog < popover < notifications < toast,
 * open order within a layer), focus trap/return, scroll lock and Escape/outside dismissal.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { translatorFor } from '../messages';
import {
  closePortal,
  ensurePortalNode,
  isTopPortal,
  lockScroll,
  openPortal,
  unlockScroll,
  type ModalPortalLayer,
  type ModalPortalPosition,
} from '../core/modal-portal/manager';

export type ModalPortalWidth = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'xxxxl';
export type { ModalPortalLayer, ModalPortalPosition };

export interface ModalPortalProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'content'> {
  /** Controlled open state; the portal node is resolved and registered while open. */
  open?: boolean;
  /** Logical portal id: the node is created once and reused for this id. */
  portalId?: string;
  /** Explicit target element; the target manager resolves the portal node's parent when omitted. */
  target?: HTMLElement | null;
  /** Vertical position of the panel on a wide frame. */
  position?: ModalPortalPosition;
  /** Width step of the SM-XXXXL scale. */
  width?: ModalPortalWidth;
  /** Renders the panel edge to edge, filling the viewport. */
  fullscreen?: boolean;
  /** Layer the portal stacks in (BR-4 order). */
  layer?: ModalPortalLayer;
  /** The dialog's accessible name via aria-labelledby. */
  title?: string;
  /** The body content. */
  content?: ReactNode;
  /** Custom footer; the built-in cancel/confirm pair renders when omitted. */
  footer?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Fires from every close path. */
  onOpenChange?: (open: boolean) => void;
  /** The built-in confirm action. */
  onConfirm?: () => void;
}

const ROOT = 'contents';
const WIDTH_SCALE: Record<ModalPortalWidth, string> = {
  sm: 'w-[var(--component-dialog-width-sm)]',
  md: 'w-[var(--component-dialog-width-md)]',
  lg: 'w-[var(--component-dialog-width-lg)]',
  xl: 'w-[var(--component-dialog-width-xl,960px)]',
  xxl: 'w-[var(--component-dialog-width-xxl,1120px)]',
  xxxl: 'w-[var(--component-dialog-width-xxxl,1280px)]',
  xxxxl: 'w-[var(--component-dialog-width-xxxxl,1440px)]',
};
const SCRIM =
  'pointer-events-auto fixed inset-0 bg-scrim opacity-[var(--opacity-scrim)] motion-safe:transition-[opacity] ' +
  'motion-safe:duration-[var(--duration-aggressive)] ease-[var(--easing-standard)]';
const PANEL =
  'pointer-events-auto fixed flex max-h-[min(var(--component-sheet-height-max),var(--modal-portal-vvh,100vh))] flex-col ' +
  'overflow-hidden border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] text-text-body shadow-lg ' +
  'focus-visible:outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-[var(--duration-slow)] ' +
  'ease-[var(--easing-standard)]';
const REGION = 'flex flex-col gap-3 px-4 py-4';
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Wrap focus inside the panel on Tab / Shift+Tab.
 *
 * @param panel - The topmost panel element.
 * @param event - The keydown event to hold.
 * @returns Nothing.
 */
function trapTab(panel: HTMLElement | null, event: KeyboardEvent): void {
  if (!panel) return;
  const controls = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute('disabled'));
  if (controls.length === 0) {
    event.preventDefault();
    panel.focus({ preventScroll: true });
    return;
  }
  const first = controls[0]!;
  const last = controls[controls.length - 1]!;
  const active = document.activeElement;
  if (event.shiftKey) {
    if (active === first || !panel.contains(active)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    }
  } else if (active === last || !panel.contains(active)) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

export const ModalPortal = forwardRef<HTMLDivElement, ModalPortalProps>(function ModalPortal(
  {
    open,
    portalId = 'modal-portal',
    target,
    position = 'center',
    width = 'md',
    fullscreen = false,
    layer = 'dialog',
    title,
    content,
    footer,
    confirmLabel,
    cancelLabel,
    onOpenChange,
    onConfirm,
    className,
    ...rest
  },
  ref,
) {
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const bodyId = `${baseId}-body`;
  const t = useMemo(() => translatorFor('modal-portal'), []);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const entryIdRef = useRef<string | null>(null);
  const wasOpenRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);
  const [zIndex, setZIndex] = useState<string>('var(--layer-dialog)');

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  const change = useCallback((next: boolean) => {
    setUncontrolled(next);
    onOpenChangeRef.current?.(next);
  }, []);

  // Portal wrapper: create or reuse the node for this portal id.
  useEffect(() => {
    if (!isOpen) {
      setPortalNode(null);
      return;
    }
    setPortalNode(ensurePortalNode(portalId, target ?? null));
  }, [isOpen, portalId, target]);

  // Layer stack entry, layer-order z-index and ref-counted scroll lock.
  useEffect(() => {
    if (!isOpen) return;
    const info = openPortal(layer, () => change(false));
    entryIdRef.current = info.id;
    setZIndex(info.zIndex);
    lockScroll();
    return () => {
      closePortal(info.id);
      entryIdRef.current = null;
      unlockScroll();
    };
  }, [isOpen, layer, change]);

  // Escape closes only the topmost portal; Tab traps inside the topmost portal.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (!isTopPortal(entryIdRef.current)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        change(false);
        return;
      }
      if (event.key === 'Tab') trapTab(panelRef.current, event);
    };
    const onPointerDown = (event: Event) => {
      if (!isTopPortal(entryIdRef.current)) return;
      const node = event.target as Node | null;
      if (node && panelRef.current?.contains(node)) return;
      change(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [isOpen, change]);

  // Focus enters the topmost panel; closing returns focus to the opener through the stack.
  useEffect(() => {
    if (!isOpen || !portalNode) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus({ preventScroll: true });
  }, [isOpen, portalNode]);

  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      const active = document.activeElement;
      const lost = !active || active === document.body || !active.isConnected;
      if (lost) openerRef.current?.focus({ preventScroll: true });
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const states = [isOpen ? 'open' : 'closed', isOpen && fullscreen ? 'fullscreen' : null].filter(Boolean) as string[];
  const panelClass = [
    PANEL,
    fullscreen
      ? 'inset-0 h-screen max-h-none w-screen max-w-none rounded-none'
      : position === 'top'
        ? `left-1/2 top-[calc(env(safe-area-inset-top)+var(--space-8))] -translate-x-1/2 max-w-[calc(100vw-var(--space-6))] rounded-lg ${WIDTH_SCALE[width]}`
        : `left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 max-w-[calc(100vw-var(--space-6))] rounded-lg ${WIDTH_SCALE[width]}`,
  ]
    .filter(Boolean)
    .join(' ');
  const style = isOpen ? { zIndex } : undefined;
  const layerAttr = layer;

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="modal-portal"
      data-part="root"
      data-state={states.join(' ')}
      data-portal-id={portalId}
      data-layer={layerAttr}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {isOpen && portalNode
        ? createPortal(
            <>
              <div
                data-ui="modal-portal"
                data-part="scrim"
                data-state={states.join(' ')}
                aria-hidden="true"
                className={SCRIM}
                style={style}
                onClick={() => change(false)}
              />
              <div
                ref={panelRef}
                tabIndex={-1}
                data-ui="modal-portal"
                data-part="panel"
                data-state={states.join(' ')}
                data-position={position}
                data-width={fullscreen ? 'fullscreen' : width}
                data-z-index={zIndex}
                role="dialog"
                aria-modal={true}
                aria-labelledby={title !== undefined ? titleId : undefined}
                aria-describedby={bodyId}
                className={panelClass}
                style={style}
              >
                <div
                  data-ui="modal-portal"
                  data-part="header"
                  className={`${REGION} flex-row items-start justify-between gap-3 whitespace-normal break-words`}
                >
                  <h2 id={titleId} className="min-w-0 flex-1 break-words text-heading font-semibold text-text-heading">
                    {title}
                  </h2>
                  <span className="-me-2 -mt-2 flex shrink-0">
                    <IconButton
                      data-ui="modal-portal"
                      data-part="close"
                      size="sm"
                      style="ghost"
                      label={t('close')}
                      tooltipPlacement="start"
                      onActivate={() => change(false)}
                    >
                      <Icon name="close" size="sm" data-icon data-part="icon" />
                    </IconButton>
                  </span>
                </div>
                <div id={bodyId} data-ui="modal-portal" data-part="body" className={`${REGION} min-h-0 flex-1 overflow-y-auto`}>
                  {content}
                </div>
                <div
                  data-ui="modal-portal"
                  data-part="footer"
                  className={`${REGION} flex-col pb-[max(var(--space-4),env(safe-area-inset-bottom))] md:flex-row md:justify-end`}
                >
                  {footer ?? (
                    <>
                      <Button
                        data-ui="modal-portal"
                        data-part="cancel"
                        variant="outline"
                        className="min-h-[var(--component-field-height)]"
                        onActivate={() => change(false)}
                      >
                        {cancelLabel ?? t('cancel')}
                      </Button>
                      <Button
                        data-ui="modal-portal"
                        data-part="confirm"
                        variant="primary"
                        className="min-h-[var(--component-field-height)]"
                        onActivate={() => onConfirm?.()}
                      >
                        {confirmLabel ?? t('confirm')}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </>,
            portalNode,
          )
        : null}
    </div>
  );
});
