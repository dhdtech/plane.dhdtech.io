/**
 * DocumentBrowser component: tree rail beside a folder-bound content pane.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
// Import each part from its own file: the barrel would couple every component.
import { Badge } from '../badge/Badge';
import { Breadcrumb } from '../breadcrumb/Breadcrumb';
import { Button } from '../button/Button';
import { Divider } from '../divider/Divider';
import { Icon } from '../icon/Icon';
import { InputCheckbox } from '../input-checkbox/InputCheckbox';
import { Link } from '../link/Link';
import { SidebarMenu } from '../sidebar-menu/SidebarMenu';
import { translatorFor } from '../messages';
import type { BreadcrumbItem, NavNode, PageResult, Query, RecordRef } from '../types';

/** §58 -- §40 is the tree; this is the browser that composes it and adds the content pane. */
export interface DocumentBrowserProps extends Omit<HTMLAttributes<HTMLDivElement>, 'id'> {
  /** §40's menu id. It is forwarded verbatim and none of §40's keys are read or written here. */
  treeId: string;
  nodes: Array<NavNode>;
  dataSource: (query: Query, signal?: AbortSignal) => Promise<PageResult>;
  selectionMode?: 'single' | 'multiple';
  onOpenDocument?: (record: RecordRef) => void;
}

type Row = Record<string, unknown>;
type Status = 'idle' | 'loading' | 'success' | 'error';

const NARROW_TOKEN = 'breakpoint.sm';

/**
 * Below `breakpoint.sm` the pane is a list and the tree is a drawer (§40's phone form).
 *
 * @param token - Breakpoint token name.
 * @returns Whether the viewport is below the breakpoint.
 */
