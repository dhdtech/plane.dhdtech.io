/**
 * §76 -- the statement is the page's, the runner is the page's, and the answer is a state of this
 * component: a failure renders inside the result region, where the rows would have been, never as a toast.
 * The rules live in the core (core/query-editor/core.ts); this file is the React binding.
 *
 * The statement surface is the library's `code-editor`, and the result set is the library's `paginated-table`
 * in local mode. This component owns what is left: the language SELECTION and the row CAP and the result
 * frame's own caption, which is where the two composed components are joined.
 */
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from 'react';
import { Button } from '../button/Button';
import { CodeEditor } from '../code-editor/CodeEditor';
import { Divider } from '../divider/Divider';
import { EmptyState } from '../empty-state/EmptyState';
import { ErrorState } from '../error-state/ErrorState';
import { Label } from '../label/Label';
import { PaginatedTable } from '../paginated-table/PaginatedTable';
import { Skeleton } from '../skeleton/Skeleton';
import type { Emit } from '../core/_kit/core';
import { useCore, useMediaQuery } from '../core/_kit/use-core';
import { translatorFor } from '../messages';
import type { Column, PageResult, QueryResult } from '../types';
import { core, guarded, truncated, toCodeLanguage, type QEAction, type QEProps, type QEState, type QueryRequest } from '../core/query-editor/core';
import { toReactAttrs as dom } from '../core/_kit/attrs';

export interface QueryEditorProps extends Omit<ComponentPropsWithRef<'section'>, 'onChange' | 'onError'> {
  /** The instance key of the persisted draft (`ui:query:draft:<editor id>`). */
  id: string;
  language: string;
  /** The page's own executor. It receives the request and an abort signal, and owns the connection. */
  runner: (request: QueryRequest, signal: AbortSignal) => Promise<QueryResult>;
  destructiveGuard?: boolean;
  maxRows?: number | null;
  readOnly?: boolean;
  /** The connected engine's name, carried on every QueryRequest. */
  engine?: string;
  /** The engine's own destructive classifier. Without one the guard is absent, never emulated. */
  classify?: ((statement: string) => boolean) | null;
  onRun?: (request: QueryRequest) => void;
  onCancel?: () => void;
  onResult?: (result: QueryResult) => void;
  onError?: (error: string) => void;
}

const ROOT = 'flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';
const HEADER = 'flex w-full min-w-0 max-w-full items-center gap-2 text-sm text-text-muted';
const TOOLBAR = 'flex w-full min-w-0 max-w-full flex-wrap items-center gap-2';

/** Every control in the frame is the library's own `outline` button; only the 44px width floor the
 *  primitive does not carry stays with the caller. */
const ACTION = 'min-w-[var(--component-field-height)] cursor-pointer';

/** While the software keyboard is up the run control leaves the flow so it stays reachable above it. */
const BAR_ABOVE_KEYBOARD = 'max-sm:fixed max-sm:inset-x-0 max-sm:z-10 max-sm:bg-surface-default max-sm:p-2';

const REGION =
  'w-full min-w-0 max-w-full overflow-hidden rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised ' +
  'data-[dimmed=true]:border-border-strong motion-safe:transition-[border-color] motion-safe:duration-[var(--duration-base)]';

/** A draft dims the RESULT it is standing in front of, never the chrome around it -- the count stays legible. */
const WHOLE = 'shrink-0 whitespace-nowrap';

/**
 * The narrow frame reads its breakpoint from the token, never from a literal.
 *
 * @returns The max-width media query string.
 */
const narrowQuery = (): string => {
  if (typeof document === 'undefined') return '(max-width: 0px)';
  const declared = getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-sm').trim();
  return `(max-width: ${declared || '0px'})`;
};

/**
 * A stable number for one result SHAPE: a different set of column keys resets the table's column visibility.
 *
 * @param result - Query result to hash, or null.
 * @returns A stable numeric hash of the column keys.
 */
const shapeOf = (result: QueryResult | null): number => {
  if (!result) return 0;
  let hash = 5381;
  for (const column of result.columns) {
    for (let i = 0; i < column.key.length; i += 1) hash = ((hash << 5) + hash + column.key.charCodeAt(i)) | 0;
    hash = (hash * 33 + 124) | 0;
  }
  return hash;
};

/**
 * The row set the table is handed: every row the engine returned, up to the page's cap, zipped onto its keys.
 *
 * @param result - Query result to read.
 * @param maxRows - Row cap, or null for all rows.
 * @returns The capped rows keyed by column key.
 */
