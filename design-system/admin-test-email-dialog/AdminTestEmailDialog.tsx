/** Test-email dialog flow: trigger, required recipient validation, send, success announcement and focus return. */
import { forwardRef, useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { translatorFor } from '../messages';

export interface AdminTestEmailDialogProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  open?: boolean | null;
  title?: string | null;
  description?: string | null;
  initialRecipient?: string | null;
  triggerLabel?: string | null;
  loading?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSend?: (recipient: string) => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring ' +
  'focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL =
  'block min-h-[var(--component-field-height)] w-full min-w-0 max-w-full rounded-md border-[length:var(--border-width-hairline)] ' +
  'border-border-control bg-surface-raised px-3 text-body text-text-body ' +
  'aria-[invalid=true]:border-error disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ' + FOCUS;
const ACTION =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-body text-text-body hover:bg-surface-hover ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const PRIMARY =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center rounded-md ` +
  `border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-body font-medium text-text-on-brand ${FOCUS} ` +
  'disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)]';
const ICON_BTN =
  `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center rounded-md ` +
  `border border-transparent text-text-body hover:bg-surface-hover ${FOCUS}`;

export const AdminTestEmailDialog = forwardRef<HTMLDivElement, AdminTestEmailDialogProps>(function AdminTestEmailDialog(
  {
    open = null,
    title = null,
    description = null,
    initialRecipient = null,
    triggerLabel = null,
    loading = false,
    onOpenChange,
    onSend,
    onSelect: _onSelect,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('admin-test-email-dialog');
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const titleId = `${baseId}-title`;
  const descId = `${baseId}-description`;
  const controlId = `${baseId}-recipient`;
  const errorId = `${baseId}-error`;
  const controlled = open !== undefined && open !== null;
  const [innerOpen, setInnerOpen] = useState(Boolean(open));
  const isOpen = controlled ? Boolean(open) : innerOpen;
  const [recipient, setRecipient] = useState(initialRecipient ?? '');
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'success'>('idle');
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const controlRef = useRef<HTMLInputElement | null>(null);

  const changeOpen = (next: boolean) => {
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (isOpen) controlRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const close = () => {
    changeOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const send = () => {
    if (loading) return;
    const trimmed = recipient.trim();
    if (!trimmed || !EMAIL.test(trimmed)) {
      setError(t('invalidRecipient'));
      setPhase('idle');
      return;
    }
    setError(null);
    onSend?.(recipient);
    setPhase('success');
    changeOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;
    const focusables = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const states = [isOpen ? 'open' : '', loading ? 'loading' : ''].filter(Boolean).join(' ');
  const desc = description ?? t('description');
  const statusText = loading ? t('loading') : phase === 'success' ? t('sent') : '';

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="admin-test-email-dialog"
      data-part="root"
      data-state={states || undefined}
      onKeyDown={onKeyDown}
      className={['relative flex w-full min-w-0 flex-col items-start gap-[var(--space-2)] text-text-body', className].filter(Boolean).join(' ')}
    >
      <button type="button" ref={triggerRef} data-part="trigger" onClick={() => changeOpen(true)} className={ACTION}>
        <span className="whitespace-nowrap">{triggerLabel ?? t('trigger')}</span>
      </button>

      <div
        data-part="progress"
        role={loading ? 'progressbar' : undefined}
        aria-label={loading ? t('loading') : undefined}
        hidden={!loading}
        className="h-[var(--space-1)] w-full overflow-hidden rounded-full bg-surface-sunken"
      >
        <span aria-hidden="true" className="block h-full w-1/2 rounded-full bg-surface-brand motion-safe:animate-pulse" />
      </div>

      <p data-part="status" role="status" aria-live="polite" className="m-0 block w-full max-w-full break-words text-caption text-success">
        {statusText}
      </p>

      {isOpen ? (
        <>
          <div
            data-part="scrim"
            aria-hidden="true"
            onClick={close}
            className="fixed inset-0 z-[var(--layer-dialog)] bg-scrim opacity-[var(--opacity-scrim)]"
          />
          <div
            ref={panelRef}
            data-part="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className="fixed left-1/2 top-1/2 z-[var(--layer-dialog)] flex w-[min(var(--component-dialog-width-md),calc(100vw-2*var(--space-4)))] max-h-[var(--component-sheet-height-max)] -translate-x-1/2 -translate-y-1/2 flex-col gap-[var(--space-3)] overflow-y-auto rounded-lg border-[length:var(--border-width-hairline)] border-border-card bg-surface-overlay p-[var(--space-4)] text-text-body shadow-lg"
          >
            <div className="flex min-w-0 items-start justify-between gap-[var(--space-2)]">
              <h2 data-part="title" id={titleId} className="m-0 break-words text-heading font-semibold">
                {title ?? t('title')}
              </h2>
              <button type="button" data-part="close" aria-label={t('close')} onClick={close} className={ICON_BTN}>
                <X aria-hidden="true" focusable="false" className="size-[var(--icon-size-md)]" />
              </button>
            </div>
            <p data-part="description" id={descId} className="m-0 break-words text-body text-text-muted">
              {desc}
            </p>
            <div data-part="field" className="flex min-w-0 flex-col gap-1">
              <label data-part="label" htmlFor={controlId} className="flex min-w-0 items-baseline gap-1 text-caption font-medium text-text-heading">
                <span className="min-w-0 break-words">{t('recipient')}</span>
              </label>
              <input
                ref={controlRef}
                id={controlId}
                data-part="control"
                type="email"
                value={recipient}
                disabled={loading}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => setRecipient(event.target.value)}
                className={CONTROL}
              />
              <p data-part="error" id={errorId} role={error ? 'alert' : undefined} hidden={!error} className="m-0 block w-full max-w-full break-words text-caption text-error">
                {error}
              </p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-[var(--space-2)]">
              <button type="button" data-part="cancel" disabled={loading} onClick={close} className={ACTION}>
                <span className="whitespace-nowrap">{t('cancel')}</span>
              </button>
              <button type="button" data-part="send" disabled={loading} aria-busy={loading || undefined} onClick={send} className={PRIMARY}>
                <span className="whitespace-nowrap">{loading ? t('loading') : t('send')}</span>
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
});
