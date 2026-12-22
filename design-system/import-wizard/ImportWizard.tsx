/** Import wizard component for mapping, validating and committing tabular data. */
import {
  forwardRef, useCallback, useEffect, useRef, useState,
  type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MutableRefObject, type ReactNode,
} from 'react';
import { Button } from '../button/Button';
import { useAnchorBox } from '../core/_shared/anchored/useAnchorBox';
import { bodyPortal } from '../core/_shared/anchored/portal';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Icon } from '../icon/Icon';
import { Link } from '../link/Link';
import { Skeleton } from '../skeleton/Skeleton';
import { Stepper } from '../stepper/Stepper';
import type { Emit, Store } from '../core/_kit/core';
import {
  core as wizardCore, canCommit, cellAttrs, previewOf, rowAttrs, summaryText,
  type IWAction, type IWProps, type IWState, type ImportColumn, type ImportMapping, type ImportSource,
  type ValidateRequest, type ValidateResult,
} from '../core/import-wizard/core';
import { useCore } from '../core/_kit/use-store';
import { translatorFor } from '../messages';

export interface ImportWizardProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
  id: string;
  source: ImportSource;
  targetFields: ReadonlyArray<ImportColumn>;
  mapping?: ReadonlyArray<ImportMapping> | null;
  validate: (request: ValidateRequest) => Promise<ValidateResult>;
  previewRows?: number;
  allowPartial?: boolean;
  columns?: ReadonlyArray<ImportColumn>;
  status?: ReadonlyArray<string>;
  onMappingChange?: (mapping: ReadonlyArray<ImportMapping>) => void;
  onCommit?: (payload: { mapping: ReadonlyArray<ImportMapping>; total: number; failing: number }) => void;
  onCancel?: () => void;
  onRetry?: () => void;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] shrink-0 items-center justify-center gap-2 rounded-sm ${FOCUS}`;
const STEPS: ReadonlyArray<'map' | 'preview' | 'commit'> = ['map', 'preview', 'commit'];
/** The preview's box is reserved at the declared height, so the commit bar never moves between steps. */
const RESERVED = 'h-[var(--component-import-preview-height)] min-h-[var(--component-import-preview-height)]';
/** A file slice and a mapping list are unbounded by design: this vertical scroll is the declared exception,
 *  and a declared scroll region is reachable by keyboard rather than by pointer alone. */
const SCROLLS = `${RESERVED} overflow-y-auto overscroll-contain`;

/** Anchor config for the target picker panel. */
const PICKER_ANCHOR = {
  gapToken: '--space-1',
  edgeToken: '--space-2',
  widthToken: '--component-popover-width-max',
  matchTriggerWidth: false,
};

/** Props for the anchored target picker used by one mapping row. */
interface TargetPickerProps {
  panelId: string;
  open: boolean;
  valueLabel: string;
  unmappedLabel: string;
  targets: ReadonlyArray<ImportColumn>;
  onFocus: () => void;
  onActivate: () => void;
  onPick: (target: string | null) => void;
  registerTrigger: (node: HTMLButtonElement | null) => void;
}

/**
 * Render the mapping target trigger and its anchored, portaled picker panel.
 *
 * @param props - Trigger wiring, panel state and pick callbacks.
 * @returns The trigger button and its portaled panel.
 */
function TargetPicker({
  panelId, open, valueLabel, unmappedLabel, targets, onFocus, onActivate, onPick, registerTrigger,
}: TargetPickerProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const box = useAnchorBox(open, triggerRef, panelRef, PICKER_ANCHOR);
  const setTrigger = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    registerTrigger(node);
  };
  return (
    <>
      <Button
        data-part-label=""
        ref={setTrigger}
        variant="outline"
        aria-controls={panelId}
        aria-expanded={open}
        onFocus={onFocus}
        className="w-full justify-between px-2 text-caption sm:w-auto"
        onActivate={onActivate}
      >
        <span data-part="value" title={valueLabel} className="min-w-0 truncate">{valueLabel}</span>
        {/* No data-icon: this row reads value-then-chevron. */}
        <Icon name="chevron-right" data-part="icon" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0" />
      </Button>
      {bodyPortal(
        <div
          ref={panelRef}
          data-part="panel"
          id={panelId}
          hidden={!open}
          style={{
            left: box?.left ?? 0,
            top: box?.top ?? 0,
            maxHeight: box?.maxHeight,
          }}
          className={`pointer-events-auto fixed z-[var(--layer-popover)] flex w-[min(calc(100vw-2*var(--space-2)),var(--component-popover-width-max))] flex-col gap-1 overflow-y-auto rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 shadow-md${open ? ' ds-menu-drop' : ''}`}
        >
          <Button
            data-part-label=""
            variant="ghost"
            className="w-full justify-start px-2 text-caption"
            onActivate={() => onPick(null)}
          >
            <span className="truncate">{unmappedLabel}</span>
          </Button>
          {targets.map((f) => (
            <Button
              key={f.key}
              data-part-label=""
              variant="ghost"
              className="w-full justify-start px-2 text-caption"
              onActivate={() => onPick(f.key)}
            >
              <span className="truncate">{f.required ? `${f.label} *` : f.label}</span>
            </Button>
          ))}
        </div>,
      )}
    </>
  );
}

export const ImportWizard = forwardRef<HTMLElement, ImportWizardProps>(function ImportWizard(
  {
    id, source, targetFields, mapping = null, validate, previewRows = 10, allowPartial = false, columns = [],
    status, onMappingChange, onCommit, onCancel, onRetry, className, ...rest
  },
  ref,
) {
  const t = translatorFor('import-wizard');
  const props: IWProps = {
    id, source, columns, targetFields, mapping, previewRows, allowPartial,
    ...(status === undefined ? {} : { status }),
  };
  const env = { baseId: id, t };

  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((node: HTMLElement | null) => {
    host.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as MutableRefObject<HTMLElement | null>).current = node;
  }, [ref]);

  // Phone form is a card per row (M14), wide form a table; measured, not guessed.
  const [width, setWidth] = useState(0);
  const [breakpoint, setBreakpoint] = useState(640);
  useEffect(() => {
    const read = document.documentElement;
    const px = parseFloat(getComputedStyle(read).getPropertyValue('--breakpoint-sm'));
    if (Number.isFinite(px)) setBreakpoint(px);
  }, []);
  useEffect(() => {
    const el = host.current!;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const narrow = width > 0 && width <= breakpoint;

  const storeRef = useRef<Store<IWProps, IWState, IWAction> | null>(null);
  const validateRef = useRef(validate);
  validateRef.current = validate;
  const handleEmit = (e: Emit) => {
    if (e.name === 'onMappingChange') onMappingChange?.(e.payload as ReadonlyArray<ImportMapping>);
    else if (e.name === 'onCommit') onCommit?.(e.payload as { mapping: ReadonlyArray<ImportMapping>; total: number; failing: number });
    else if (e.name === 'onCancel') onCancel?.();
    else if (e.name === 'onRetry') onRetry?.();
    else {
      // The page owns validation; this component never parses the file or counts rows.
      const { seq, query } = e.payload as { seq: number; query: ValidateRequest };
      const store = storeRef.current!;
      validateRef.current(query).then(
        (result) => store.dispatch({ type: 'validated', seq, result }),
        (err: unknown) => store.dispatch({ type: 'failed', seq, error: err instanceof Error ? err.message : t('error') }),
      );
    }
  };
  const emitRef = useRef<(e: Emit) => void>(handleEmit);
  emitRef.current = handleEmit;
  const store = useCore<IWProps, IWState, IWAction>(wizardCore, props, env, useCallback((e: Emit) => emitRef.current(e), []));
  storeRef.current = store;

  const state = store.get();
  const attrs = store.attrs();
  const states = store.states();
  const result = state.validation.result;
  const preview = previewOf(state, props);
  const loading = states.includes('loading');
  const failed = states.includes('error');
  const committed = states.includes('committed');
  const empty = states.includes('empty') || (result !== null && result.total === 0);
  const enabled = canCommit(state, props);
  // Focus returns to the opener after the picker closes via selection or Escape.
  const triggerRefs = useRef<Map<string, HTMLButtonElement | null>>(new Map());
  const openSource = useRef<string | null>(null);
  useEffect(() => {
    const closed = openSource.current !== null && state.picker === null;
    openSource.current = state.picker;
    if (closed && state.focus !== null) triggerRefs.current.get(state.focus)?.focus();
  }, [state.picker, state.focus]);

  const targetLabel = (key: string | null): string =>
    key === null ? t('unmapped') : targetFields.find((f) => f.key === key)?.label ?? key;

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (!store.key(e.key)) return;
    e.preventDefault();
  };

  const cell = (value: string, error: string | null, label: string, key: number): ReactNode => (
    <span key={key} className="flex min-w-0 flex-col gap-0.5">
      {narrow && <span data-part="cell-header" data-text="wrap" className="text-caption text-text-muted">{label}</span>}
      <span data-part="cell" {...cellAttrs({ value, error })} title={value} className="min-w-0 truncate text-body text-text-body">
        {value}
      </span>
      {error !== null && <span data-part="error" data-text="wrap" className="break-words text-caption text-error">{error}</span>}
    </span>
  );

  const body = (): ReactNode => {
    if (loading) {
      return (
        <div aria-hidden="true" className={`flex flex-col gap-2 ${RESERVED}`}>
          <Skeleton variant="table" />
        </div>
      );
    }
    if (failed) return null;
    if (committed) {
      return (
        <div className={`${RESERVED} flex flex-col gap-3 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-3`}>
          <span className="text-body text-text-body">
            {t('counts', { valid: (result?.total ?? 0) - (result?.failing ?? 0), failing: result?.failing ?? 0 })}
          </span>
          <Link
            data-part-label=""
            inline
            href={source.url}
            aria-label={t('viewRecords')}
            className="self-start text-body"
          >
            {t('viewRecords')}
          </Link>
        </div>
      );
    }
    if (state.step === 'map') {
      return (
        <div data-mapping-list tabIndex={0} className={`flex flex-col gap-2 ${SCROLLS}`}>
          {state.mapping.map((m, mi) => {
            const col = columns.find((c) => c.key === m.source);
            const open = state.picker === m.source;
            const ra = rowAttrs(state, props, env, m.source);
            const rawState = ra['data-state'];
            const bad = typeof rawState === 'string' && rawState.includes('invalid');
            const panelId = `${id}-picker-${m.source}`;
            return (
              <div
                key={m.source}
                data-part="mapping-row"
                {...ra}
                data-text="wrap"
                style={{ '--i': Math.min(mi, 8) } as CSSProperties}
                className={`ds-row-enter relative flex flex-col gap-2 rounded-sm border-[length:var(--border-width-hairline)] ${bad ? 'border-error' : 'border-border-default'} bg-surface-raised p-2 sm:flex-row sm:items-center ${open ? 'ring-[length:var(--focus-ring-width)] ring-focus-ring' : ''}`}
              >
                <div data-part="field" data-text="wrap" className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="break-words text-caption font-medium text-text-heading">{col?.label ?? m.source}</span>
                  <span className="break-words text-caption text-text-muted">
                    {[col?.type, col?.sample].filter((x): x is string => typeof x === 'string' && x !== '').join(' · ')}
                  </span>
                  {bad && <span data-part="error" data-text="wrap" className="break-words text-caption text-error">{ra['aria-description']}</span>}
                </div>
                <TargetPicker
                  panelId={panelId}
                  open={open}
                  valueLabel={targetLabel(m.target)}
                  unmappedLabel={t('unmapped')}
                  targets={targetFields}
                  onFocus={() => store.dispatch({ type: 'focus', source: m.source })}
                  onActivate={() => {
                    store.dispatch({ type: 'focus', source: m.source });
                    store.dispatch({ type: open ? 'closePicker' : 'openPicker' });
                  }}
                  onPick={(target) => store.dispatch({ type: 'bind', source: m.source, target })}
                  registerTrigger={(node) => {
                    if (node) triggerRefs.current.set(m.source, node);
                    else triggerRefs.current.delete(m.source);
                  }}
                />
              </div>
            );
          })}
        </div>
      );
    }
    if (empty) return null;
    return (
      <div tabIndex={0} className={SCROLLS}>
        {narrow ? (
          <div className="flex flex-col gap-2">
            {preview.map((cells, i) => (
              <div key={i} data-part="row" data-text="wrap" style={{ '--i': Math.min(i, 8) } as CSSProperties} className="ds-row-enter flex flex-col gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default p-2">
                {cells.map((c, j) => cell(c.value, c.error, targetFields[j]?.label ?? '', j))}
                {cells.some((c) => c.error !== null) && (
                  <span data-part="badge" className="self-start whitespace-nowrap rounded-sm px-1 text-caption text-error">{t('rowFailed')}</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <table className="w-full table-fixed border-collapse text-caption">
            <thead>
              <tr>
                {targetFields.map((f) => (
                  <th key={f.key} scope="col" data-part="column-header" data-text="wrap" className="border-b-[length:var(--border-width-hairline)] border-border-default p-2 text-start text-caption font-medium text-text-heading">
                    {f.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.map((cells, i) => (
                <tr key={i} data-part="row" style={{ '--i': Math.min(i, 8) } as CSSProperties} className="ds-row-enter">
                  {cells.map((c, j) => (
                    <td key={j} data-part="cell" {...cellAttrs(c)} title={c.value} className="min-w-0 border-b-[length:var(--border-width-hairline)] border-border-default p-2 align-top">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="min-w-0 truncate text-body text-text-body">{c.value}</span>
                        {c.error !== null && <span data-part="error" data-text="wrap" className="break-words text-caption text-error">{c.error}</span>}
                      </span>
                    </td>
                  ))}
                  {cells.some((c) => c.error !== null) && (
                    <td className="border-b-[length:var(--border-width-hairline)] border-border-default p-2 align-top">
                      <span data-part="badge" className="whitespace-nowrap rounded-sm px-1 text-caption text-error">{t('rowFailed')}</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    );
  };

  return (
    <section
      {...rest}
      ref={attach}
      id={id}
      role="form"
      aria-label={source.name}
      data-ui="import-wizard"
      data-part="root"
      {...attrs.root}
      onKeyDown={onKeyDown}
      className={`flex w-full min-w-0 flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-default text-text-body shadow-sm motion-safe:[animation:ds-card-enter_var(--duration-aggressive)_var(--easing-standard)_backwards] ${className ?? ''}`}
    >
      <div data-part="header" {...attrs.header} className="flex min-w-0 flex-wrap items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default p-3">
        <span title={source.name} className="min-w-0 flex-1 truncate text-body font-medium text-text-heading">{source.name}</span>
        <Stepper
          steps={STEPS.map((s, index) => ({
            label: t(s),
            status: index === STEPS.indexOf(state.step) ? 'current' : index < STEPS.indexOf(state.step) ? 'complete' : 'disabled',
          }))}
          currentStep={STEPS.indexOf(state.step)}
        />
        <Button
          data-part-label=""
          variant="ghost"
          className="px-3 text-caption"
          onActivate={() => store.dispatch({ type: 'cancel' })}
        >
          <span className="whitespace-nowrap">{t('cancel')}</span>
        </Button>
      </div>

      <div data-part="body" className="flex min-w-0 flex-col gap-2 p-3">
        {body()}
        {/* Empty file and failure live inside the reserved box, not beside it. */}
        <div data-part="empty" {...attrs.empty} data-text="wrap" hidden={!(empty && state.step !== 'map')} className={`ds-field-enter ${RESERVED} flex items-center justify-center`}>
          <EmptyState title={t('empty')} />
        </div>
        <div
          data-part="error-state"
          {...attrs['error-state']}
          hidden={!failed}
          data-text="wrap"
          className={`ds-field-enter ${RESERVED} flex items-center justify-center`}
        >
          {failed ? (
            <ErrorState
              message={state.validation.error ?? t('error')}
              retryPart="retry"
              onRetry={() => store.dispatch({ type: 'retry' })}
            />
          ) : (
            <Button data-part="retry" onActivate={() => store.dispatch({ type: 'retry' })}>
              {t('retry')}
            </Button>
          )}
        </div>
      </div>

      <div data-part="summary" {...attrs.summary} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1 text-caption text-text-body">
        {!(empty && state.step !== 'map') && <span className="whitespace-nowrap">{summaryText(state, props, env)}</span>}
        {state.dirty.length > 0 && <span className="whitespace-nowrap text-state-dirty">{t('notValidated')}</span>}
      </div>

      <div data-part="footer" role="group" className="flex flex-wrap items-center gap-2 border-t-[length:var(--border-width-hairline)] border-border-default p-3">
        <Button
          data-part-label=""
          variant="outline"
          disabled={state.step !== 'preview'}
          className="px-3 text-caption"
          onActivate={() => store.dispatch({ type: 'back' })}
        >
          <span className="whitespace-nowrap">{t('back')}</span>
        </Button>
        <span className="min-w-0 flex-1" />
        <Button
          data-part-label=""
          variant="outline"
          disabled={state.step !== 'map' || states.includes('invalid')}
          className="px-3 text-caption"
          onActivate={() => store.dispatch({ type: 'next' })}
        >
          <span className="whitespace-nowrap">{t('next')}</span>
        </Button>
        <Button
          data-part="commit"
          {...attrs.commit}
          data-part-label=""
          variant="primary"
          aria-disabled={enabled ? undefined : true}
          className={`px-3 text-caption ${enabled ? '' : 'opacity-[var(--opacity-disabled)]'}`}
          onActivate={() => store.dispatch({ type: 'commit' })}
        >
          <span className="whitespace-nowrap">{t('commit')}</span>
        </Button>
      </div>
    </section>
  );
});