const rowsFor = (result: QueryResult | null, maxRows: number | null): Array<Record<string, unknown>> => {
  if (!result) return [];
  const cap = maxRows ?? result.rows.length;
  return result.rows.slice(0, cap).map((row) => Object.fromEntries(result.columns.map((column, i) => [column.key, row[i]])));
};

/**
 * Wrap the capped rows in a single-page result envelope.
 *
 * @param result - Query result to read.
 * @param maxRows - Row cap, or null for all rows.
 * @returns A page result with no next or previous links.
 */
const pageOf = (result: QueryResult | null, maxRows: number | null): PageResult => {
  const results = rowsFor(result, maxRows);
  return { count: results.length, next: null, previous: null, results };
};

/** The table's own skeleton stands in while a run is in flight, so its request is held until the run settles. */
const NEVER: Promise<PageResult> = new Promise(() => {});

export const QueryEditor = forwardRef<HTMLElement, QueryEditorProps>(function QueryEditor(
  {
    id,
    language,
    runner,
    destructiveGuard = false,
    maxRows = null,
    readOnly = false,
    engine,
    classify = null,
    onRun,
    onCancel,
    onResult,
    onError,
    className,
    ...rest
  },
  ref,
) {
  const t = translatorFor('query-editor');
  const props: QEProps = { id, language, destructiveGuard, maxRows, readOnly, engine, classify };
  const runnerRef = useRef(runner);
  runnerRef.current = runner;
  const inflight = useRef<AbortController | null>(null);
  const dispatchRef = useRef<((action: QEAction) => void) | null>(null);
  const runRef = useRef<HTMLButtonElement | null>(null);
  const [settled, setSettled] = useState(0);
  // On-screen keyboard inset; zero when no software keyboard is present.
  const [keyboard, setKeyboard] = useState(0);
  // Copy outcome, kept here and announced through the live region beside the failure.
  const [copyState, setCopyState] = useState<'copied' | 'failed' | null>(null);

  const binding = useCore<QEProps, QEState, QEAction>(core, props, (event: Emit) => {
    if (event.name === '$run') {
      const { seq, request } = event.payload as { seq: number; request: QueryRequest };
      // A new run cancels the one in flight before it starts (§11's rule).
      inflight.current?.abort();
      const controller = new AbortController();
      inflight.current = controller;
      Promise.resolve()
        .then(() => runnerRef.current(request, controller.signal))
        .then((result) => {
          if (!controller.signal.aborted) dispatchRef.current!({ type: 'result', seq, result });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          dispatchRef.current!({ type: 'failed', seq, error: error instanceof Error ? error.message : String(error) });
        });
      return;
    }
    if (event.name === '$abort') {
      inflight.current?.abort();
      return;
    }
    if (event.name === 'onRun') onRun?.(event.payload as QueryRequest);
    if (event.name === 'onCancel') onCancel?.();
    if (event.name === 'onResult') {
      onResult?.(event.payload as QueryResult);
      // The statement that ran is now the saved draft; Unsaved means an unrun edit.
      dispatchRef.current!({ type: 'saved' });
      setSettled((n) => n + 1);
    }
    if (event.name === 'onError') {
      onError?.(event.payload as string);
      setSettled((n) => n + 1);
    }
  });
  dispatchRef.current = binding.dispatch;
  const { attrs, state, env } = binding;

  const narrowKey = useMemo(narrowQuery, []);
  const narrow = useMediaQuery(narrowKey);

  // Capture phase on root stops Mod-Enter before CodeMirror inserts a blank line.
  const rootRef = useRef<HTMLElement | null>(null);
  const pressRef = useRef(binding.press);
  pressRef.current = binding.press;
  const setRoot = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as { current: HTMLElement | null }).current = node;
    },
    [ref],
  );
  useEffect(() => {
    const node = rootRef.current;
    if (!node) return undefined;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
      // Swallow even while running: a second run would abort the first.
      event.preventDefault();
      event.stopPropagation();
      pressRef.current('Mod-Enter');
    };
    node.addEventListener('keydown', onKeyDown, true);
    return () => node.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // focus.return: run control takes focus back after the answer lands.
  useEffect(() => {
    if (settled > 0) runRef.current?.focus();
  }, [settled]);
  useEffect(() => () => inflight.current?.abort(), []);
  useEffect(() => {
    const viewport = typeof window === 'undefined' ? null : window.visualViewport;
    if (!viewport) return undefined;
    const read = () => setKeyboard(Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)));
    viewport.addEventListener('resize', read);
    viewport.addEventListener('scroll', read);
    read();
    return () => {
      viewport.removeEventListener('resize', read);
      viewport.removeEventListener('scroll', read);
    };
  }, []);

  const result = state.last;
  const failure = state.failure;
  const running = state.run.loading;
  const runSeq = state.run.seq;
  const position = result?.errorPosition ?? null;
  const destructive = guarded(state, props);
  const dimmed = attrs['result-set']?.['data-dimmed'] === 'true';

  // Hand over Column objects whole; rebuilding from fields drops the formatter.
  const columns = useMemo<Array<Column>>(
    () => (result ? [...result.columns] : []),
    [result],
  );
  const columnsVersion = useMemo(() => shapeOf(result), [result]);
  // Shape of the last result, kept in flight so the table skeleton has cells.
  const lastColumns = useRef<Array<Column>>([]);
  if (columns.length) lastColumns.current = columns;
  const gridColumns = columns.length ? columns : lastColumns.current;
  const rows = useMemo(() => rowsFor(result, maxRows), [result, maxRows]);
  const showGrid = failure === null && gridColumns.length > 0 && (running || rows.length > 0);
  /** A first run has no shape to skeletonize yet, so the component's own placeholder carries that frame. */
  const showOwnSkeleton = failure === null && running && gridColumns.length === 0;
  /** The empty frame is the one showing exactly when a run has landed with no rows and no failure. */
  const emptyShowing = !running && failure === null && !!result && result.rowCount === 0;

  // Refs let the table fetch read this render's result and row cap.
  const runningRef = useRef(running);
  const resultRef = useRef(result);
  const capRef = useRef(maxRows);
  runningRef.current = running;
  resultRef.current = result;
  capRef.current = maxRows;

  const tableSource = useCallback(
    (): Promise<PageResult> => (runningRef.current ? NEVER : Promise.resolve(pageOf(resultRef.current, capRef.current))),
    [],
  );

  // A new key per run swaps the table frame; columns persist under their storage key.
  const tableKey = `${running ? 'run' : 'done'}:${runSeq}`;

  // Report copy outcome; announce refusal when the Clipboard API is absent.
  const onCopy = () => {
    const clip = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clip?.writeText) {
      setCopyState('failed');
      return;
    }
    clip.writeText(failure ?? '').then(() => setCopyState('copied'), () => setCopyState('failed'));
  };

  const onConfirmingKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Escape' || !state.confirming || event.defaultPrevented) return;
    if (binding.press('Escape')) {
      event.preventDefault();
      runRef.current?.focus();
    }
  };

  return (
    <section
      {...rest}
      ref={setRoot}
      className={[ROOT, 'ds-suspends', className].filter(Boolean).join(' ')}
      data-ui="query-editor"
      data-part="root"
      {...attrs.root}
      onKeyDown={onConfirmingKeyDown}
    >
      <header {...attrs.header} data-part="header" className={HEADER}>
        {/* text: single -- language label in one line; surface shares its name. */}
        <Label bare data-part="language" className="truncate" title={language}>
          {language}
        </Label>
        <span {...(attrs.indicator ?? {})} data-part="indicator" className={`${WHOLE} text-state-dirty ds-flag-pop`} hidden={state.text === state.saved}>
          {t('dirty')}
        </span>
      </header>

      <div {...(attrs.panel ?? {})} data-part="panel" className="flex w-full min-w-0 max-w-full flex-col gap-2">
        <div
          {...(attrs.toolbar ?? {})}
          data-part="toolbar"
          className={[TOOLBAR, keyboard > 0 ? BAR_ABOVE_KEYBOARD : ''].filter(Boolean).join(' ')}
          style={keyboard > 0 ? { bottom: `${keyboard}px` } : undefined}
        >
          {/* One control, two states: Run or Cancel while in flight. */}
          {readOnly ? null : (
            <Button
              variant="outline"
              {...(attrs.control ?? {})}
              ref={runRef}
              data-part="control"
              className={[ACTION, 'motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform', running ? 'ds-run-ring' : ''].filter(Boolean).join(' ')}
              // One control, two actions: it runs, and it cancels the run it started.
              onActivate={() => binding.dispatch({ type: running ? 'cancel' : 'run' })}
            >
              {running ? t('cancel') : state.confirming ? t('confirmDestructive') : t('run')}
            </Button>
          )}
          {/* Confirm can be dismissed by pointer, Escape or Cancel. */}
          {readOnly || !state.confirming ? null : (
            <Button
              variant="outline"
              data-part="control"
              aria-label={t('cancel')}
              className={ACTION}
              onActivate={() => binding.dispatch({ type: 'dismiss' })}
            >
              {t('cancel')}
            </Button>
          )}
          {/* The classification is shown as text, never as a red button alone. */}
          <span {...(attrs.badge ?? {})} data-part="badge" className={`${WHOLE} text-sm text-warning ds-shiver`} hidden={!destructive}>
            {t('destructive')}
          </span>
        </div>

        {/* Code editor mounts the restored draft; mirrors edits via onChange. */}
        <div {...(attrs.code ?? {})} data-part="code" className="w-full min-w-0 max-w-full">
          <CodeEditor
            id={`${env.baseId}-code`}
            language={toCodeLanguage(language)}
            value={state.text}
            readOnly={readOnly}
            ariaLabel={language}
            lineNumbers={!narrow}
            height={narrow ? 'calc(var(--component-code-editor-height) * 0.6)' : 'var(--component-code-editor-height)'}
            onChange={(text) => binding.dispatch({ type: 'type', text })}
          />
        </div>
      </div>

      {/* Result region: rows, or the engine message in place of rows. */}
      <div {...(attrs['result-set'] ?? {})} data-part="result-set" className={REGION}>
        {/* Local paginated table: sorting, paging and card frame included. */}
        {showGrid ? (
          <div data-dimmed={dimmed ? 'true' : undefined} className="w-full min-w-0 data-[dimmed=true]:[filter:opacity(var(--opacity-muted))]">
            <PaginatedTable
              key={tableKey}
              id={`${env.baseId}-result`}
              columns={gridColumns}
              dataSource={tableSource}
              columnsVersion={columnsVersion}
              tableAction="local"
              toolbar={false}
              emptyIcon="table"
              emptyTitle="No rows returned"
              emptyDescription="The query ran and returned no rows."
            />
          </div>
        ) : null}

        {/* §18: library skeleton stands in for a run with no known shape. */}
        {showOwnSkeleton
          ? (
              <div data-part="skeleton" aria-hidden="true" {...(attrs.skeleton ?? {})}>
                <Skeleton variant="table" />
              </div>
            )
          : null}

        {/* Failure frame is composed: shared ErrorState draws message and retry. */}
        <div {...(attrs.error ?? {})} data-part="error" data-text="wrap" hidden={failure === null} className="m-0 block w-full max-w-full p-3 text-sm text-error break-words">
          {failure === null ? null : (
            <ErrorState message={failure} retryPart="error-action" onRetry={() => binding.dispatch({ type: 'run' })} />
          )}
        </div>

        {/* Empty frame is composed: shared EmptyState draws the empty message. */}
        <div data-part="empty" data-text="wrap" hidden={!emptyShowing} className="m-0 block w-full max-w-full p-3 text-sm text-text-muted break-words">
          {emptyShowing ? <EmptyState title={t('empty')} /> : null}
        </div>

        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 p-3" hidden={failure === null}>
          <span data-part="position" className={WHOLE} hidden={position === null}>
            {position ? t('position', { line: position.line, column: position.column }) : ''}
          </span>
          {/* Copy is a sibling of the composed failure frame; controls self-name. */}
          <Button variant="outline" {...(attrs['error-action'] ?? {})} data-part="error-action" aria-label={t('copy')} className={`${ACTION} motion-safe:active:scale-[var(--motion-press-scale)] motion-safe:transition-transform`} onActivate={onCopy}>
            {t('copy')}
          </Button>
          {/* Copy outcome is announced in both directions. */}
          <span role="status" aria-live="polite" className="text-sm text-text-muted">{copyState === 'copied' ? t('copied') : copyState === 'failed' ? t('copyFailed') : ''}</span>
        </div>

        <p {...(attrs.notice ?? {})} data-part="notice" data-text="wrap" hidden={running || failure !== null || !result || !truncated(props, result)} className="m-0 block w-full max-w-full px-3 pb-1 text-sm text-warning break-words">
          {t('truncated', { count: maxRows ?? result?.rows.length ?? 0 })}
        </p>

        <footer {...(attrs.footer ?? {})} data-part="footer" className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 p-2 text-sm text-text-muted">
          <span className={WHOLE}>{!running && result && failure === null ? t('resultCount', { count: result.rowCount }) : ''}</span>
        </footer>
      </div>

      <Divider data-part="separator" />
    </section>
  );
});
