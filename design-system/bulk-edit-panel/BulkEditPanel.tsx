/**
 * Bulk Edit Panel: edit one attribute across a heterogeneous selection with per-row exceptions.
 * Never mutates selection or writes before Apply; dirty values are reviewed by count.
 */
import { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { Button } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { InputDate } from '../input-date/InputDate';
import { InputDatetime } from '../input-datetime/InputDatetime';
import { InputMoney } from '../input-money/InputMoney';
import { InputNumber } from '../input-number/InputNumber';
import { InputSelect } from '../input-select/InputSelect';
import { InputText } from '../input-text/InputText';
import { Label } from '../label/Label';
import { money } from '../core/input-money/core';
import { dateLocale, dayOf, formatDay, timeOf } from '../core/_shared/date/core';
import { translatorFor } from '../messages';
import type { RecordAttribute, RecordRef } from '../types';

export interface BulkEditException { record: RecordRef; error: string }

export interface BulkEditPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onError'> {
  selection: readonly RecordRef[];
  attributes: readonly RecordAttribute[];
  attributeKey?: string;
  apply: (changes: Record<string, unknown>, selection: readonly RecordRef[]) => Promise<readonly BulkEditException[]>;
  onDismiss?: () => void;
  /** Binding input, not a contract prop: the host states the page reports (loading, error, disabled, read-only). */
  status?: readonly string[];
  onApplied?: (exceptions: readonly BulkEditException[]) => void;
  /** The host's currency and locale: an attribute carries a value, never the locale it is read in. */
  currency?: string | null;
  force_locale?: string | null;
}

type Phase = 'idle' | 'saving' | 'committed' | 'partial' | 'error';

/** The panel's own controls are the library's button; the `outline` variant draws the frame, and only
 *  the 44px width floor the primitive does not carry stays with the caller. */
const CONTROL = 'min-w-[var(--component-field-height)] cursor-pointer';
/** The apply control is the library's own `primary` button; only its width floor is a caller's call. */
const PRIMARY = 'min-w-[var(--component-field-height)] cursor-pointer';
/** The field cluster's root is `w-fit`; the panel's column is the width its label already draws. */
const FILL = 'w-full!';

/**
 * Format an attribute value as display text.
 * @param v - Raw attribute value.
 * @returns Display string, or empty when absent.
 */
const shown = (v: unknown): string => (v === null || v === undefined || v === '' ? '' : String(v));
/**
 * Read a numeric attribute's value.
 * @param v - Raw attribute value.
 * @returns Finite number, or null when there is no number to show.
 */
