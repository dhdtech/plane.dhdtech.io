/** Permission matrix component showing one role's access across resources. */
// Rows are permissions, columns resources; narrow screens switch to grouped cards.
import { forwardRef, useCallback, useEffect, useMemo, useRef, type CSSProperties, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import {
  cellAttrs, cellOf, conflictLabels, core, diffOf, keyOf, texts,
  type Grant, type PMAction, type PMProps, type PMState,
} from '../core/permission-matrix/core';
import { Button, type ButtonProps } from '../button/Button';
import { EmptyState } from '../empty-state/EmptyState';
import { InlineAlert } from '../inline-alert/InlineAlert';
import { InputCheckbox, type InputCheckboxProps } from '../input-checkbox/InputCheckbox';
import type { Option, RecordRef } from '../types';
import { keyName, useCore, useEmits, useWidth } from '../core/_kit/react';
import { breakpointValue, useMediaQuery } from '../core/_kit/use-core';
import { translatorFor } from '../messages';

export interface PermissionMatrixProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onToggle' | 'role'> {
  id: string;
  role: RecordRef;
  resources: readonly RecordRef[];
  permissions: readonly Option[];
  grants: readonly Grant[];
  onSave: (diff: readonly { resourceId: string; permission: string; state: string }[]) => Promise<void>;
  /** Binding inputs, never contract props. */
  status?: readonly string[];
  onToggle?: (payload: { resourceId: string; permission: string; state: string }) => void;
  onDiscard?: () => void;
}

const FOCUS = 'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const CONTROL = `inline-flex min-h-[var(--component-matrix-cell-size)] min-w-[var(--component-matrix-cell-size)] items-center justify-center gap-2 whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-3 text-caption font-medium text-text-body shadow-sm transition-[background-color,box-shadow] duration-base ease-standard cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
const PRIMARY = `inline-flex min-h-[var(--component-matrix-cell-size)] min-w-[var(--component-matrix-cell-size)] items-center justify-center gap-2 whitespace-nowrap rounded-md border-[length:var(--border-width-hairline)] border-transparent bg-surface-brand px-4 text-caption font-medium text-text-on-brand shadow-sm disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${FOCUS}`;
/** The axis labels' own cell: the label, or a control, at the matrix's cell height. */
const AXIS_CELL = 'flex min-h-[var(--component-matrix-cell-size)] min-w-0 items-center';

/** The composed parts: the box is §7's InputCheckbox (it carries `mixed` itself) and every control is
 *  §12's Button. */
const CONTROL_PART = { 'data-part': 'control' } as ButtonProps;
const BOX_PART = { 'data-part': 'control', 'data-part-label': '' } as Partial<InputCheckboxProps>;

/** A spaced dash with the word on each side of it travels as one chunk, so a line break can never
 *  strand the dash at either end of the line.
 *  @param text - Text whose spaced dash chunk must stay together.
 *  @returns Text with the dash chunk wrapped in a nowrap span. */
const keepDashInterior = (text: string): ReactNode => {
  const at = text.indexOf('—');
  if (at < 0) return text;
  let before = at;
  while (before > 0 && /\s/.test(text[before - 1])) before -= 1;
  let start = before;
  while (start > 0 && !/\s/.test(text[start - 1])) start -= 1;
  let end = at;
  while (end < text.length && !/\s/.test(text[end])) end += 1;
  // Carry the word after the dash too; ending at the dash leaves the break there.
  let after = end;
  while (after < text.length && /\s/.test(text[after])) after += 1;
  while (after < text.length && !/\s/.test(text[after])) after += 1;
  end = after;
  return (
    <>
      {text.slice(0, start)}
      <span className="whitespace-nowrap">{text.slice(start, end)}</span>
      {text.slice(end)}
    </>
  );
};

/** A real checkbox, never a labelled glyph: the tri-state lives on the control itself. An inherited
 *  grant renders CHECKED and disabled -- the value stays true even though this control is not the place
 *  it is written.
 *  @param props - TriBox props including label, state and change handler.
 * @returns The tri-state checkbox element.
 */
