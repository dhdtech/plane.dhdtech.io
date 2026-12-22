/**
 * ConfirmDialog: named domain confirmations (archive/restore, draft discard/save, join/leave,
 * publish/delete, generic) with typed-name confirmation, primary/danger icon slots, permission and
 * error gating, and the sticky upgrade call-to-action banner pattern.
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
import {
  Archive,
  FileX,
  RotateCcw,
  Save,
  Send,
  Trash2,
  TriangleAlert,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { Button } from '../button/Button';
import { Icon } from '../icon/Icon';
import { IconButton } from '../icon-button/IconButton';
import { translatorFor } from '../messages';
import type { Slot } from '../types';

export type ConfirmDialogVariant =
  | 'archive'
  | 'restore'
  | 'draft-discard'
  | 'draft-save'
  | 'join'
  | 'leave'
  | 'publish'
  | 'delete'
  | 'generic';

export interface ConfirmDialogProps extends Omit<ComponentPropsWithRef<'div'>, 'title' | 'content'> {
  /** Controlled open state. */
  open?: boolean;
  /** Named confirmation variant: selects the default title, copy, confirm label, tone and icon. */
  variant?: ConfirmDialogVariant;
  /** Overrides the variant's default title. */
  title?: string;
  /** Overrides the variant's default description. */
  description?: Slot;
  /** The record name used in copy and, for typed-name confirmation, the exact expected text. */
  itemName?: string;
  /** Requires typing `itemName` exactly; archive and delete require it automatically when an itemName is set. */
  typedName?: boolean;
  /** Overrides the variant's confirm label. */
  confirmLabel?: string;
  /** Overrides the cancel label. */
  cancelLabel?: string;
  /** The primary icon slot (non-destructive variants). */
  primaryIcon?: ReactNode;
  /** The danger icon slot (destructive variants). */
  dangerIcon?: ReactNode;
  /** Submitting state: marks the dialog busy and blocks duplicate confirm. */
  loading?: boolean;
  /** Error gating: keeps the dialog open, shows the error and leaves confirm available for retry. */
  error?: string | null;
  /** Permission gating: disables confirm and explains why through the status part. */
  disabled?: boolean;
  /** The explanation shown while permission gating disables confirm. */
  permissionMessage?: string;
  /** Renders the sticky upgrade banner call-to-action. */
  upgrade?: boolean;
  /** The upgrade banner's call-to-action label. */
  upgradeLabel?: string;
  /** Fires when the upgrade banner's call-to-action activates. */
  onUpgrade?: () => void;
  /** Fires from every close path. */
  onOpenChange?: (open: boolean) => void;
  /** Fires on confirm, carrying the typed name (or an empty string). */
  onConfirm?: (value: string) => void;
  /** Fires when the cancel control is activated. */
  onCancel?: () => void;
}

interface VariantMeta {
  key: string;
  danger: boolean;
  Glyph: typeof Archive;
}

const VARIANT: Record<ConfirmDialogVariant, VariantMeta> = {
  archive: { key: 'archive', danger: true, Glyph: Archive },
  restore: { key: 'restore', danger: false, Glyph: RotateCcw },
  'draft-discard': { key: 'draftDiscard', danger: true, Glyph: FileX },
  'draft-save': { key: 'draftSave', danger: false, Glyph: Save },
  join: { key: 'join', danger: false, Glyph: UserPlus },
  leave: { key: 'leave', danger: true, Glyph: UserMinus },
  publish: { key: 'publish', danger: false, Glyph: Send },
  delete: { key: 'delete', danger: true, Glyph: Trash2 },
  generic: { key: 'generic', danger: false, Glyph: TriangleAlert },
};

const ROOT =
  'relative z-[var(--layer-dialog)] inline-flex max-w-full flex-col items-start min-h-[var(--space-4)] min-w-[var(--space-4)]';
const SCRIM =
  'pointer-events-auto fixed inset-0 z-[var(--layer-dialog)] bg-scrim opacity-[var(--opacity-scrim)] motion-safe:transition-[opacity] ' +
  'motion-safe:duration-[var(--duration-aggressive)] ease-[var(--easing-standard)]';
const PANEL =
  'pointer-events-auto fixed left-1/2 top-1/2 z-[var(--layer-dialog)] flex max-h-[min(var(--component-sheet-height-max),var(--dialog-vvh,100vh))] ' +
  'w-[var(--component-dialog-width-sm)] max-w-[calc(100vw-var(--space-6))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden ' +
  'rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-[var(--color-surface-overlay)] text-text-body shadow-lg ' +
  'focus-visible:outline-none motion-safe:transition-[opacity,transform] motion-safe:duration-[var(--duration-slow)] ease-[var(--easing-standard)] ' +
  'motion-reduce:transition-none';
const REGION = 'flex flex-col gap-3 px-4 py-4';
const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

