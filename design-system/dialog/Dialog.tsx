/**
 * Dialog component: modal dialog and confirm dialog with a phone sheet form.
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
import * as RadixDialog from '@radix-ui/react-dialog';
import { Button } from '../button/Button';
import { usePhone, useVisualHeight } from '../core/_shared/viewport/useViewport';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { translatorFor } from '../messages';

export type DialogSize = 'sm' | 'md' | 'lg';
export type DialogVariant = 'default' | 'confirm';
export type DialogTone = 'default' | 'danger';
export type DialogPosition = 'center' | 'top';
export type DialogWidth = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'xxxxl';

export interface DialogProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'content'> {
  /** Controlled open state. Omit for the uncontrolled form; the page opens it through this prop. */
  open?: boolean;
  /** The dialog's accessible name, via aria-labelledby. */
  title?: string;
  /** The body's content. */
  content?: ReactNode;
  /** The footer's content. With none, the built-in cancel and confirm actions render. */
  footer?: ReactNode;
  /** Width step from the dialog size map. Ignored below `breakpoint.sm`, where the dialog is a sheet. */
  size?: DialogSize;
  /** Vertical placement on a wide frame: centred, or pinned to the top edge. Ignored on the phone sheet. */
  position?: DialogPosition;
  /** SM-XXXXL width scale from legacy modals; overrides `size` when set. */
  width?: DialogWidth;
  /** `confirm` renders role=alertdialog and moves focus to the confirm control on open. */
  variant?: DialogVariant;
  /** `danger` paints the confirm control in the error tone. */
  tone?: DialogTone;
  /** Renders the indicator in the body, marks it busy and makes the confirm control inert. */
  loading?: boolean;
  /**
   * The optional control that opens the dialog (`parts.trigger`, multiplicity `optional`). Given none,
   * the dialog renders NO trigger -- never an invented "Open" button.
   */
  trigger?: ReactNode;
  /** Fires from every close path -- the close control, Escape and the scrim -- not only from a trigger. */
  onOpenChange?: (open: boolean) => void;
  /** The built-in confirm control's action; without it the confirm control only closes the dialog. */
  onConfirm?: () => void;
  /** The built-in confirm control's label; the dialog's own confirm message when unset. */
  confirmLabel?: string;
  /** The built-in cancel control's label; the dialog's own cancel message when unset. */
  cancelLabel?: string;
}

/** One width token per size step; `component.dialog.width.*` is the map (contract tokens). */
const WIDTH_TOKEN: Record<DialogSize, string> = {
  sm: 'w-[var(--component-dialog-width-sm)]',
  md: 'w-[var(--component-dialog-width-md)]',
  lg: 'w-[var(--component-dialog-width-lg)]',
};
/** The SM-XXXXL scale: the three existing sizes keep their tokens; the four larger steps read their own. */
const WIDTH_SCALE: Record<DialogWidth, string> = {
  sm: WIDTH_TOKEN.sm,
  md: WIDTH_TOKEN.md,
  lg: WIDTH_TOKEN.lg,
  xl: 'w-[var(--component-dialog-width-xl,960px)]',
  xxl: 'w-[var(--component-dialog-width-xxl,1120px)]',
  xxxl: 'w-[var(--component-dialog-width-xxxl,1280px)]',
  xxxxl: 'w-[var(--component-dialog-width-xxxxl,1440px)]',
};

/**
 * The root is the intrinsic wrapper the contract's `sizing` declares: it is the trigger's own box at the
 * wide frame and it fills below `breakpoint.sm`, where the dialog is a sheet. The panel and the scrim are
 * portaled to the document body and pinned to the viewport, so the wrapper never moves the control that
 * opened the layer -- even inside an ancestor with a transform.
 */
const ROOT = 'relative z-[var(--layer-dialog)] inline-flex max-w-full flex-col items-start max-sm:flex max-sm:w-full';
/** A frame with no trigger of its own still owes the canvas a box (the layer's own anchor). */
const ROOT_NO_TRIGGER = 'min-h-[var(--space-4)] min-w-[var(--space-4)]';
const SCRIM =
  'pointer-events-auto fixed inset-0 z-[var(--layer-dialog)] bg-scrim opacity-[var(--opacity-scrim)] motion-safe:transition-[opacity] ' +
  'motion-safe:duration-[var(--duration-aggressive)] ease-[var(--easing-standard)]';
const PANEL =
  'pointer-events-auto fixed z-[var(--layer-dialog)] flex max-h-[min(var(--component-sheet-height-max),var(--dialog-vvh,100vh))] flex-col ' +
  'overflow-hidden border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] text-text-body shadow-lg ' +
  'focus-visible:outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-[var(--duration-slow)] ' +
  'ease-[var(--easing-standard)] ds-panel-breath';
const REGION = 'flex flex-col gap-3 px-4 py-4';
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
/** The close control's own ink; the corner inset lives on the header wrapper, not the button, so IconButton's
 *  tooltip wrapper keeps the button's own box as its anchor. IconButton supplies the square 44px box, the ring
 *  and the hover. */