const numeric = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const BulkEditPanel = forwardRef<HTMLDivElement, BulkEditPanelProps>(function BulkEditPanel(
  { selection, attributes, attributeKey, apply, onDismiss, status, onApplied, currency = null, force_locale = null, className, ...rest },
  ref,
) {
  const t = translatorFor('bulk-edit-panel');
  const titleId = `bulk-edit-title-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const host = status ?? [];
  const fields = useMemo(
    () => attributes.filter((a) => a.visible !== false && (attributeKey === undefined || a.key === attributeKey)),
    [attributes, attributeKey],
  );
  const [changes, setChanges] = useState<Record<string, unknown>>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [exceptions, setExceptions] = useState<readonly BulkEditException[]>([]);
  const [succeeded, setSucceeded] = useState(0);
  const appliedRef = useRef(onApplied);
  appliedRef.current = onApplied;
  const rootRef = useRef<HTMLDivElement | null>(null);
  // Forwarded ref and panel ref share one node; focus entry and page both read it.
  const setRoot = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const total = selection.length;
  const empty = total === 0;
  const dirty = Object.keys(changes).length > 0;
  const saving = phase === 'saving';
  const readOnly = host.includes('read-only') || host.includes('disabled') || saving;
  const busy = host.includes('loading');
  const failed = host.includes('error') || phase === 'error';
  // In partial frame offer only retrying failures, never re-applying landed records.
  const showApply = !empty && dirty && phase !== 'committed' && phase !== 'partial' && !host.includes('read-only') && !host.includes('disabled');
  // Setting a value resolves `mixed` for that attribute; the others stay unresolved.
  const mixedFields = fields.some((a) => a.current === 'mixed' && !(a.key in changes));

  const state = [
    busy && 'loading', host.includes('read-only') && 'read-only', host.includes('disabled') && 'disabled',
    empty && 'empty', failed && 'error', saving && 'saving', phase === 'committed' && 'committed',
    phase === 'partial' && 'partial', dirty && 'dirty', mixedFields && 'mixed',
  ].filter(Boolean).join(' ');

  const set = useCallback((key: string, value: unknown) => {
    setChanges((c) => ({ ...c, [key]: value }));
    setPhase('idle');
  }, []);

  const run = useCallback(async (next: Record<string, unknown>, affected: readonly RecordRef[]) => {
    setPhase('saving');
    try {
      const out = await apply(next, affected);
      setSucceeded(Math.max(0, affected.length - out.length));
      setExceptions(out);
      // Every record landed: no draft is left to review, so nothing stays `dirty`.
      if (!out.length) setChanges({});
      setPhase(out.length ? 'partial' : 'committed');
      appliedRef.current?.(out);
    } catch {
      setPhase('error');
    }
  }, [apply]);

  /** The value as the field that owns the attribute shows it: money formats, a picker reads the locale's
   *  day order (and the time for a datetime); the plain types fall back to `shown`. */
  const displayOf = (a: RecordAttribute, v: unknown): string => {
    if (v === null || v === undefined || v === '') return '';
    if (a.type === 'money') return money({ currency, force_locale }).codec.format(numeric(v));
    if (a.type === 'date' || a.type === 'datetime') {
      const day = dayOf(v as string);
      if (!day) return shown(v);
      const text = formatDay(day, dateLocale({ force_locale }));
      const at = a.type === 'datetime' ? timeOf(v as string) : null;
      return at ? `${text} ${at}` : text;
    }
    return shown(v);
  };

  const onApply = () => { void run(changes, selection); };
  /** The retry re-runs `apply` — over the failures only, so the records that already landed are never
   *  written twice, and over the whole selection again after a rejected call. */
  const onRetry = () => {
    if (phase === 'error') void run(changes, selection);
    else if (phase === 'partial' && exceptions.length) void run(changes, exceptions.map((e) => e.record));
    else setPhase('idle');
  };

  // focus.entry (contract): the first editable field, or the panel root when none.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const first = root.querySelector<HTMLElement>('[data-part="field"] [data-part="control"]:not([disabled])');
    (first ?? root).focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!onDismiss) return;
    // A handled Escape already prevented default, so one key never closes twice.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) onDismiss(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  return (
    <div
      {...rest}
      ref={setRoot}
      tabIndex={-1}
      role="region"
      aria-labelledby={titleId}
      data-ui="bulk-edit-panel"
      data-part="root"
      data-state={state || undefined}
      aria-busy={saving ? 'true' : undefined}
      className={['flex w-full min-w-0 flex-col rounded-lg border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised shadow-lg', 'motion-safe:active:animate-[ds-save-pop_var(--duration-slow)_var(--easing-standard)]', className ?? ''].filter(Boolean).join(' ')}
    >
      <header data-part="header" className="flex w-full flex-col gap-2 px-4 pt-4">
        <h2 id={titleId} className="whitespace-nowrap text-heading font-semibold text-text-heading">
          {t('title', { count: total })}
        </h2>
        <div data-part="toolbar" className="flex w-full flex-wrap items-center gap-2">
          <span data-part="count" className="whitespace-nowrap text-caption text-text-muted">{t('affected', { count: total })}</span>
        </div>
      </header>

      <div data-part="body" className="flex w-full min-w-0 flex-col gap-3 px-4 py-4">
        {/* empty is multiplicity one: present always, hidden when empty. */}
        <div data-part="empty" hidden={!empty} className="w-full">
          {/* The composed empty state supplies its parts and the §19 frame. */}
          <EmptyState title={t('empty')} />
        </div>
        <div data-part="error" hidden={!failed} className="w-full">
          <div className="flex w-full flex-col items-center gap-2 py-4 text-center">
            <p role="alert" className="w-full text-body text-text-body">{t('error')}</p>
            {/* A host-reported error belongs to the page; no inert control here. */}
            {!host.includes('error') && (
              <Button variant="outline" data-part="control" className={CONTROL} onActivate={onRetry}>{t('retry')}</Button>
            )}
          </div>
        </div>
        {busy && (
          <div className="flex w-full flex-col gap-2">
            {/* One skeleton bar per field, at field height: no reflow on resolve. */}
            {Array.from({ length: Math.max(1, fields.length) }, (_, i) => (
              <div key={i} data-part="skeleton" aria-hidden="true" style={{ '--i': i } as CSSProperties} className="ds-skeleton-shimmer h-[var(--component-field-height)] w-full rounded-md bg-surface-hover [animation-delay:calc(var(--i)*var(--stagger-step)*3)] [background-image:linear-gradient(90deg,transparent,var(--color-surface-raised),transparent)]" />
            ))}
          </div>
        )}

        {!empty && !busy && !failed && (
          <div className="flex w-full min-w-0 flex-col gap-4">
            {fields.map((a, i) => {
              const mixed = a.current === 'mixed' && !(a.key in changes);
              const value = a.key in changes ? changes[a.key] : (mixed ? '' : a.current);
              const id = `bulk-${a.key}`;
              const described = mixed ? { 'aria-describedby': `${id}-mixed` } : {};
              const picker = a.type === 'date' || a.type === 'datetime';
              return (
                <div key={a.key} data-part="field" data-field={a.key} style={{ '--i': Math.min(i, 8) } as CSSProperties} className="ds-node-enter flex w-full min-w-0 flex-col gap-1">
                  {/* Pickers draw a labelled row; do not name the field twice. */}
                  {!picker && (
                    <Label
                      bare
                      id={`${id}-label`}
                      htmlFor={a.type === 'select' || a.type === 'number' ? undefined : a.type === 'boolean' ? id : `${id}-control`}
                      title={a.label}
                      className="block max-w-full overflow-hidden text-caption font-medium text-text-body [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] cursor-pointer"
                    >
                      {a.label}
                    </Label>
                  )}
                  {mixed && (
                    <span data-part="indicator" id={`${id}-mixed`} className="ds-mixed-pulse block text-caption text-state-dirty">
                      {t('mixed')}
                    </span>
                  )}
                  {/* Each field is the library control for its type; no local box. */}
                  {a.type === 'boolean' ? (
                    <InputCheckbox
                      id={id}
                      className="w-fit!"
                      value={value === true || value === 'true'}
                      disabled={readOnly}
                      aria-label={a.label}
                      {...described}
                      onChange={(next) => set(a.key, next)}
                    />
                  ) : a.type === 'select' ? (
                    <InputSelect
                      id={id}
                      className={FILL}
                      aria-label={a.label}
                      options={a.options ?? null}
                      value={mixed ? null : shown(value) || null}
                      placeholder={mixed ? t('mixed') : a.label}
                      disabled={readOnly}
                      {...described}
                      onChange={(next) => set(a.key, typeof next === 'string' ? next : (next as { value?: string } | null)?.value ?? '')}
                    />
                  ) : a.type === 'money' ? (
                    // Pin ISO affix static: breathe dims text to 1.8:1, under 4.5:1.
                    <InputMoney
                      id={id}
                      className={`${FILL} [&_[data-part=affix]]:animate-none`}
                      value={mixed ? null : numeric(value)}
                      currency={currency}
                      force_locale={force_locale}
                      placeholder={mixed ? t('mixed') : undefined}
                      disabled={readOnly}
                      {...described}
                      onChange={(next) => set(a.key, next)}
                    />
                  ) : a.type === 'number' ? (
                    <InputNumber
                      id={id}
                      className={FILL}
                      aria-labelledby={`${id}-label`}
                      steppers={false}
                      value={mixed ? null : numeric(value)}
                      placeholder={mixed ? t('mixed') : undefined}
                      disabled={readOnly}
                      {...described}
                      onChange={(next) => set(a.key, next)}
                    />
                  ) : a.type === 'date' || a.type === 'datetime' ? (
                    // Pickers size to widest layer; panel column bounds them at 320.
                    <div className="flex w-full min-w-0 flex-col [&>*]:w-full! [&>*]:min-w-0!">
                      {a.type === 'date' ? (
                        <InputDate
                          label={a.label}
                          value={mixed ? null : shown(value) || null}
                          disabled={readOnly}
                          {...described}
                          onChange={(next) => set(a.key, next)}
                        />
                      ) : (
                        <InputDatetime
                          label={a.label}
                          value={mixed ? null : shown(value) || null}
                          disabled={readOnly}
                          {...described}
                          onChange={(next) => set(a.key, next)}
                        />
                      )}
                    </div>
                  ) : (
                    <InputText
                      id={id}
                      className={FILL}
                      value={mixed ? null : shown(value)}
                      placeholder={mixed ? t('mixed') : undefined}
                      disabled={readOnly}
                      {...described}
                      onChange={(next) => set(a.key, next)}
                    />
                  )}
                </div>
              );
            })}

            {/* summary is multiplicity one: in every frame, hidden while empty. */}
            <p
              key={phase}
              data-part="summary"
              role="status"
              hidden={!(dirty || phase === 'partial' || phase === 'committed')}
              className={`ds-save-pop w-full whitespace-nowrap text-caption ${phase === 'partial' ? 'text-state-partial' : phase === 'committed' ? 'text-state-committed' : 'text-state-dirty'}`}
            >
              {phase === 'partial'
                ? t('partial', { succeeded, total: succeeded + exceptions.length })
                : phase === 'committed'
                  ? t('committed', { count: succeeded })
                  : t('affected', { count: total })}
            </p>

            {/* Review strip: old value beside new per change, as a live region. */}
            {fields.filter((a) => a.key in changes).map((a, i) => (
              <div key={a.key} data-part="diff-field" data-field={a.key} role="status" aria-live="polite" style={{ '--i': Math.min(i, 8) } as CSSProperties} className="group ds-list-enter flex w-full flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-card px-3 py-2 text-caption text-text-body">
                <span className="whitespace-nowrap font-medium">{a.label}</span>
                <span data-part="value" title={a.current === 'mixed' ? t('mixed') : displayOf(a, a.current)} className="block max-w-full truncate text-text-muted">
                  {a.current === 'mixed' ? t('mixed') : displayOf(a, a.current)}
                </span>
                <span className="sr-only">→</span>
                <span aria-hidden="true" className="shrink-0 text-diff-changed motion-safe:transition-transform motion-safe:duration-base motion-safe:ease-standard">~</span>
                <span data-part="value" title={displayOf(a, changes[a.key])} className="block max-w-full truncate font-medium">
                  {displayOf(a, changes[a.key])}
                </span>
              </div>
            ))}
          </div>
        )}

        {phase === 'partial' && (
          <div role="alert" className="flex w-full min-w-0 flex-col gap-2 rounded-md bg-surface-alert p-3">
            {exceptions.map((x, i) => (
              <div key={x.record.id} data-part="row" data-record={x.record.id} style={{ '--i': Math.min(i, 8) } as CSSProperties} className="ds-node-enter flex w-full min-w-0 flex-col gap-1">
                <div className="flex w-full min-w-0 items-center gap-2">
                  <span data-part="badge" aria-hidden="true" className="shrink-0 text-state-failed">✕</span>
                  <span title={x.record.label} className="block min-w-0 flex-1 truncate text-body text-text-body">{x.record.label}</span>
                </div>
                <p data-part="message" className="w-full break-words text-caption text-state-failed">{x.error}</p>
              </div>
            ))}
            {/* Retry covers failures alone; whole selection Apply is withdrawn. */}
            <Button variant="outline" data-part="control" className={CONTROL} onActivate={onRetry}>{t('retry')}</Button>
          </div>
        )}

      </div>

      <footer
        data-part="footer"
        className="ds-total-roll flex w-full flex-col-reverse gap-2 border-t-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-4 py-3 pb-[calc(var(--space-3)+env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between"
      >
        {/* A control absent when no handler was wired: never present and inert. */}
        {onDismiss && (
          <Button variant="outline" data-part="control" className={CONTROL} onActivate={onDismiss}>{t('dismiss')}</Button>
        )}
        {/* Busy frame uses primitive loading, keeping the control the same size. */}
        {showApply && (
          <Button
            variant="primary"
            data-part="control"
            className={PRIMARY}
            loading={saving}
            aria-busy={saving ? 'true' : undefined}
            onActivate={onApply}
          >
            {t('apply')}
          </Button>
        )}
      </footer>
    </div>
  );
});