function useNarrow(token: string): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const name = token.replace(/^breakpoint\./, '');
    const declared = getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`).trim();
    const mql = window.matchMedia(`(max-width: ${declared || '640px'})`);
    const sync = () => setNarrow(mql.matches);
    sync();
    mql.addEventListener('change', sync);
    return () => mql.removeEventListener('change', sync);
  }, [token]);
  return narrow;
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';
const GLYPH = 'size-[var(--icon-size-sm)] shrink-0';

/** The root's scoped motion: an ambient opacity breath and the press kick, distinct signals. */
const ROOT_MOTION =
  'ds-flag-breathe motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ' +
  'ease-[var(--easing-standard)]';

/** A dense instrument, not a gallery: one row per document at the library's row floor, its name and its
 *  kind on the same line. The card grid reserved `component.browser.tile-size` of height for one glyph
 *  per cell -- three files filled a 270 px frame. The row is the same height every other list in this
 *  library is built on, so a 900 px frame carries a folder's worth of files instead of three. */
const ROW = 'flex min-h-[var(--component-nav-row-height)] w-full min-w-0 items-center gap-2 px-1';

/** The `Icon` ELEMENT, never a component that renders one: §1's Button splits its children with
 *  `isIconElement`, which reads `data-icon` off the element's OWN props, and a wrapper component carries
 *  none -- so every glyph here landed in the button's `label` slot instead of its `icon` slot and the
 *  row's content started inside its own text run, 45.6px into a 16px inset. `chevron-left` is directional
 *  and mirrors under RTL with the rest of the row.
 *
 *  @param name - Icon name.
 *  @returns The icon element.
 */
const glyph = (name: string) => (
  <Icon name={name} size="sm" data-icon data-part="icon" aria-hidden="true" className={GLYPH} />
);

/** A focus target that is really on the screen: `.focus()` on a node inside `[hidden]` is a silent no-op,
 *  and an entry rule that names a hidden row is an entry rule that never runs.
 *
 *  @param el - Candidate element.
 *  @returns The element when visible, else null.
 */
function onScreen(el: HTMLElement | null | undefined): HTMLElement | null {
  if (!el || el.closest('[hidden]')) return null;
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.height > 0 ? el : null;
}

/**
 * Return a stable row id.
 *
 * @param row - Row data.
 * @param index - Row index fallback.
 * @returns The row id.
 */
const rowId = (row: Row, index: number) => String(row.id ?? index);
/**
 * Return a row's visible label.
 *
 * @param row - Row data.
 * @returns The row label.
 */
const rowLabel = (row: Row) => String(row.label ?? row.name ?? row.title ?? '');
/**
 * Return a row's kind.
 *
 * @param row - Row data.
 * @returns The row kind.
 */
const rowKind = (row: Row) => String(row.kind ?? 'document');
/**
 * Return a row's href when it is a string.
 *
 * @param row - Row data.
 * @returns The row href, or null.
 */
const rowHref = (row: Row) => (typeof row.href === 'string' ? row.href : null);

/** §40 reads `icon` as a key into its OWN closed map, and a node that carries none renders its Dot
 *  fallback. The browser is the host here, so it answers the key: a node with children is a folder and
 *  says so once, recursively. `children` and `href` are forwarded UNTOUCHED -- §40's other two readings
 *  are not reinterpreted, only the presentation key the host owes it is filled.
 *
 *  @param list - Nav nodes to decorate.
 *  @returns Nodes with folder icons filled in.
 */
function withFolderIcon(list: Array<NavNode>): Array<NavNode> {
  return list.map((node) =>
    node.children.length > 0
      ? { ...node, icon: node.icon ?? 'folder', children: withFolderIcon(node.children) }
      : node,
  );
}

export const DocumentBrowser = forwardRef<HTMLDivElement, DocumentBrowserProps>(function DocumentBrowser(
  { treeId, nodes, dataSource, selectionMode = 'single', onOpenDocument, className, onKeyDown, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('document-browser'), []);
  const isNarrow = useNarrow(NARROW_TOKEN);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const live = useRef({ dataSource, onOpenDocument });
  live.current = { dataSource, onOpenDocument };

  const treeNodes = useMemo(() => withFolderIcon(nodes), [nodes]);

  /** The tree's open set is §40's to hold; the browser mirrors it only to state the pane's own
   *  `expanded`/`collapsed` frame, and writes none of §40's keys -- `treeId` is forwarded, never
   *  stored against. */
  const [open, setOpen] = useState<Array<string>>([]);
  const [folder, setFolder] = useState<NavNode | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [rows, setRows] = useState<Array<Row>>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [selected, setSelected] = useState<Array<string>>([]);
  const [fetchedFor, setFetchedFor] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [entered, setEntered] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [viewCleared, setViewCleared] = useState(false);
  /** focus.return: the document last opened and the folder it was opened in. */
  const lastOpened = useRef<{ folder: string; id: string } | null>(null);
  const restoreFocus = useRef(false);

  const nodeById = useCallback(
    (id: string): NavNode | null => {
      const walk = (list: Array<NavNode>): NavNode | null => {
        for (const node of list) {
          if (node.id === id) return node;
          const hit = walk(node.children);
          if (hit) return hit;
        }
        return null;
      };
      return walk(nodes);
    },
    [nodes],
  );

  const parentOf = useCallback(
    (target: NavNode | null): NavNode | null => {
      if (!target) return null;
      const walk = (list: Array<NavNode>, parent: NavNode | null): NavNode | null => {
        for (const node of list) {
          if (node.id === target.id) return parent;
          const hit = walk(node.children, node);
          if (hit) return hit;
        }
        return null;
      };
      return walk(nodes, null);
    },
    [nodes],
  );

  /** The folder the pane is bound to: one that was selected, else the very first folder in the TREE.
   *  Never the open set: a closed tree is a frame of the same tree, and the pane already shows a folder. */
  const firstFolder = useMemo(() => {
    for (const node of nodes) {
      if (node.children.length > 0) return node;
    }
    return null;
  }, [nodes]);

  const boundFolder = folder ?? firstFolder;
  /** At the top of the tree there is no folder above: `Backspace` has nowhere to go and does nothing. */
  const parent = parentOf(boundFolder);

  // The folder travels in the query filters; the client filters nothing itself.
  const folderId = boundFolder?.id ?? '';
  // A folder may point at a saved view; clearing it is the pane's own act.
  const viewHref = viewCleared ? null : boundFolder?.href ?? null;
  useEffect(() => {
    let alive = true;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading');
    // Drop the previous folder's rows at once; never keep and relabel them.
    setRows([]);
    setErrorText(null);
    const query: Query = {
      page: 1,
      pageSize: 50,
      sort: null,
      filters: [
        ...(folderId ? [{ field: 'folder', op: 'eq' as const, value: folderId }] : []),
        ...(viewHref ? [{ field: 'view', op: 'eq' as const, value: viewHref }] : []),
      ],
    };
    live.current
      .dataSource(query, controller.signal)
      .then((result: PageResult) => {
        if (!alive || controller.signal.aborted) return;
        setRows((result.results ?? []) as Array<Row>);
        setFetchedFor(folderId);
        setStatus('success');
        setAnnouncement(String(result.count ?? 0));
      })
      .catch((err: unknown) => {
        if (!alive || controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : t('error');
        setErrorText(message);
        // The live region announces the failure; the error is never silent.
        setAnnouncement(message);
        setStatus('error');
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [folderId, nonce, t, viewHref]);

  // The path the pane shows: the chain from the tree root to the bound folder.
  const trail = useMemo(() => {
    const walk = (list: Array<NavNode>, path: Array<NavNode>): Array<NavNode> | null => {
      for (const node of list) {
        const next = [...path, node];
        if (node.id === folderId) return next;
        const found = walk(node.children, next);
        if (found) return found;
      }
      return null;
    };
    return (folderId ? walk(nodes, []) : null) ?? [];
  }, [folderId, nodes]);

  /** The path is composed, not hand-rolled (§32): the crumb is a link the host resolves, so each level
   *  carries the folder it leads to in its `href` -- the id is the payload, the `#` is not followed. */
  const crumbs = useMemo<Array<BreadcrumbItem>>(
    () => [{ label: t('folders'), href: `#${treeId}` }, ...trail.map((node) => ({ label: node.label, href: `#${node.id}` }))],
    [t, trail, treeId],
  );

  // focus.entry focuses the first doc-item; focus.return restores the last opened doc.
  useEffect(() => {
    // Skip until fetchedFor matches folderId; status may still reflect the old folder.
    if (status !== 'success' || !boundFolder || fetchedFor !== folderId) return;
    // On phone the open drawer owns focus; do not focus pane tiles beneath it.
    if (isNarrow && drawer) return;
    const first = paneRef.current?.querySelector<HTMLElement>('[data-part="doc-item"]');
    // Focus the folder row in §40's rail, or the trigger on phone.
    const folderRow = () => {
      const row = rootRef.current?.querySelector<HTMLElement>(
        `[data-ui="sidebar-menu"] [data-node="${CSS.escape(folderId)}"] [data-part="trigger"], [data-ui="sidebar-menu"] [data-node="${CSS.escape(folderId)}"] [data-part="link"]`,
      );
      return onScreen(row) ?? onScreen(triggerRef.current);
    };
    if (!entered) {
      setEntered(true);
      (onScreen(first) ?? folderRow())?.focus();
      return;
    }
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    const was = lastOpened.current;
    const tile =
      was && was.folder === folderId
        ? paneRef.current?.querySelector<HTMLElement>(`[data-part="doc-item"][data-doc="${CSS.escape(was.id)}"]`)
        : null;
    (onScreen(tile) ?? folderRow())?.focus();
  }, [status, boundFolder, entered, folderId, fetchedFor, isNarrow, drawer]);

  // §40's current row is the bound folder, so the marked row matches the pane.

  const openDoc = useCallback(
    (record: RecordRef) => {
      if (!live.current.onOpenDocument) return;
      live.current.onOpenDocument(record);
      lastOpened.current = { folder: folderId, id: record.id };
      setAnnouncement(record.label);
      // In multiple the checkboxes own selection; opening a row must not collapse it.
      if (selectionMode === 'single') setSelected([record.id]);
    },
    [folderId, selectionMode],
  );

  const selectFolder = useCallback((node: NavNode) => {
    setFolder(node);
    setViewCleared(false);
    setSelected([]);
    setDrawer(false);
    setAnnouncement(node.label);
  }, []);

  /** The tree's activation signal, as §40 reports it: a branch says which folder the reader chose, a
   *  leaf says which document. One handler, because the tree states both on the one signal. */
  const onNodeActivate = useCallback(
    (id: string) => {
      const node = nodeById(id);
      if (!node) return;
      if (node.children.length > 0) {
        selectFolder(node);
        return;
      }
      openDoc({
        id: node.id,
        kind: 'document',
        label: node.label,
        href: node.href ?? null,
        actor: null,
        deadline: null,
        state: null,
        stale: false,
      });
    },
    [nodeById, openDoc, selectFolder],
  );

  /** §32's crumb states its destination in `href` and §32 declares no activation event, so the choice is
   *  resolved once, on the nav the crumb is rendered inside: the capture phase stops the `#` before the
   *  Link's own handler can follow it, and the id is handed to the same state the pane fetches on. */
  const onCrumbClick = (event: ReactMouseEvent<HTMLElement>) => {
    const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-part="item"]');
    const id = anchor?.getAttribute('href')?.replace(/^#/, '') ?? '';
    if (!anchor || !id) return;
    event.preventDefault();
    if (id === treeId) {
      setFolder(null);
      setViewCleared(false);
      setSelected([]);
      return;
    }
    const node = nodeById(id);
    if (node) selectFolder(node);
  };

  const state = [
    status === 'loading' ? 'loading' : null,
    // The folder changed mid-fetch: the pane is stale, never relabelled.
    status === 'loading' && fetchedFor !== '' && fetchedFor !== folderId ? 'stale' : null,
    status === 'success' && rows.length === 0 ? 'empty' : null,
    status === 'error' ? 'error' : null,
    selected.length ? 'selected' : null,
    viewHref !== null ? 'filtered' : null,
    onOpenDocument === undefined ? 'read-only' : null,
    rows.some((row) => row.disabled === true) ? 'disabled' : null,
    boundFolder ? 'current' : null,
    open.length ? 'expanded' : null,
    open.length ? null : 'collapsed',
  ].filter(Boolean) as Array<string>;

  /** §40's own narrow drawer is the browser's drawer: `open` at a narrow frame, `onOpenChange` on every
   *  close path. The browser keeps the trigger that opens it and its focus; §40 owns the layer, the scrim,
   *  the body lock, the focus entry/return and the Escape. */
  const drawerOpen = isNarrow && drawer;

  /** The pane's own Backspace, the one route up the tree now that `Back` is gone. */
  const up = useCallback(() => {
    if (!folderId) return;
    if (!parent) return; // nowhere up: never a silent no-op
    setFolder(parent);
    setSelected([]);
    restoreFocus.current = true;
    setAnnouncement(parent.label);
  }, [folderId, parent]);

  const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Backstop for Escape on the pane; §40 handles it while its drawer has focus.
    if (!drawerOpen || event.key !== 'Escape') return;
    event.stopPropagation();
    setDrawer(false);
  };

  const tile = (row: Row, index: number) => {
    const id = rowId(row, index);
    const label = rowLabel(row);
    const href = rowHref(row);
    const disabled = row.disabled === true;
    // One line in reading order: glyph, name, then kind -- not a 120px glyph box.
    const body = (
      <>
        <span
          data-part="thumbnail"
          className="flex size-[var(--icon-size-lg)] shrink-0 items-center justify-center rounded-sm bg-surface-sunken [&>svg]:size-[var(--icon-size-sm)] ds-check-pop [animation-delay:calc(var(--i)*var(--stagger-step))]"
        >
          {glyph('file')}
        </span>
        <span data-part="label" className="min-w-0 flex-1 truncate text-body text-text-body" title={label}>
          {label}
        </span>
        <Badge
          data-part="badge"
          tone="neutral"
          variant="subtle"
          label={rowKind(row)}
          className="min-h-0! min-w-0! shrink-0 whitespace-nowrap bg-surface-sunken! px-2!"
        />
      </>
    );
    // The opened row fills surface.selected; the flag drives aria-current too.
    const selectedFill = selected.includes(id) ? 'bg-surface-selected' : '';
    return (
      <li
        key={id}
        data-part="item"
        className="flex w-full min-w-0 items-center gap-2 border-b-[length:var(--border-width-hairline)] border-border-default last:border-b-0 ds-link-enter [animation-delay:calc(var(--i)*var(--stagger-step))]"
        style={{ '--i': Math.min(index, 8) } as Record<string, number>}
      >
        {selectionMode === 'multiple' ? (
          <InputCheckbox
            data-part="control"
            // The control's name is the document title, read from data.
            data-part-label=""
            className="shrink-0"
            label={null}
            aria-label={label}
            value={selected.includes(id)}
            onChange={() => setSelected((prev) => (prev.includes(id) ? prev.filter((key) => key !== id) : [...prev, id]))}
          />
        ) : null}
        {onOpenDocument === undefined ? (
          // Without an open act a doc-item is plain text: no link, no dead control.
          <span data-part="doc-item" data-doc={id} aria-current={selected.includes(id) ? 'true' : undefined} className={`${ROW} ${selectedFill}`}>
            {body}
          </span>
        ) : (
          <Link
            data-part="doc-item"
            data-doc={id}
            href={href ?? undefined}
            // Name plus comma, declared composed (rules 1-4, §18).
            aria-label={`${label}, ${rowKind(row)}`}
            data-part-label=""
            aria-disabled={disabled || undefined}
            aria-current={selected.includes(id) ? 'true' : undefined}
            className={`${ROW} rounded-sm ${FOCUS} ${selectedFill} ${disabled ? 'pointer-events-none opacity-[var(--opacity-disabled)]' : 'hover:bg-surface-hover active:bg-surface-pressed'}`}
            onActivate={() => {
              // Disabled gates the keyboard too, not the mouse alone.
              if (disabled) return;
              openDoc({
                id,
                kind: rowKind(row) as RecordRef['kind'],
                label,
                href,
                actor: null,
                deadline: null,
                state: null,
                stale: false,
              });
            }}
            onClick={(event) => {
              if (href) event.preventDefault();
            }}
            onKeyDown={(event) => {
              if (disabled) return;
              if (event.key === ' ') {
                event.preventDefault();
                openDoc({
                  id,
                  kind: rowKind(row) as RecordRef['kind'],
                  label,
                  href,
                  actor: null,
                  deadline: null,
                  state: null,
                  stale: false,
                });
              }
            }}
          >
            {body}
          </Link>
        )}
      </li>
    );
  };

  return (
    <div
      {...rest}
      ref={(node) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
      }}
      id={treeId}
      data-ui="document-browser"
      data-part="root"
      // a11y: role=region, named from the pane's path text.
      role="region"
      aria-label={crumbs.map((crumb) => crumb.label).join(' / ')}
      // a11y: loading is exposed so screen readers are not left waiting silently.
      aria-busy={status === 'loading' || undefined}
      data-state={state.join(' ')}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        onRootKeyDown(event);
      }}
      className={`relative flex w-full gap-2 text-text-body ${ROOT_MOTION} ${isNarrow ? 'flex-col' : 'flex-row'} ${className ?? ''}`}
    >
      {/* §40 IS the rail at both frames; header and footer always render. */}
      <SidebarMenu
        id={treeId}
        nodes={treeNodes}
        aria-label={t('folders')}
        openNodes={open}
        onOpenNodesChange={setOpen}
        currentId={boundFolder?.id ?? null}
        open={drawerOpen}
        onOpenChange={setDrawer}
        onNodeActivate={onNodeActivate}
        // h-auto! lets the flex row size the rail; narrow drawer capped at 100vw.
        className={isNarrow ? 'h-auto! max-w-[100vw]' : 'h-auto! max-w-[var(--component-sidebar-size-expanded)]'}
      />

      {/* The pane uses surface.canvas to separate content from navigation. */}
      <div
        // Re-key on the bound folder so the pane's travel replays.
        key={folderId}
        data-part="pane"
        ref={paneRef}
        aria-busy={status === 'loading' || undefined}
        tabIndex={-1}
        onKeyDown={(event: ReactKeyboardEvent<HTMLDivElement>) => {
          if (event.key === 'Backspace') {
            event.preventDefault();
            up();
          }
        }}
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-md bg-surface-canvas p-2 ds-link-enter"
      >
        <div data-part="toolbar" className="flex flex-wrap items-center gap-3">
          {/* The Folders control opens and closes the drawer, raised above it. */}
          <Button
            data-part="folders-trigger"
            ref={triggerRef}
            variant="ghost"
            hidden={!isNarrow}
            aria-expanded={drawerOpen}
            className={[
              'motion-safe:transition-transform motion-safe:duration-[var(--duration-base)] ease-[var(--easing-standard)] motion-safe:active:scale-[var(--motion-press-scale)]',
              drawerOpen ? 'z-[calc(var(--layer-drawer)+1)]' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onActivate={() => setDrawer((openDrawer) => !openDrawer)}
          >
            {glyph('folder')}
            <span className="whitespace-nowrap">{t('folders')}</span>
          </Button>
          {/* Pane header is §32 Breadcrumb; each crumb leads back except the last. */}
          {/* Muted crumb falls under 4.5 with breathe; text-body clears 9.5:1. */}
          <Breadcrumb
            items={crumbs}
            aria-label={t('path')}
            // Own line below sm: two crumbs at 320@150% overflowed by 2px.
            className="min-w-0 flex-1 [&_[data-part=item][data-variant=muted]]:text-text-body max-sm:basis-full"
            onClickCapture={onCrumbClick}
          />
          {/* Play matches exact text(); Button's textContent is its label. */}
          <Button data-part="control" variant="ghost" hidden={viewHref === null} onActivate={() => setViewCleared(true)}>
            <span className="whitespace-nowrap">{t('clearFilters')}</span>
          </Button>
        </div>
        <Divider data-part="separator" />

        {status === 'loading' || status === 'idle' ? (
          // §18: the skeleton reserves the rows it will draw, at the row's real height.
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} data-part="item" className="flex items-center">
                <div data-part="skeleton" className={[ROW, 'rounded-sm bg-surface-mask ds-pulse'].join(' ')} />
              </li>
            ))}
          </ul>
        ) : null}

        {/* 44px targets owe the 8px gap; gap-0 left doc-items 1px apart. */}
        {status === 'success' && rows.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">{rows.map(tile)}</ul>
        ) : null}

        <div data-part="empty" className="flex w-full flex-col items-center gap-2 p-4 text-center" hidden={status !== 'success' || rows.length > 0}>
          <Icon name="file" size="lg" data-part="icon" aria-hidden="true" className="text-text-muted" />
          <p className="whitespace-normal break-words text-body text-text-heading">{t('empty')}</p>
        </div>

        <div
          data-part="error"
          // a11y: failure is a live region, announced when it appears.
          role={status === 'error' ? 'alert' : undefined}
          className="flex w-full flex-col items-center gap-2 p-4 text-center"
          hidden={status !== 'error'}
        >
          <Icon name="file" size="lg" data-part="icon" aria-hidden="true" className="text-text-muted" />
          {/* data-text mark wrap: two lines at 320@150% are the part working. */}
          <p data-text="wrap" className="whitespace-normal break-words text-body text-text-heading [overflow-wrap:anywhere]">{errorText ?? t('error')}</p>
          {/* Retry sits beside the failure it answers, never in the toolbar. */}
          <Button data-part="control" variant="secondary" onActivate={() => setNonce((n) => n + 1)}>
            <span className="whitespace-nowrap">{t('retry')}</span>
          </Button>
        </div>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
});