const CLOSE =
  'size-[var(--component-field-height)] text-text-muted! hover:text-text-heading!';
/**
 * The root's scoped motion. The ambient loop is OPACITY only, never a transform: the panel and the
 * scrim are `fixed`, and a transform on this wrapper would make it their containing block -- `inset-0`
 * would resolve against the trigger's own box and the layer would collapse.
 * transform half, so the two never contend for the same property.
 */
const ROOT_MOTION =
  'ds-flag-breathe';

/**
 * The element focused when the dialog opens, then its ancestors: the page may remove it
 * before the dialog closes.
 *
 * @returns The focused element and its ancestor chain.
 */
function focusPath(): HTMLElement[] {
  const path: HTMLElement[] = [];
  for (let node = document.activeElement; node instanceof HTMLElement && node !== document.body; node = node.parentElement) {
    path.push(node);
  }
  return path;
}

/**
 * Back to the opener, or to the closest focusable page part when it is gone or disabled.
 *
 * @param props - The opener followed by its ancestor elements.
 * @returns Nothing; focus is restored for its side effect.
 */
function returnFocus([opener, ...ancestors]: HTMLElement[]) {
  if (document.activeElement !== document.body) return;
  opener?.focus({ preventScroll: true });
  if (document.activeElement !== document.body) return;
  const home = ancestors.find((node) => node.isConnected);
  (home?.closest<HTMLElement>('[tabindex]') ?? home?.querySelector<HTMLElement>('[tabindex]'))?.focus({ preventScroll: true });
}

/** Selector for the first focusable control inside the dialog panel. */
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Moves focus to the first focusable control inside the panel, falling back to the panel itself.
 *
 * @param panel - The dialog panel to search for a focusable control.
 * @returns Nothing; focus moves for its side effect.
 */
