/** Play registry for DocumentBrowser covering query, states, rail and geometry checks. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchorPx, anchored, motionSettled, revealed } from '../core/_kit/visual';
import { defaultMessage } from '../messages';
import { issued, opened, reset } from './DocumentBrowser.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the browser root element.
 * @param c - Play context containing the canvas element.
 * @returns Root element, or null when absent.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-ui="document-browser"]') as HTMLElement | null;
/**
 * Find one named part in the play canvas.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const partOf = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Read the browser root's data-state attribute.
 * @param c - Play context containing the canvas element.
 * @returns Current data-state value, or an empty string.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Return whether the element exists and is not hidden.
 * @param el - Element to inspect, or null.
 * @returns True when the element is shown.
 */
const shown = (el: HTMLElement | null) => el !== null && !el.hasAttribute('hidden');
/**
 * Read trimmed text content from the element.
 * @param el - Element to read, or null.
 * @returns Trimmed text content.
 */
const text = (el: HTMLElement | null) => (el?.textContent ?? '').trim();
/**
 * Return whether the frame is at narrow width, matching the component's own check.
 * @param c - Play context containing the canvas element.
 * @returns True below the 640px narrow breakpoint.
 */
const narrow = (c: Ctx) => c.canvasElement.ownerDocument.documentElement.clientWidth < 640;
/**
 * Return whether the element has a visible box and is not hidden.
 * @param el - Element to inspect, or null.
 * @returns True when the element is visible on screen.
 */
const visible = (el: HTMLElement | null) => {
  if (!el || el.closest('[hidden]')) return false;
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
};
/**
 * Resolve a document-browser message from the catalogue.
 * @param key - Message key.
 * @param params - Optional interpolation parameters.
 * @returns Resolved message string.
 */
const say = (key: string, params?: Record<string, string | number>) => defaultMessage('document-browser', key, params);
/**
 * Find the browser pane element.
 * @param c - Play context containing the canvas element.
 * @returns Pane element.
 */
const pane = (c: Ctx) => partOf(c, 'pane') as HTMLElement;
/**
 * Find a named part scoped inside the pane.
 * @param c - Play context containing the canvas element.
 * @param name - Value of the data-part attribute to find.
 * @returns Matching element, or null when absent.
 */