function TriBox({ label, labelledBy, describedBy, visibleLabel, state, disabled, onChange, tabIndex, className }: {
  label: string; labelledBy?: string; describedBy?: string; visibleLabel?: boolean; state: 'checked' | 'unchecked' | 'mixed' | 'inherited'; disabled: boolean;
  onChange: () => void; tabIndex?: number; className?: string;
}) {
  return (
    <InputCheckbox
      {...BOX_PART}
      value={state === 'checked' || state === 'inherited'}
      indeterminate={state === 'mixed'}
      {...(visibleLabel ? { label } : { 'aria-label': label })}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      tabIndex={disabled ? -1 : tabIndex}
      onChange={onChange}
      className={className}
    />
  );
}

export const PermissionMatrix = forwardRef<HTMLDivElement, PermissionMatrixProps>(function PermissionMatrix(
  { id, role, resources, permissions, grants, onSave, status, onToggle, onDiscard, className, ...rest },
  ref,
) {
  const t = translatorFor('permission-matrix');
  const narrow = useMediaQuery(`(width < ${breakpointValue('md', '768px')})`);
  const { ref: widthRef } = useWidth<HTMLDivElement>();
  const props: PMProps = useMemo(() => ({ id, role, resources, permissions, grants, status }), [id, role, resources, permissions, grants, status]);

  const { store, state, attrs, baseId } = useCore(core, props);
  const s = state as PMState;
  const st = store.states();

  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  useEmits(store, {
    onToggle: onToggle as ((p: unknown) => void) | undefined,
    onDiscard: onDiscard as ((p: unknown) => void) | undefined,
  });
  useEffect(() => store.onEmit((e) => {
    if (e.name !== 'onSave') return;
    Promise.resolve(saveRef.current?.(e.payload as readonly { resourceId: string; permission: string; state: string }[]))
      .then(() => store.dispatch({ type: 'saved' } as PMAction), () => store.dispatch({ type: 'saveFailed' } as PMAction));
  }), [store]);

  // A new grants payload while a draft is open is how a conflict arrives.
  const seen = useRef(JSON.stringify(grants));
  useEffect(() => {
    const now = JSON.stringify(grants);
    if (now === seen.current) return;
    const previous = JSON.parse(seen.current) as Grant[];
    seen.current = now;
    store.dispatch({ type: 'grantsChanged', previous } as PMAction);
  }, [grants, store]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref && typeof ref === 'object') (ref as { current: HTMLDivElement | null }).current = node;
  }, [ref]);

  const focusAt = useCallback((permission: string | undefined, resource: string | undefined) => {
    if (!permission || !resource) return;
    const cell = rootRef.current?.querySelector(`[data-cell="${CSS.escape(resource)}|${CSS.escape(permission)}"]`) as HTMLElement | null;
    const input = cell?.querySelector('input') as HTMLElement | null;
    // A locked cell's control is disabled, so the cell itself is the tab stop.
    if (input && !input.hasAttribute('disabled')) input.focus();
    else cell?.focus();
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    // The grid owns keys only when its control has them; conflict buttons keep theirs.
    const target = e.target as Element;
    if (!target.matches('[data-part="cell"], [data-part="cell"] input')) return;
    const name = keyName(e.key);
    if (!name || !store.key(name)) return;
    e.preventDefault();
    const f = store.get().focus;
    focusAt(permissions[f.row]?.value, resources[f.col]?.id);
  };

  const tx = texts(s, props, { baseId, t });
  const locked = status?.includes('read-only') || status?.includes('disabled') || status?.includes('loading');
  const diff = diffOf(grants, s.draft, s.kept);
  const [keepServerLabel, keepMineLabel] = conflictLabels({ baseId, t });
  const toggle = (resourceId: string, permission: string) => store.dispatch({ type: 'toggle', resourceId, permission });
  const cellState = (resourceId: string, permission: string): 'checked' | 'unchecked' | 'mixed' | 'inherited' =>
    cellOf(grants, { ...s.committed, ...s.draft }, resourceId, permission);
  // A frame state replaces the grid body entirely; nothing renders under it.
  const frameGated = st.includes('empty') || st.includes('error') || st.includes('loading');
  // Whether any cell can take the roving tab stop; else the cell itself is the stop.
  const operableExists = !locked && !s.saving
    && permissions.some((o) => resources.some((r) => cellState(r.id, o.value) !== 'inherited'));
  const changes = diff.length === 0
    ? t('noChanges')
    : diff.length === 1 ? t('changeOne', { count: 1 }) : t('changeMany', { count: diff.length });
  // While a conflict holds Save back, the live region says what blocks the write.
  const summary = s.conflicts.length ? t('conflict') : changes;

  // Label track is content-sized; resource tracks share the rest equally via subgrid.
  const axis: CSSProperties = {
    gridTemplateColumns: `max-content repeat(${Math.max(1, resources.length)}, minmax(max-content, 1fr))`,
  };

  const rootAttrs = attrs.root;
  const { role: _gridRole, 'data-frame': _gridFrame, ...mobileRootAttrs } = rootAttrs;

  const mobileGrid = (
    <div
      {...rest}
      {...mobileRootAttrs}
      ref={setRoot}
      data-ui="permission-matrix"
      data-part="root"
      role="group"
      aria-labelledby={`${baseId}-header`}
      aria-readonly={locked ? 'true' : undefined}
      className={['flex w-full min-w-0 flex-col gap-3', className ?? ''].filter(Boolean).join(' ')}
    >
      {!frameGated && resources.map((r) => {
        const colId = `${baseId}-m-col-${r.id}`;
        return (
          <section
            key={r.id}
            data-part="row"
            aria-labelledby={colId}
            className="flex w-full min-w-0 flex-col gap-1 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-2"
          >
            <div id={colId} data-part="column-header" className="flex min-h-[var(--component-matrix-cell-size)] min-w-0 items-center border-b-[length:var(--border-width-hairline)] border-border-default px-1 text-body font-semibold text-text-heading">
              <span className="min-w-0 whitespace-normal break-words">{r.label}</span>
            </div>
            {permissions.map((o) => {
              const a = cellAttrs(s, props, { baseId, t }, r.id, o.value);
              const c = cellState(r.id, o.value);
              const conflicted = s.conflicts.includes(keyOf(r.id, o.value));
              const source = a['data-indicator'] ? String(a['data-indicator']) : undefined;
              const sourceId = `${baseId}-m-source-${r.id}-${o.value}`;
              const cellLocked = !!locked || c === 'inherited' || s.saving;
              return (
                <div
                  key={o.value}
                  data-part="cell"
                  data-cell={`${r.id}|${o.value}`}
                  className="flex min-w-0 flex-col gap-1 border-b-[length:var(--border-width-hairline)] border-border-default px-1 py-1 last:border-b-0"
                >
                  <TriBox
                    label={o.label}
                    visibleLabel
                    describedBy={source ? sourceId : undefined}
                    state={c}
                    disabled={cellLocked}
                    onChange={() => toggle(r.id, o.value)}
                    className={['w-full min-w-0 [&>div]:justify-start', c === 'inherited' ? 'rounded-md outline-1 outline-dashed outline-border-strong' : ''].filter(Boolean).join(' ')}
                  />
                  {source ? (
                    <span id={sourceId} data-part="indicator" className="w-full min-w-0 whitespace-normal break-words px-1 text-caption text-text-muted">{source}</span>
                  ) : null}
                  {conflicted && (
                    <span className="flex w-full min-w-0 flex-wrap items-center gap-2 ds-row-enter">
                      <span className="w-full text-start text-caption text-text-muted">{t('conflict')}</span>
                      <Button {...CONTROL_PART} variant="outline" className={CONTROL} onActivate={() => store.dispatch({ type: 'resolve', key: keyOf(r.id, o.value), pick: 'server' })}>
                        <span data-part="conflict-label" className="whitespace-nowrap">{keepServerLabel}</span>
                      </Button>
                      <Button {...CONTROL_PART} variant="outline" className={CONTROL} onActivate={() => store.dispatch({ type: 'resolve', key: keyOf(r.id, o.value), pick: 'yours' })}>
                        <span data-part="conflict-label" className="whitespace-nowrap">{keepMineLabel}</span>
                      </Button>
                    </span>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );

  return (
    <div ref={widthRef} data-part="root" className="flex w-full min-w-0 flex-col gap-2 ds-suspends">
      <header data-part="header" className="flex w-full flex-wrap items-center gap-2">
        <h2 id={`${baseId}-header`} title={role.label} className="block max-w-full truncate text-heading font-semibold text-text-heading">{tx.header}</h2>
      </header>

      {narrow ? mobileGrid : (
      <div
        {...rest}
        {...attrs.root}
        ref={setRoot}
        data-ui="permission-matrix"
        data-part="root"
        data-scroll-container="grid"
        role="grid"
        aria-labelledby={`${baseId}-header`}
        aria-readonly={locked ? 'true' : undefined}
        onKeyDown={onKeyDown}
        style={axis}
        className={['grid w-full min-w-0 overflow-x-auto', className ?? ''].filter(Boolean).join(' ')}
      >
        {/* A frame state replaces the body so nothing can be edited or saved. */}
        {!frameGated && (<>
        <div role="row" data-part="row" className="sticky top-0 z-[var(--layer-sticky)] col-span-full grid grid-cols-subgrid items-stretch border-b-[length:var(--border-width-hairline)] border-border-default bg-[var(--component-table-header-bg)]">
          {/* The corner is blank; the heading above already names the role. */}
          <div data-part="column-header" role="columnheader" className={`${AXIS_CELL} border-s border-border-default px-2`} />
          {resources.map((r) => (
            <div key={r.id} id={`${baseId}-col-${r.id}`} data-part="column-header" role="columnheader" className="flex min-h-[var(--component-matrix-cell-size)] min-w-[var(--component-matrix-cell-size)] items-center justify-center border-s border-border-default px-2 text-caption font-semibold text-text-heading">
              <span title={r.label} className="block truncate">{r.label}</span>
            </div>
          ))}
        </div>
        {permissions.map((o) => (
          <div key={o.value} data-part="row" role="row" className="col-span-full grid grid-cols-subgrid items-stretch border-b-[length:var(--border-width-hairline)] border-border-default">
            <div id={`${baseId}-row-${o.value}`} data-part="role-cell" role="rowheader" className={`${AXIS_CELL} border-s border-border-default px-2 text-body text-text-body`}>
              <span title={o.label} className="block min-w-0 truncate">{o.label}</span>
            </div>
            {resources.map((r) => {
              const a = cellAttrs(s, props, { baseId, t }, r.id, o.value);
              const c = cellState(r.id, o.value);
              const conflicted = s.conflicts.includes(keyOf(r.id, o.value));
              const focused = permissions[s.focus.row]?.value === o.value && resources[s.focus.col]?.id === r.id;
              // An inherited cell stays disabled and its indicator names its source.
              const source = a['data-indicator'] ? String(a['data-indicator']) : undefined;
              const rowId = `${baseId}-row-${o.value}`;
              const colId = `${baseId}-col-${r.id}`;
              const sourceId = `${baseId}-source-${r.id}-${o.value}`;
              // The cell name joins row header, column header and inherited source.
              const namedBy = [rowId, colId, source ? sourceId : ''].filter(Boolean).join(' ');
              const cellLocked = !!locked || c === 'inherited' || s.saving;
              return (
                <div
                  key={r.id}
                  data-part="cell"
                  {...a}
                  // aria-checked belongs to the checkbox, not the gridcell.
                  aria-checked={undefined}
                  data-cell={`${r.id}|${o.value}`}
                  // When nothing inside can focus, the cell is the grid's tab stop.
                  tabIndex={!operableExists && focused ? 0 : -1}
                  aria-labelledby={operableExists ? undefined : namedBy}
                  className={['group flex min-h-[var(--component-matrix-cell-size)] min-w-[var(--component-matrix-cell-size)] flex-wrap items-center justify-center gap-1 border-s border-border-default hover:bg-surface-hover motion-safe:transition-[box-shadow] motion-safe:duration-base motion-safe:ease-standard motion-safe:hover:shadow-[inset_0_0_0_var(--border-width-thin)_var(--color-surface-brand)]', FOCUS].join(' ')}
                >
                  {/* Control keeps its 44px box; inherited shows a dashed outline. */}
                  <TriBox
                    className={[
                      'w-[var(--component-matrix-cell-size)] shrink-0 motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard motion-safe:active:scale-[var(--motion-press-scale)] [&>div]:justify-center [&>div]:gap-0',
                      c === 'inherited' ? 'rounded-md outline-1 outline-dashed outline-border-strong' : '',
                    ].filter(Boolean).join(' ')}
                    label={o.label}
                    labelledBy={namedBy}
                    state={c}
                    tabIndex={operableExists && focused && !cellLocked ? 0 : -1}
                    disabled={cellLocked}
                    onChange={() => toggle(r.id, o.value)}
                  />
                  {source ? (
                    <span id={sourceId} data-part="indicator" className="w-full min-w-0 text-center text-caption text-text-muted">{source}</span>
                  ) : null}
                  {/* Another session moved this grant; the reader picks the value. */}
                  {conflicted && (
                    <span className="flex w-full flex-wrap items-center justify-center gap-2 ds-row-enter">
                      <span className="w-full text-center text-caption text-text-muted">{t('conflict')}</span>
                      <Button {...CONTROL_PART} variant="outline" className={CONTROL} onActivate={() => store.dispatch({ type: 'resolve', key: keyOf(r.id, o.value), pick: 'server' })}>
                        <span data-part="conflict-label" className="whitespace-nowrap">{keepServerLabel}</span>
                      </Button>
                      <Button {...CONTROL_PART} variant="outline" className={CONTROL} onActivate={() => store.dispatch({ type: 'resolve', key: keyOf(r.id, o.value), pick: 'yours' })}>
                        <span data-part="conflict-label" className="whitespace-nowrap">{keepMineLabel}</span>
                      </Button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        </>)}
      </div>
      )}

      {/* State frames sit in the grid's slot so the footer never shifts. */}
      <div {...attrs.empty} data-part="empty" data-text="wrap" hidden={!st.includes('empty')} className="w-full py-4 ds-total-roll">
        {/* Body text uses text-text-body so opacity breathing keeps 4.5:1 contrast. */}
        <EmptyState icon="shield" description={t('empty')} className="[&_[data-part=body]]:text-text-body" />
      </div>
      <div {...attrs.error} data-part="error" data-text="wrap" hidden={!st.includes('error')} className="w-full py-4 ds-total-roll">
        <InlineAlert tone="error" description={t('error')} />
      </div>
      <div {...attrs.skeleton} data-part="skeleton" hidden={!st.includes('loading')} className="w-full">
        {/* Several reserved rows keep the page from shifting when grants arrive. */}
        {[0, 1, 2].map((i) => (
          <div key={i} className="ds-row-enter" style={{ '--i': i } as React.CSSProperties}>
            <div className="mt-1 h-[var(--component-matrix-cell-size)] w-full ds-pulse rounded-md bg-surface-hover motion-reduce:animate-none" />
          </div>
        ))}
      </div>

      <footer {...attrs.footer} data-part="footer" className={['relative flex w-full flex-wrap items-center justify-between gap-2 [clip-path:inset(0)] border-t-[length:var(--border-width-hairline)] border-border-default pt-2', ].filter(Boolean).join(' ')}>
        {/* An in-flight save shows an indeterminate sweep along the footer rule. */}
        {s.saving ? (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-surface-brand motion-safe:[animation:ds-track-sheen_var(--duration-aggressive)_linear_infinite]" />
        ) : null}
        {/* The count announces pending changes and carries no data-part. */}
        <span aria-live="polite" data-text="wrap" className="min-w-0 text-caption text-text-body">
          <span key={summary} className="inline-block max-w-full ds-digit-roll">{keepDashInterior(summary)}</span>
        </span>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Button {...CONTROL_PART} variant="outline" className={CONTROL} disabled={!diff.length || s.saving || !!s.conflicts.length || !!locked} onActivate={() => store.dispatch({ type: 'discard' })}>
            {t('discard')}
          </Button>
          <Button
            {...CONTROL_PART}
            variant="primary"
            className={PRIMARY}
            // loading carries aria-busy and the running indicator on this primitive.
            loading={s.saving}
            disabled={!diff.length || s.saving || !!s.conflicts.length || !!locked}
            onActivate={() => store.dispatch({ type: 'save' })}
          >
            {t('save')}
          </Button>
        </div>
      </footer>
    </div>
  );
});