function focusFirstControl(panel: HTMLElement | null): void {
  const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
  first?.focus({ preventScroll: true });
}

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(
  {
    open,
    title,
    content,
    footer,
    size = 'md',
    position = 'center',
    width,
    variant = 'default',
    tone = 'default',
    loading = false,
    trigger,
    onOpenChange,
    onConfirm,
    confirmLabel,
    cancelLabel,
    className,
    ...rest
  },
  ref,
) {
  // Re-seed from the open prop so a controlled dialog still closes from its own paths.
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const bodyId = `${baseId}-body`;
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const openedFrom = useRef<HTMLElement[]>([]);
  const phone = usePhone();
  const visualHeight = useVisualHeight();
  const t = useMemo(() => translatorFor('dialog'), []);
  // Entrance travels the frame after mount; under reduce the layer appears without it.
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  const change = useCallback(
    (next: boolean) => {
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  // The states the contract declares, in the order it lists them.
  const states = [
    isOpen ? 'open' : 'closed',
    isOpen && loading ? 'loading' : null,
    isOpen && phone ? 'sheet' : null,
  ].filter(Boolean) as string[];

  const enter = entered || !isOpen;
  const sheet = phone;
  const panelWidth = width ? WIDTH_SCALE[width] : WIDTH_TOKEN[size];
  const widePlacement =
    position === 'top'
      ? `left-1/2 top-[calc(env(safe-area-inset-top)+var(--space-8))] -translate-x-1/2! max-w-[calc(100vw-var(--space-6))] rounded-lg ${panelWidth}`
      : `left-1/2 top-1/2 -translate-x-1/2! -translate-y-1/2! max-w-[calc(100vw-var(--space-6))] rounded-lg ${panelWidth}`;
  const panelClass = [
    PANEL,
    sheet
      ? 'inset-x-0 bottom-0 w-full rounded-t-lg'
      : widePlacement,
    enter
      ? 'opacity-100 translate-y-0 scale-100'
      : sheet
        ? 'opacity-0 motion-safe:translate-y-full'
        : 'opacity-0 motion-safe:translate-y-[var(--space-3)] motion-safe:scale-[0.92]',
    'motion-reduce:transition-none motion-reduce:opacity-100',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <RadixDialog.Root open={isOpen} onOpenChange={change} modal>
      <div
        {...rest}
        ref={ref}
        data-ui="dialog"
        data-part="root"
        data-state={states.join(' ')}
        data-sheet={isOpen && sheet ? '' : undefined}
        // Dialog semantics belong to the panel only; a role here would nest dialogs.
        className={[ROOT, trigger == null ? ROOT_NO_TRIGGER : '', ROOT_MOTION, className].filter(Boolean).join(' ')}
      >
        {/* Trigger mounts only when supplied, kept mounted so focus can return. */}
        {trigger != null ? (
          <RadixDialog.Trigger asChild>
            {/* Button owns onClick; Radix adds aria-haspopup/expanded. */}
            <Button
              ref={triggerRef}
              data-part="trigger"
              variant="outline"
              className="pointer-events-auto relative min-h-[var(--component-field-height)]"
              onActivate={() => change(!isOpen)}
            >
              {trigger}
            </Button>
          </RadixDialog.Trigger>
        ) : null}

        {isOpen ? (
          <RadixDialog.Portal>
            <div data-portal-of="dialog" className="contents">
            <RadixDialog.Overlay
              data-ui="dialog"
              data-part="scrim"
              data-state="open"
              aria-hidden="true"
              onClick={() => {
                if (!loading) change(false);
              }}
              className={SCRIM}
            />
            <RadixDialog.Content
              ref={panelRef}
              tabIndex={-1}
              data-ui="dialog"
              data-part="panel"
              data-state={states.join(' ')}
              data-size={size}
              data-position={position}
              data-width={width ?? size}
              data-width-token={`component.dialog.width.${width ?? size}`}
              // This panel is the one dialog role; confirm lands role=alertdialog.
              role={variant === 'confirm' ? 'alertdialog' : 'dialog'}
              aria-modal={true}
              aria-labelledby={title !== undefined ? titleId : undefined}
              aria-describedby={bodyId}
              aria-busy={loading ? true : undefined}
              // While loading, Escape and outside presses are held (dialog core).
              onEscapeKeyDown={(event) => {
                if (loading) event.preventDefault();
              }}
              // A pointerdown on the trigger is ignored, not an outside press.
              onPointerDownOutside={(event) => {
                if (loading) {
                  event.preventDefault();
                  return;
                }
                const target = event.target as Node | null;
                if (target && (triggerRef.current === target || triggerRef.current?.contains(target))) event.preventDefault();
              }}
              onInteractOutside={(event) => {
                if (loading) {
                  event.preventDefault();
                  return;
                }
                const target = event.target as Node | null;
                if (target && (triggerRef.current === target || triggerRef.current?.contains(target))) event.preventDefault();
              }}
              onOpenAutoFocus={(event) => {
                openedFrom.current = focusPath();
                event.preventDefault();
                // Default dialogs focus the first focusable control inside the panel.
                if (variant === 'confirm') confirmRef.current?.focus({ preventScroll: true });
                else focusFirstControl(panelRef.current);
              }}
              // Radix only returns focus to its trigger; a controlled page has none.
              onCloseAutoFocus={() => {
                if (trigger == null) returnFocus(openedFrom.current);
              }}
              className={panelClass}
              style={isOpen && sheet && visualHeight > 0 ? ({ '--dialog-vvh': `${visualHeight}px` } as Record<string, string>) : undefined}
            >
              <RadixDialog.Title asChild>
                <div
                  data-ui="dialog"
                  data-part="header"
                  className={`${REGION} flex-row items-start justify-between gap-3 whitespace-normal break-words`}
                >
                  <h2
                    id={titleId}
                    data-part-label={title}
                    className="min-w-0 flex-1 break-words text-heading font-semibold text-text-heading"
                  >
                    {title}
                  </h2>
                  {/* IconButton keeps close name; inset sits on this wrapper. */}
                  <span className="-me-2 -mt-2 flex shrink-0">
                    <IconButton
                      data-ui="dialog"
                      data-part="close"
                      size="sm"
                      style="ghost"
                      label={t('close')}
                      tooltipPlacement="start"
                      className={CLOSE}
                      onActivate={() => change(false)}
                    >
                      <Icon name="close" size="sm" data-icon data-part="icon" />
                    </IconButton>
                  </span>
                </div>
              </RadixDialog.Title>

              <div
                id={bodyId}
                data-ui="dialog"
                data-part="body"
                data-state={states.join(' ')}
                aria-busy={loading ? true : undefined}
                className={`${REGION} min-h-0 flex-1 overflow-y-auto`}
              >
                {loading ? (
                  <span className="inline-flex items-center gap-2 whitespace-nowrap text-text-muted">
                    <span
                      aria-hidden="true"
                      className="size-[var(--icon-size-md)] shrink-0 ds-spin rounded-full border-[length:var(--border-width-thin)] border-current border-t-transparent"
                    />
                    <span data-part-label="">{t('loading')}</span>
                  </span>
                ) : (
                  content
                )}
              </div>

              <div
                data-ui="dialog"
                data-part="footer"
                className={`${REGION} flex-col pb-[max(var(--space-4),env(safe-area-inset-bottom))] md:flex-row md:justify-end`}
              >
                {footer ?? (
                  <>
                    <Button
                      data-part-label=""
                      variant="outline"
                      className="min-h-[var(--component-field-height)]"
                      onActivate={() => change(false)}
                    >
                      {cancelLabel ?? t('cancel')}
                    </Button>
                    <Button
                      ref={confirmRef}
                      data-part-label=""
                      data-tone={tone === 'danger' ? 'error' : undefined}
                      variant={tone === 'danger' ? 'danger' : 'primary'}
                      loading={loading}
                      disabled={loading}
                      aria-disabled={loading ? true : undefined}
                      className="min-h-[var(--component-field-height)] motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]"
                      onActivate={() => {
                        if (onConfirm) onConfirm();
                        else change(false);
                      }}
                    >
                      {confirmLabel ?? t('confirm')}
                    </Button>
                  </>
                )}
              </div>
            </RadixDialog.Content>
          </div>
          </RadixDialog.Portal>
        ) : null}
      </div>
    </RadixDialog.Root>
  );
});