const panePart = (c: Ctx, name: string) => pane(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * List the document items rendered in the pane.
 * @param c - Play context containing the canvas element.
 * @returns Document item elements.
 */
const docItems = (c: Ctx) => Array.from(pane(c).querySelectorAll<HTMLElement>('[data-part="doc-item"]'));
/**
 * List the document rows rendered in the pane.
 * @param c - Play context containing the canvas element.
 * @returns List row elements.
 */
const docRows = (c: Ctx) => Array.from(pane(c).querySelectorAll<HTMLElement>('li[data-part="item"]'));
/**
 * List control parts inside a scope.
 * @param scope - Element subtree to search.
 * @returns Control elements.
 */
const controlsIn = (scope: HTMLElement) => Array.from(scope.querySelectorAll<HTMLElement>('[data-part="control"]'));
/**
 * Find the composed sidebar rail element.
 * @param c - Play context containing the canvas element.
 * @returns Rail element, or null when absent.
 */
const rail = (c: Ctx) => c.canvasElement.querySelector('[data-ui="sidebar-menu"]') as HTMLElement | null;
/**
 * List all row elements rendered in the rail.
 * @param c - Play context containing the canvas element.
 * @returns Rail row elements.
 */
const railRows = (c: Ctx) => Array.from(rail(c)?.querySelectorAll<HTMLElement>('li[data-part="item"]') ?? []);
/**
 * List rail rows that are not hidden.
 * @param c - Play context containing the canvas element.
 * @returns Visible rail row elements.
 */
const railVisible = (c: Ctx) => railRows(c).filter((row) => !row.closest('[hidden]'));
/**
 * Find a visible rail row by its label text.
 * @param c - Play context containing the canvas element.
 * @param label - Label text to match.
 * @returns Matching row element, or null when absent.
 */
const railRowNamed = (c: Ctx, label: string) => railVisible(c).find((row) => text(row.querySelector<HTMLElement>('[data-part="label"]')) === label) ?? null;
/**
 * Find a rail row's trigger or link control.
 * @param row - Rail row element, or null.
 * @returns Control element, or null when absent.
 */
const railControl = (row: HTMLElement | null) => (row?.querySelector('[data-part="trigger"], [data-part="link"]') as HTMLElement | null);
/**
 * Find the composed breadcrumb navigation element.
 * @param c - Play context containing the canvas element.
 * @returns Breadcrumb nav element, or null when absent.
 */
const crumbNav = (c: Ctx) => c.canvasElement.querySelector('[data-ui="breadcrumb"]') as HTMLElement | null;
/**
 * Read the breadcrumb path as slash-joined visible labels.
 * @param c - Play context containing the canvas element.
 * @returns Joined path text.
 */
const pathText = (c: Ctx) =>
  Array.from(crumbNav(c)?.querySelectorAll('[data-part="item"] [data-part="label"]') ?? [])
    .map((el) => el.textContent?.trim() ?? '')
    .join(' / ');
/**
 * Wait until the pane renders the expected number of document items.
 * @param c - Play context containing the canvas element.
 * @param expected - Expected document item count.
 * @returns Resolves when the action completes.
 */
const settled = async (c: Ctx, expected: number) => {
  await waitFor(() => expect(docItems(c).length, 'the pane settles on the folder it was pointed at').toBe(expected));
};
/**
 * List every interactive element visible on screen in the browser.
 * @param c - Play context containing the canvas element.
 * @returns Visible interactive elements.
 */
const onScreen = (c: Ctx) =>
  Array.from(c.canvasElement.querySelectorAll<HTMLElement>('button, a, input')).filter((el) => {
    if (el.closest('[hidden]')) return false;
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0;
  });
/**
 * Compute how many document rows fit in a 900px frame at the row height.
 * @param rowHeight - Measured row height in pixels.
 * @returns Rows per frame count.
 */
const rowsPerFrame = (rowHeight: number) => Math.floor(900 / rowHeight);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: §40's tree, the pane's first folder, and its documents as DENSE ROWS. */
  Default: async (ctx) => {
    // No reset here: the mount fetch IS the query under test.
    await settled(ctx, 3);
    await motionSettled(ctx);
    await expect(stateOf(ctx), 'a browser that has settled is not loading').not.toContain('loading');
    await expect(shown(panePart(ctx, 'empty')), 'a folder with documents is not empty').toBe(false);
    await expect(shown(panePart(ctx, 'error')), 'a browser that has not failed carries no error').toBe(false);
    // The pane is a query: the folder travels in filters, no client filtering.
    const query = issued.at(-1);
    await expect(query?.filters[0].field, 'the folder is a filter of the query').toBe('folder');
    await expect(query?.filters[0].value, 'the filter names the folder the pane is showing').toBe('f-contracts');
    // Density: one row per document on the shared row height, not a tile.
    const row = docRows(ctx)[0];
    const rowHeight = row.getBoundingClientRect().height;
    anchored(rowHeight, 'component.nav.row-height', 1, { ...ctx, label: 'the document row height' });
    await expect(
      rowsPerFrame(rowHeight),
      'a 900 px frame holds more documents than the tile grid it replaced',
    ).toBeGreaterThan(rowsPerFrame(anchorPx({ ...ctx }, 'component.browser.tile-size')));
    // One line carries what a reader needs: the name and the kind, in the same row.
    await expect(text(row), 'the row states the name and the kind on one line').toContain('MSA — Northwind');
    await expect(text(row), 'and the kind it is').toContain('contract');
    // Interaction: a full-width row reads as clickable before the click.
    await expect(docItems(ctx)[0].className, 'the row carries a hover signal').toContain('hover:bg-surface-hover');
    const list = docRows(ctx)[0].parentElement as HTMLElement;
    await expect(
      ctx.canvasElement.ownerDocument.defaultView!.getComputedStyle(list).display,
      'the pane lays its documents out as a list',
    ).toBe('flex');
    // focus.entry: the pane's first doc-item.
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'focus enters at the pane first doc-item').toBe(docItems(ctx)[0]));
    // The path is the pane header using §32 breadcrumb, not a chip row.
    await expect(pathText(ctx), 'the pane states the folder path it is showing').toContain('Contracts');
    await expect(shown(partOf(ctx, 'folders-trigger')), 'the tree is a rail above the breakpoint and a drawer below it').toBe(narrow(ctx));
    // The rail is §40: two roots, its own row height, nothing re-drawn.
    await expect(railVisible(ctx).length, 'the rail lists the tree the page handed over').toBe(2);
    await expect(rail(ctx)!.tagName.toLowerCase(), 'the rail is §40 its own navigation landmark').toBe('nav');
    // a11y: rail and breadcrumb are two named navigation landmarks.
    const navs = Array.from(ctx.canvasElement.querySelectorAll<HTMLElement>('nav'));
    await expect(new Set(navs.map((nav) => nav.getAttribute('aria-label'))).size, 'the navigation landmarks are named apart').toBe(navs.length);
    // a11y: role `region`, named from the pane header's title text.
    const regions = ctx.canvasElement.querySelectorAll<HTMLElement>('[role="region"]');
    await expect(regions.length, 'the browser is exactly one region').toBe(1);
    await expect(regions[0].getAttribute('aria-label'), 'the region is named from the pane header path').toBe(pathText(ctx));
    // target: minW / minH 44 -- on everything a finger can hit, not only on the rows.
    const undersized = onScreen(ctx).filter((el) => {
      const box = el.getBoundingClientRect();
      return box.width < 44 || box.height < 44;
    });
    await expect(undersized.map((el) => `${el.tagName}[${el.getAttribute('data-part')}]`), 'no target is under 44x44').toEqual([]);
    // No horizontal overflow: 320 is a frame, not a crop.
    const view = ctx.canvasElement.ownerDocument.documentElement;
    anchored(view.scrollWidth, view.clientWidth, 0, { ...ctx, label: 'the component never runs off the frame' });
  },

  /** Loading: the pane's skeleton reserves the rows it will draw. */
  Loading: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'the in-flight pane is loading').toContain('loading'));
    await expect(
      pane(ctx).querySelectorAll('[data-part="skeleton"]').length,
      'the skeleton reserves the rows it will draw',
    ).toBe(4);
    await expect(docItems(ctx).length, 'no row of a previous folder is left standing').toBe(0);
    const skeleton = panePart(ctx, 'skeleton') as HTMLElement;
    anchored(skeleton.getBoundingClientRect().height, 'component.nav.row-height', 1, { ...ctx, label: 'the reserved row height' });
  },

  /** Empty: §19 inside the pane, and the Clear-filters action only exists when a filter does. */
  Empty: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a folder with no documents is empty').toContain('empty'));
    await expect(shown(panePart(ctx, 'empty')), 'the empty body is in the frame').toBe(true);
    await expect(text(panePart(ctx, 'empty')), 'the empty message comes from the catalogue').toBe(say('empty'));
    await expect(docItems(ctx).length, 'an empty pane draws no rows').toBe(0);
    await expect(pathText(ctx), 'the pane still names the folder it is showing').toContain('Contracts');
    // The tree stays usable while the pane has nothing to show.
    await expect(railVisible(ctx).length, 'the tree is untouched by the pane result').toBe(2);
    // focus.entry: the shown folder row, or the drawer control where it is off-screen.
    const row = railControl(railRowNamed(ctx, 'Contracts'));
    const want = visible(row) ? row : partOf(ctx, 'folders-trigger');
    await waitFor(() => expect(ctx.canvasElement.ownerDocument.activeElement, 'an empty pane hands focus to the rail row, or to the drawer control where that row is off the screen').toBe(want));
  },

  /** Error: §20 in the pane while the tree stays usable. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a failed fetch is the error state').toContain('error'));
    await expect(text(panePart(ctx, 'error')), 'the pane states the failure').toContain(say('error'));
    const live = rootOf(ctx)?.querySelector<HTMLElement>('span[role="status"][aria-live="polite"]') ?? null;
    await expect(text(live), 'the failure is announced to assistive tech too').toContain(say('error'));
    await expect(railVisible(ctx).length, 'the tree stays usable through the failure').toBe(2);
    const retry = controlsIn(panePart(ctx, 'error') as HTMLElement).find((el) => text(el) === say('retry')) ?? null;
    await expect(shown(retry), 'the failure offers Retry beside its message').toBe(true);
    const before = issued.length;
    await userEvent.click(retry!);
    await waitFor(() => expect(issued.length, 'Retry re-issues the pane query').toBeGreaterThan(before));
  },

  /** Selected: the row the reader opened is announced and focusable. */
  Selected: async (ctx) => {
    reset();
    await settled(ctx, 3);
    const tile = docItems(ctx)[0];
    await expect(tile.getAttribute('aria-current'), 'nothing is selected before the act').toBeNull();
    const rest = getComputedStyle(tile).backgroundColor;
    await userEvent.click(tile);
    await waitFor(() => expect(stateOf(ctx), 'the pane has a selection').toContain('selected'));
    await expect(tile.getAttribute('aria-current'), 'the opened row announces itself').toBe('true');
    await waitFor(() => expect(getComputedStyle(tile).backgroundColor, 'the opened row is filled, not left transparent').not.toBe(rest));
    await expect(getComputedStyle(tile).backgroundColor, 'the fill is a real colour, not the transparent default').not.toBe('rgba(0, 0, 0, 0)');
    await expect(opened.at(-1)?.label, 'the page was asked to open the document').toBe('MSA — Northwind');
    await expect(opened.at(-1)?.href, 'the record carries the document href').toBe('/docs/d1');
    await expect(tile.tabIndex, 'a doc-item is focusable').toBe(0);
    await expect(tile.tagName, 'a doc-item that opens is a link').toBe('A');
  },

  /** Multiple: each row carries a checkbox, and ticking a box never opens the document. */
  Multiple: async (ctx) => {
    reset();
    await settled(ctx, 3);
    const boxes = Array.from(pane(ctx).querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    await expect(boxes.length, 'each doc-item in multiple mode carries a checkbox').toBe(docItems(ctx).length);
    await expect(
      boxes.map((box) => box.getAttribute('aria-label')),
      'each box is named by the row it belongs to',
    ).toEqual(docItems(ctx).map((row) => text(row.querySelector<HTMLElement>('[data-part="label"]'))));
    const before = opened.length;
    await userEvent.click(boxes[0]);
    await userEvent.click(boxes[1]);
    await waitFor(() => expect(stateOf(ctx), 'ticking boxes is a selection').toContain('selected'));
    await waitFor(() => expect(boxes.filter((box) => box.checked).length, 'a second tick joins the first, never replaces it').toBe(2));
    await expect(opened.length, 'ticking a box opens nothing').toBe(before);
  },

  /** Current: the folder the pane is showing is §40's own current row -- §40's signal, not a second one. */
  Current: async (ctx) => {
    await settled(ctx, 3);
    // Count aria-current inside the rail only; §32 marks its own last crumb.
    const current = Array.from(rail(ctx)!.querySelectorAll<HTMLElement>('[aria-current="page"]'));
    await expect(current.length, 'exactly one rail row is the current one').toBe(1);
    await expect(text(current[0]), 'and it is the folder the pane is showing').toContain('Contracts');
    // §40 marks current with a bar and weight, never a fill.
    const row = current[0].closest<HTMLElement>('li[data-part="item"]')!;
    anchored(parseFloat(getComputedStyle(row).borderInlineStartWidth), 'component-nav-row-current-bar', 1, {
      ...ctx,
      label: 'the current rail row bar',
    });
    await expect(parseFloat(getComputedStyle(current[0]).fontWeight), 'the current row is weighted, not only barred').toBeGreaterThan(400);
    const other = railVisible(ctx).find((candidate) => candidate !== row)!;
    await expect(parseFloat(getComputedStyle(railControl(other)!).fontWeight), 'and the row that is not current is not').toBe(400);
    const fills = new Set(railVisible(ctx).map((r) => getComputedStyle(r).backgroundColor));
    await expect(fills.size, 'no two rows are distinguished by a fill: the rail is one ground').toBe(1);
  },

  /** Expanded: a folder opens and is chosen in ONE act, its children join the rail, Backspace goes up. */
  Expanded: async (ctx) => {
    await settled(ctx, 3);
    const before = railVisible(ctx).length;
    const root = railRowNamed(ctx, 'Contracts')!;
    await userEvent.click(railControl(root)!);
    await waitFor(() => expect(stateOf(ctx), 'an opened folder is the expanded state').toContain('expanded'));
    await expect(railVisible(ctx).length, 'the child folders join the rail').toBeGreaterThan(before);
    // §40's one signal: the branch toggled AND said which folder the reader chose.
    await waitFor(() => expect(pathText(ctx), 'the pane follows the row that was chosen').toContain('Contracts'));
    const child = railRowNamed(ctx, '2026')!;
    await userEvent.click(railControl(child)!);
    await waitFor(() => expect(pathText(ctx), 'the pane follows the child folder').toContain('2026'));
    await settled(ctx, 2);
    // Backspace is the one route up the tree now that `Back` is gone.
    (partOf(ctx, 'pane') as HTMLElement).focus();
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(pathText(ctx), 'Backspace walks one level up').not.toContain('2026'));
    await settled(ctx, 3);
    await userEvent.click(railControl(railRowNamed(ctx, 'Contracts'))!);
    await waitFor(() => expect(stateOf(ctx), 'closing it again is the collapsed state').toContain('collapsed'));
  },

  /** Collapsed: nothing is open until the reader opens it -- §40's start-closed rule. */
  Collapsed: async (ctx) => {
    await settled(ctx, 3);
    await expect(stateOf(ctx), 'a tree nobody has opened is collapsed').toContain('collapsed');
    await expect(stateOf(ctx), 'and it is not also expanded').not.toContain('expanded');
    await expect(railVisible(ctx).length, 'only the top-level folders are listed').toBe(2);
  },

  /** Stale: the folder changed while a fetch was outstanding, so the old rows are gone, not relabelled. */
  Stale: async (ctx) => {
    await settled(ctx, 3);
    const before = issued.length;
    await userEvent.click(railControl(railRowNamed(ctx, 'Invoices'))!);
    await waitFor(() => expect(stateOf(ctx), 'a pane whose folder moved under it is stale').toContain('stale'));
    await expect(docItems(ctx).length, 'the previous folder rows are replaced, never kept').toBe(0);
    await waitFor(() => expect(issued.length, 'the new folder is queried').toBeGreaterThan(before));
    await waitFor(() => expect(docItems(ctx).length, 'and the new folder rows arrive').toBe(1));
    await expect(stateOf(ctx), 'a settled pane is no longer stale').not.toContain('stale');
  },

  /** Filtered: the page's saved view narrows the pane, and Clear filters is the pane's own act. */
  Filtered: async (ctx) => {
    await settled(ctx, 3);
    await expect(stateOf(ctx), 'a pane pointed at a saved view is filtered').toContain('filtered');
    await expect(issued.at(-1)?.filters.length, 'the view travels in the query with the folder').toBe(2);
    const clear = controlsIn(partOf(ctx, 'toolbar') as HTMLElement).find((el) => text(el) === say('clearFilters')) ?? null;
    await expect(shown(clear), 'the pane offers to clear the view').toBe(true);
    await userEvent.click(clear!);
    await waitFor(() => expect(stateOf(ctx), 'clearing the view settles the pane').not.toContain('filtered'));
    await expect(issued.at(-1)?.filters.length, 'the cleared pane queries the folder alone').toBe(1);
  },

  /** Disabled: a document the page may not open renders disabled, never dropped. */
  Disabled: async (ctx) => {
    reset();
    await settled(ctx, 3);
    await expect(stateOf(ctx), 'a folder holding a blocked document says so').toContain('disabled');
    const blocked = docItems(ctx).find((tile) => tile.getAttribute('aria-disabled') === 'true') ?? null;
    await expect(blocked, 'the blocked document is still in the folder').not.toBeNull();
    await expect(text(blocked), 'and it still states what it is').toContain('MSA — Northwind');
    await expect(text(blocked), 'and it states the kind it is').toContain('contract');
    // A disabled document is inert on the keyboard too.
    blocked!.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(opened.length, 'a disabled document is never opened').toBe(0);
  },

  /** Read-only: without an open act the doc-item is plain text and no control opens anything. */
  ReadOnly: async (ctx) => {
    await settled(ctx, 3);
    await expect(stateOf(ctx), 'a browser that cannot open anything is read-only').toContain('read-only');
    await expect(pane(ctx).querySelectorAll('[data-part="doc-item"][href]').length, 'no doc-item is a link').toBe(0);
    await expect(docItems(ctx)[0].tagName, 'a doc-item renders as plain text').toBe('SPAN');
    const before = opened.length;
    await userEvent.click(docItems(ctx)[0]);
    await expect(opened.length, 'there is no control that opens nothing').toBe(before);
  },

  /** Geometry: the row height, the composed rail against the pane, and the glyph in its own slot. */
  Geometry: async (ctx) => {
    await settled(ctx, 3);
    await motionSettled(ctx);
    const rows = docRows(ctx);
    await expect(rows.length, 'one row per document').toBe(3);
    anchored(
      Math.max(...rows.map((el) => el.getBoundingClientRect().height)),
      'component.nav.row-height',
      1,
      { ...ctx, label: 'the tallest row height' },
    );
    // §40 is the rail and the pane sits beside it: neither fills the other's room.
    const root = rootOf(ctx) as HTMLElement;
    const tree = rail(ctx) as HTMLElement;
    anchored(tree.getBoundingClientRect().width, 'component.sidebar.size.expanded', 1, { ...ctx, label: 'the composed rail width' });
    anchored(tree.getBoundingClientRect().height, pane(ctx).getBoundingClientRect().height, 1, {
      ...ctx,
      label: 'the rail against the pane height',
    });
    anchored(
      tree.getBoundingClientRect().width + pane(ctx).getBoundingClientRect().width,
      root.getBoundingClientRect().width,
      12,
      { ...ctx, label: 'the rail and the pane against the root' },
    );
    // The row's own glyph, not the first pane icon (hidden at this width).
    const icon = pane(ctx).querySelector('[data-part="doc-item"] [data-part="icon"]') as SVGElement;
    anchored(icon.getBoundingClientRect().width, 'icon-size-sm', 1, { ...ctx, label: 'the glyph against its own token' });
    await expect(revealed(pane(ctx)).revealed, revealed(pane(ctx)).why).toBe(true);
    await expect(revealed(docItems(ctx)[0]).revealed, revealed(docItems(ctx)[0]).why).toBe(true);
  },
};