function focusPath(): HTMLElement[] {
  const path: HTMLElement[] = [];
  for (let node = document.activeElement; node instanceof HTMLElement && node !== document.body; node = node.parentElement) {
    path.push(node);
  }
  return path;
}

function returnFocus([opener, ...ancestors]: HTMLElement[]) {
  if (document.activeElement !== document.body) return;
  opener?.focus({ preventScroll: true });
  if (document.activeElement !== document.body) return;
  const home = ancestors.find((node) => node.isConnected);
  (home?.closest<HTMLElement>('[tabindex]') ?? home?.querySelector<HTMLElement>('[tabindex]'))?.focus({ preventScroll: true });
}

export const ConfirmDialog = forwardRef<HTMLDivElement, ConfirmDialogProps>(function ConfirmDialog(
  {
    open,
    variant = 'generic',
    title,
    description,
    itemName,
    typedName,
    confirmLabel,
    cancelLabel,
    primaryIcon,
    dangerIcon,
    loading = false,
    error,
    disabled = false,
    permissionMessage,
    upgrade = false,
    upgradeLabel,
    onUpgrade,
    onOpenChange,
    onConfirm,
    onCancel,
    className,
    ...rest
  },
  ref,
) {
  const [uncontrolled, setUncontrolled] = useState(open === true);
  const isOpen = uncontrolled;
  const [typedValue, setTypedValue] = useState('');
  const [touched, setTouched] = useState(false);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const bodyId = `${baseId}-body`;
  const errorId = `${baseId}-error`;
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const fieldRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const openedFrom = useRef<HTMLElement[]>([]);
  const t = useMemo(() => translatorFor('confirm-dialog'), []);

  useEffect(() => {
    if (open !== undefined) setUncontrolled(open);
  }, [open]);

  useEffect(() => {
    if (isOpen) {
      setTypedValue('');
      setTouched(false);
    }
  }, [isOpen]);

  const change = useCallback(
    (next: boolean) => {
      setUncontrolled(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  const meta = VARIANT[variant] ?? VARIANT.generic;
  const name = itemName ?? t('itemFallback');
  const resolvedTitle = title ?? t(`${meta.key}Title`, { name });
  const resolvedDescription = description ?? t(`${meta.key}Description`, { name });
  const resolvedConfirm = confirmLabel ?? t(`${meta.key}Confirm`, { name });
  const typedRequired = Boolean(itemName) && (typedName ?? (variant === 'archive' || variant === 'delete'));
  const mismatch = typedRequired && typedValue !== (itemName ?? '');
  const mismatchVisible = mismatch && (touched || typedValue.length > 0);
  const denied = disabled || loading;
  const confirmDisabled = denied || (typedRequired && mismatch);
  const states = [
    isOpen ? 'open' : 'closed',
    isOpen && loading ? 'loading' : null,
    isOpen && disabled ? 'disabled' : null,
    isOpen && (error || mismatchVisible) ? 'error' : null,
  ].filter(Boolean) as string[];

  const Glyph = meta.Glyph;
  const icon = meta.danger
    ? (dangerIcon ?? <Glyph aria-hidden="true" focusable="false" className="size-full" />)
    : (primaryIcon ?? <Glyph aria-hidden="true" focusable="false" className="size-full" />);

  const onOpenAutoFocus = (event: Event) => {
    openedFrom.current = focusPath();
    event.preventDefault();
    if (typedRequired) fieldRef.current?.focus({ preventScroll: true });
    else confirmRef.current?.focus({ preventScroll: true });
  };

  return (
    <RadixDialog.Root open={isOpen} onOpenChange={change} modal>
      <div
        {...rest}
        ref={ref}
        data-ui="confirm-dialog"
        data-part="root"
        data-state={states.join(' ')}
        data-variant={variant}
        data-tone={meta.danger ? 'danger' : 'default'}
        className={[ROOT, className].filter(Boolean).join(' ')}
      >
        {isOpen ? (
          <RadixDialog.Portal>
            <div data-portal-of="confirm-dialog" className="contents">
              <RadixDialog.Overlay
                data-ui="confirm-dialog"
                data-part="scrim"
                data-state={states.join(' ')}
                aria-hidden="true"
                onClick={() => {
                  if (!loading) change(false);
                }}
                className={SCRIM}
              />
              <RadixDialog.Content
                ref={panelRef}
                tabIndex={-1}
                data-ui="confirm-dialog"
                data-part="panel"
                data-state={states.join(' ')}
                role="alertdialog"
                aria-modal={true}
                aria-labelledby={titleId}
                aria-describedby={bodyId}
                aria-busy={loading ? true : undefined}
                onEscapeKeyDown={(event) => {
                  if (loading) event.preventDefault();
                }}
                onPointerDownOutside={(event) => {
                  if (loading) event.preventDefault();
                }}
                onInteractOutside={(event) => {
                  if (loading) event.preventDefault();
                }}
                onOpenAutoFocus={onOpenAutoFocus}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  returnFocus(openedFrom.current);
                }}
                className={PANEL}
              >
                <div
                  data-ui="confirm-dialog"
                  data-part="header"
                  className={`${REGION} flex-row items-start justify-between gap-3 whitespace-normal break-words`}
                >
                  <RadixDialog.Title asChild>
                    <h2
                      id={titleId}
                      data-ui="confirm-dialog"
                      data-part="title"
                      className="min-w-0 flex-1 break-words text-heading font-semibold text-text-heading"
                    >
                      {resolvedTitle}
                    </h2>
                  </RadixDialog.Title>
                  <span className="-me-2 -mt-2 flex shrink-0">
                    <IconButton
                      data-ui="confirm-dialog"
                      data-part="close"
                      size="sm"
                      style="ghost"
                      label={t('close')}
                      tooltipPlacement="start"
                      onActivate={() => {
                        if (!loading) change(false);
                      }}
                    >
                      <Icon name="close" size="sm" data-icon data-part="icon" />
                    </IconButton>
                  </span>
                </div>

                <div id={bodyId} data-ui="confirm-dialog" data-part="body" className={`${REGION} min-h-0 flex-1 overflow-y-auto`}>
                  <div
                    data-ui="confirm-dialog"
                    data-part="icon"
                    data-state={states.join(' ')}
                    className={
                      meta.danger
                        ? 'inline-flex size-[var(--icon-size-lg)] items-center justify-center text-error'
                        : 'inline-flex size-[var(--icon-size-lg)] items-center justify-center text-text-heading'
                    }
                  >
                    {icon}
                  </div>
                  <div data-ui="confirm-dialog" data-part="description" className="break-words text-body">
                    {resolvedDescription}
                  </div>
                  <div
                    data-ui="confirm-dialog"
                    data-part="status"
                    role="status"
                    aria-live="polite"
                    className={disabled ? 'break-words text-caption text-text-muted' : 'hidden'}
                  >
                    {disabled ? (permissionMessage ?? t('permissionDenied')) : null}
                  </div>
                  {typedRequired ? (
                    <label className="flex flex-col gap-1 text-caption text-text-muted">
                      <span>{t('typedNameLabel', { name: itemName ?? '' })}</span>
                      <input
                        ref={fieldRef}
                        data-ui="confirm-dialog"
                        data-part="field"
                        data-state={states.join(' ')}
                        type="text"
                        value={typedValue}
                        autoComplete="off"
                        aria-invalid={mismatchVisible || undefined}
                        aria-describedby={errorId}
                        onChange={(event) => {
                          setTouched(true);
                          setTypedValue(event.target.value);
                        }}
                        className="min-h-[var(--component-field-height)] w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                      />
                    </label>
                  ) : null}
                  {error || mismatchVisible ? (
                    <div
                      id={errorId}
                      data-ui="confirm-dialog"
                      data-part="error"
                      data-state={states.join(' ')}
                      role="alert"
                      className="break-words text-caption text-error"
                    >
                      {error ?? t('typedNameMismatch', { name: itemName ?? '' })}
                    </div>
                  ) : null}
                </div>

                <div
                  data-ui="confirm-dialog"
                  data-part="footer"
                  className={`${REGION} flex-col pb-[max(var(--space-4),env(safe-area-inset-bottom))] md:flex-row md:justify-end`}
                >
                  <Button
                    data-ui="confirm-dialog"
                    data-part="cancel"
                    variant="outline"
                    className="min-h-[var(--component-field-height)]"
                    onActivate={() => {
                      onCancel?.();
                      change(false);
                    }}
                  >
                    {cancelLabel ?? t('cancel')}
                  </Button>
                  <Button
                    ref={confirmRef}
                    data-ui="confirm-dialog"
                    data-part="confirm"
                    data-tone={meta.danger ? 'error' : undefined}
                    variant={meta.danger ? 'danger' : 'primary'}
                    loading={loading}
                    disabled={confirmDisabled}
                    aria-disabled={confirmDisabled ? true : undefined}
                    className="min-h-[var(--component-field-height)]"
                    onActivate={() => {
                      if (confirmDisabled) return;
                      onConfirm?.(typedRequired ? typedValue : '');
                    }}
                  >
                    {resolvedConfirm}
                  </Button>
                </div>

                {upgrade ? (
                  <button
                    type="button"
                    data-ui="confirm-dialog"
                    data-part="banner"
                    data-state={states.join(' ')}
                    onClick={() => onUpgrade?.()}
                    className="sticky bottom-0 z-10 flex min-h-[var(--component-field-height)] w-full items-center justify-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default bg-surface-brand px-3 text-body font-medium text-text-on-brand focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring"
                  >
                    {upgradeLabel ?? t('upgrade')}
                  </button>
                ) : null}
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        ) : null}
      </div>
    </RadixDialog.Root>
  );
});
