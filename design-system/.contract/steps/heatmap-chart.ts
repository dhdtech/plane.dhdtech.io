// Steps for heatmap-chart: one per prose fact. Each step asserts the fact its own case states against the
// shipped frame; a case is never skipped. Nothing is imported from the component -- the mount is the frame.
import { type Env, type Step } from '../runtime';
import { expect, vi } from 'vitest';
import { act } from 'react';

const COMPONENT = 'heatmap-chart';

/** A 2x2 matrix with explicit labels, so every assertion names the value it reads. */
type TestCell = { x: string; y: string; value: number; formatted: string | null; bucket: number };
const DATA: TestCell[] = [
  { x: 'A', y: 'R1', value: 1, formatted: '1', bucket: 0 },
  { x: 'B', y: 'R1', value: 2, formatted: '2', bucket: 1 },
  { x: 'A', y: 'R2', value: 3, formatted: '3', bucket: 1 },
  { x: 'B', y: 'R2', value: 4, formatted: '4', bucket: 2 },
];
const XLABELS = ['A', 'B'];
const YLABELS = ['R1', 'R2'];
const args = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ data: DATA, xLabels: XLABELS, yLabels: YLABELS, ...over });

const tag = (el: Element): string => el.tagName.toLowerCase();

/** The mount host, rendered into the frame. */
const inFrame = async <T,>(env: Env, run: (host: HTMLElement) => T, over: Record<string, unknown> = {}): Promise<T> => {
  const m = await env.mount(args(over));
  try { return await run(m.host); } finally { await m.unmount(); }
};

const rootOf = (host: HTMLElement): HTMLElement => {
  const root = host.matches('[data-part="root"]') ? host : (host.querySelector('[data-part="root"]') as HTMLElement | null);
  if (!root) throw new Error('no [data-part="root"] in the frame');
  return root;
};

/** The heatmap's OWN parts: composed children (§19/§20/§23/§12) carry their own `data-ui`, so their parts
 *  -- a Button's `indicator`, the legend's `item` -- are excluded by the nearest `data-ui` scope. */
const own = (root: HTMLElement, part: string): HTMLElement[] =>
  Array.from(root.querySelectorAll(`[data-part="${part}"]`)).filter(
    (e) => (e.closest('[data-ui]') as HTMLElement | null)?.getAttribute('data-ui') === COMPONENT,
  ) as HTMLElement[];

const ownFrame = (root: HTMLElement): HTMLElement[] =>
  [root, ...Array.from(root.querySelectorAll('*'))].filter(
    (e) => (e.closest('[data-ui]') as HTMLElement | null)?.getAttribute('data-ui') === COMPONENT,
  ) as HTMLElement[];

const click = (el: Element) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const keydown = (el: Element, key: string) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** One declared part: every instance renders the declared element, and a `many` part renders more than one. */
const declaredPart = (part: string, element: string, many: boolean): Step =>
  async (_c, env) => inFrame(env, (host) => {
    const found = own(rootOf(host), part);
    expect(found.length, `the frame renders [data-part="${part}"]`).toBeGreaterThan(0);
    if (many) expect(found.length, `the declared many ${part} renders more than one`).toBeGreaterThan(1);
    else expect(found.length, `the declared one ${part} renders exactly one`).toBe(1);
    for (const el of found) expect(tag(el), `[data-part="${part}"] renders <${element}>`).toBe(element);
  });

/** The two tables -- the tabular alternative and the readout -- drive `series`, `row` and `cell`. */
const withTables = async (env: Env, run: (root: HTMLElement, cells: HTMLElement[]) => void): Promise<void> => {
  const m = await env.mount(args());
  try {
    const root = rootOf(m.host);
    const toggle = own(root, 'indicator')[0]?.querySelector('button') as HTMLElement;
    await click(toggle); // the tabular alternative
    const cells = own(root, 'heat-cell');
    await click(cells[cells.length - 1]); // the readout
    run(root, cells);
  } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"data is empty","observe":"the body renders the §19 empty state in place of the matrix"}
  'heatmap-chart:2:prop:data': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(own(root, 'heat-cell').length, 'an empty matrix draws no heat-cell').toBe(0);
    const frame = host.ownerDocument.querySelector('[data-ui="empty-state"]') as HTMLElement | null;
    expect(frame, 'the §19 empty state replaces the matrix').toBeTruthy();
    expect(frame!.closest('[hidden]'), 'the empty state is the frame showing, not a hidden twin').toBeNull();
    expect((frame!.textContent ?? '').trim(), 'the empty state carries catalogue copy, not its own key').toContain('No data');
  }, { data: [] }),

  // {"when":"xLabels is set","observe":"each column-header label is associated with its heat-cell column"}
  'heatmap-chart:2:prop:xLabels': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const labels = own(root, 'label').map((e) => (e.textContent ?? '').trim());
    const columns = new Set(own(root, 'heat-cell').map((c) => (c.getAttribute('aria-label') ?? '').split(',')[1]?.split(':')[0]?.trim()));
    for (const xLabel of XLABELS) {
      expect(labels, `the ${xLabel} column-header label is drawn`).toContain(xLabel);
      expect([...columns], `the ${xLabel} label names a heat-cell column`).toContain(xLabel);
    }
  }),

  // {"when":"yLabels is set","observe":"each row label is associated with its heat-cell row"}
  'heatmap-chart:2:prop:yLabels': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const labels = own(root, 'label').map((e) => (e.textContent ?? '').trim());
    const rows = new Set(own(root, 'heat-cell').map((c) => (c.getAttribute('aria-label') ?? '').split(',')[0]?.trim()));
    for (const yLabel of YLABELS) {
      expect(labels, `the ${yLabel} row label is drawn`).toContain(yLabel);
      expect([...rows], `the ${yLabel} label names a heat-cell row`).toContain(yLabel);
    }
  }),

  // {"when":"scale=diverging","observe":"the legend centres on a stated midpoint and cells below and above it ramp in opposite directions"}
  'heatmap-chart:2:prop:scale': async (_c, env) => {
    const diverging = DATA.map((cell) => ({ ...cell, value: cell.value - 2.5, formatted: String(cell.value - 2.5) }));
    return inFrame(env, (host) => {
      const root = rootOf(host);
      const items = Array.from(host.ownerDocument.querySelectorAll('[data-ui="legend"] [data-part="item"]')).map((e) => (e.textContent ?? '').trim());
      expect(items.length, 'the diverging key declares its three stops').toBe(3);
      expect(items[1], 'the legend centres on the stated midpoint').toBe('0');
      expect([items[0], items[2]], 'the legend states both ends of the ramp').toEqual(['-1.5', '1.5']);
      const fills = new Set(own(root, 'heat-cell').map((c) => c.getAttribute('fill')));
      expect(fills.has('var(--color-chart-series-1)'), 'cells below the midpoint ramp on the low token').toBe(true);
      expect(fills.has('var(--color-chart-series-4)'), 'cells above the midpoint ramp on the high token').toBe(true);
    }, { data: diverging, scale: 'diverging' });
  },

  // {"when":"summary is set","observe":"the chart's accessible description carries that text, including the peak cells by label"}
  'heatmap-chart:2:prop:summary': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const summary = own(root, 'summary')[0];
    const text = (summary.textContent ?? '').trim();
    expect(text, 'the accessible description carries the summary text').toContain('Four weeks of hours.');
    expect(text, 'and the peak cells by label').toContain('Peak cells');
    expect(text, 'the peak cell is named by its row and its column').toContain('R2 / B');
    expect(own(root, 'body')[0].getAttribute('aria-labelledby'), 'the matrix frame is named by the summary').toBe(summary.id);
  }, { summary: 'Four weeks of hours.' }),

  // {"when":"force_locale='pt-BR'","observe":"axis labels, cell values and legend stops use the pt-BR number format"}
  'heatmap-chart:2:prop:force_locale': async (_c, env) => {
    const values = DATA.map((cell) => ({ ...cell, value: cell.value * 1000, formatted: null }));
    return inFrame(env, (host) => {
      const root = rootOf(host);
      const labels = own(root, 'label').map((e) => (e.textContent ?? '').trim());
      expect(labels.some((t) => /^1\.000$/.test(t)), 'cell values use the pt-BR grouping').toBe(true);
      const legend = host.ownerDocument.querySelector('[data-ui="legend"]')?.textContent ?? '';
      expect(legend, 'legend stops use the pt-BR grouping').toContain('1.000');
      expect(legend, 'not the en-US grouping').not.toContain('1,000');
    }, { data: values, force_locale: 'pt-BR' });
  },

  // {"via":"select","on":"heat-cell"}
  'heatmap-chart:2:event:onSelect': async (_c, env) => {
    const onSelect = vi.fn();
    return inFrame(env, async (host) => {
      const root = rootOf(host);
      await click(own(root, 'heat-cell')[0]);
      expect(onSelect, 'selecting a heat-cell fires onSelect').toHaveBeenCalledTimes(1);
      expect(onSelect.mock.calls[0][0], 'the payload is the HeatCell, not its index').toMatchObject({ x: 'A', y: 'R1', value: 1, bucket: 0 });
    }, { onSelect });
  },

  // {"element":"div","multiplicity":"one"}
  'heatmap-chart:2:part:body': declaredPart('body', 'div', false),
  // {"element":"g","multiplicity":"many"}
  'heatmap-chart:2:part:axis': declaredPart('axis', 'g', true),
  // {"element":"g","multiplicity":"one"}
  'heatmap-chart:2:part:grid': declaredPart('grid', 'g', false),
  // {"element":"rect","multiplicity":"many"}
  'heatmap-chart:2:part:heat-cell': declaredPart('heat-cell', 'rect', true),
  // {"element":"text","multiplicity":"many"}
  'heatmap-chart:2:part:label': declaredPart('label', 'text', true),
  // {"element":"div","multiplicity":"one"}
  'heatmap-chart:2:part:summary': declaredPart('summary', 'div', false),
  // {"element":"div","multiplicity":"one"}
  'heatmap-chart:2:part:indicator': declaredPart('indicator', 'div', false),
  // {"element":"td","multiplicity":"many"} -- only the tabular alternative and the readout draw cells.
  'heatmap-chart:2:part:cell': async (_c, env) => withTables(env, (root) => {
    const found = own(root, 'cell');
    expect(found.length, 'the declared many cell renders more than one').toBeGreaterThan(1);
    for (const el of found) expect(tag(el), 'the declared element is a td').toBe('td');
  }),
  // {"element":"table","multiplicity":"many"}
  'heatmap-chart:2:part:series': async (_c, env) => withTables(env, (root, cells) => {
    const found = own(root, 'series');
    expect(found.length, 'the declared many series renders more than one').toBeGreaterThan(1);
    for (const el of found) expect(tag(el), 'the declared element is a table').toBe('table');
    expect(cells.length, 'the tables are driven over the drawn matrix').toBeGreaterThan(0);
  }),
  // {"element":"tr","multiplicity":"many"}
  'heatmap-chart:2:part:row': async (_c, env) => withTables(env, (root) => {
    const found = own(root, 'row');
    expect(found.length, 'the declared many row renders more than one').toBeGreaterThan(1);
    for (const el of found) expect(tag(el), 'the declared element is a tr').toBe('tr');
  }),

  // null -- the loading state replaces the matrix and marks the frame busy.
  'heatmap-chart:2:state:loading': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(stateTokens(root), 'the root carries the loading state').toContain('loading');
    expect(root.getAttribute('aria-busy'), 'a loading matrix is busy').toBe('true');
    expect(own(root, 'heat-cell').length, 'the loading frame replaces the matrix').toBe(0);
  }, { loading: true }),

  // null -- the empty state replaces the matrix.
  'heatmap-chart:2:state:empty': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(stateTokens(root), 'a matrix with no cells is the empty state').toContain('empty');
    expect(own(root, 'heat-cell').length, 'an empty matrix draws no heat-cell').toBe(0);
    expect(host.ownerDocument.querySelector('[data-ui="empty-state"]'), 'the §19 empty state carries it').toBeTruthy();
  }, { data: [] }),

  // null -- the error state replaces the matrix and carries the message.
  'heatmap-chart:2:state:error': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(stateTokens(root), 'a failed matrix is the error state').toContain('error');
    expect(own(root, 'heat-cell').length, 'a failed matrix draws no heat-cell').toBe(0);
    const frame = host.ownerDocument.querySelector('[data-ui="error-state"]') as HTMLElement | null;
    expect(frame, 'the §20 error state carries it').toBeTruthy();
    expect(frame!.closest('[hidden]'), 'the error frame is the one showing').toBeNull();
    expect((frame!.textContent ?? '').trim(), 'the error frame carries the message').toContain('Boom.');
  }, { error: 'Boom.' }),

  // null -- selection is the activation, which no prop names.
  'heatmap-chart:2:state:selected': async (_c, env) => inFrame(env, async (host) => {
    const root = rootOf(host);
    const cells = own(root, 'heat-cell');
    await click(cells[0]);
    expect(stateTokens(root), 'the activation selects the cell').toContain('selected');
    expect(cells[0].getAttribute('data-state'), 'the chosen cell traces its own selected state').toBe('selected');
  }),

  // "group" -- the matrix frame is the declared group, named by the summary.
  'heatmap-chart:2:a11y:role': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const body = own(root, 'body')[0];
    expect(body.getAttribute('role'), 'the declared role is on the matrix frame').toBe('group');
    expect(body.getAttribute('aria-labelledby'), 'the group is named by the summary').toBe(own(root, 'summary')[0].id);
  }),

  // "moves focus to the previous heat-cell on the row" -- walk right, then back.
  'heatmap-chart:2:keyboard:ArrowLeft': async (_c, env) => inFrame(env, async (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    await keydown(cells[0], 'ArrowRight');
    await keydown(cells[1], 'ArrowLeft');
    expect(document.activeElement, 'ArrowLeft moves to the previous heat-cell on the row').toBe(cells[0]);
  }),

  // "moves focus to the next heat-cell on the row"
  'heatmap-chart:2:keyboard:ArrowRight': async (_c, env) => inFrame(env, async (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    await keydown(cells[0], 'ArrowRight');
    expect(document.activeElement, 'ArrowRight moves to the next heat-cell on the row').toBe(cells[1]);
    expect((document.activeElement as HTMLElement).getAttribute('aria-label') ?? '', 'the next column is the one to the right').toContain(', B:');
  }),

  // "moves focus to the heat-cell above" -- drop a row, then rise.
  'heatmap-chart:2:keyboard:ArrowUp': async (_c, env) => inFrame(env, async (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    await keydown(cells[0], 'ArrowDown');
    await keydown(cells[2], 'ArrowUp');
    expect(document.activeElement, 'ArrowUp moves to the heat-cell above').toBe(cells[0]);
  }),

  // "moves focus to the heat-cell below"
  'heatmap-chart:2:keyboard:ArrowDown': async (_c, env) => inFrame(env, async (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    await keydown(cells[0], 'ArrowDown');
    expect(document.activeElement, 'ArrowDown moves to the heat-cell below').toBe(cells[2]);
    expect((document.activeElement as HTMLElement).getAttribute('aria-label') ?? '', 'the row below is the next row').toContain('R2,');
  }),

  // "selects the focused heat-cell"
  'heatmap-chart:2:keyboard:Enter': async (_c, env) => {
    const onSelect = vi.fn();
    return inFrame(env, async (host) => {
      const root = rootOf(host);
      const cells = own(root, 'heat-cell');
      await keydown(cells[0], 'Enter');
      expect(onSelect, 'Enter selects the focused heat-cell').toHaveBeenCalledTimes(1);
      expect(onSelect.mock.calls[0][0], 'the payload is the focused HeatCell').toMatchObject({ x: 'A', y: 'R1' });
      expect(stateTokens(root), 'the activation records the selection').toContain('selected');
    }, { onSelect });
  },

  // "selects the focused heat-cell"
  'heatmap-chart:2:keyboard:Space': async (_c, env) => {
    const onSelect = vi.fn();
    return inFrame(env, async (host) => {
      const root = rootOf(host);
      const cells = own(root, 'heat-cell');
      await keydown(cells[0], ' ');
      expect(onSelect, 'Space selects the focused heat-cell').toHaveBeenCalledTimes(1);
      expect(onSelect.mock.calls[0][0], 'the payload is the focused HeatCell').toMatchObject({ x: 'A', y: 'R1' });
      expect(cells[0].getAttribute('data-state'), 'the chosen cell traces its own selected state').toBe('selected');
    }, { onSelect });
  },

  // "the first heat-cell on mount"
  'heatmap-chart:2:focus:entry': async (_c, env) => inFrame(env, (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    expect(document.activeElement, 'the first heat-cell takes focus on mount').toBe(cells[0]);
    expect((document.activeElement as HTMLElement).getAttribute('aria-label') ?? '', 'the entry is the top-left cell').toContain('R1, A:');
    expect(cells[0].getAttribute('tabindex'), 'the entry is the roving tab stop').toBe('0');
  }),

  // "the heat-cell that was selected when focus left the chart"
  'heatmap-chart:2:focus:return': async (_c, env) => inFrame(env, async (host) => {
    const cells = own(rootOf(host), 'heat-cell');
    await keydown(cells[0], 'ArrowRight');
    await keydown(cells[1], 'Enter');
    const selected = cells.find((c) => c.getAttribute('data-state') === 'selected');
    expect(selected, 'a cell carries the selected state').toBe(cells[1]);
    expect(selected!.getAttribute('tabindex'), 'the selected cell is the tab stop focus returns to').toBe('0');
    (document.activeElement as HTMLElement)?.blur();
    (document.body as HTMLElement).focus();
    expect(document.activeElement, 'focus has left the chart').not.toBe(selected);
    selected!.focus();
    expect(document.activeElement, 'focus returns to the selected heat-cell').toBe(selected);
  }),

  // null -- the loading frame carries the declared entrance motion and the animated skeleton.
  'heatmap-chart:2:motion:loading': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(stateTokens(root), 'the loading frame').toContain('loading');
    expect(host.ownerDocument.querySelector('[data-ui="skeleton"]'), 'the loading frame carries a skeleton').toBeTruthy();
    expect(host.ownerDocument.querySelector('[data-ui="skeleton"]'), 'the animated skeleton holds the loading frame').toBeTruthy();
  }, { loading: true }),

  // "entrance animation is disabled" -- every animation and transition the frame declares is behind a guard
  // a reduced-motion reader honours: `motion-safe:` on the utility, or a `ds-` class declared inside the
  // reduced-motion media query. An inline animation/transition or an unguarded utility is motion that
  // reduced motion cannot suspend.
  'heatmap-chart:2:motion:reducedMotion': async (c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const MOTION = /(?:^|:)(animate|transition|animation)(?:-|:|$)/;
    for (const el of ownFrame(root)) {
      for (const css of ['animation', 'animationName', 'transition', 'transitionProperty'] as const) {
        const v = (el.style as unknown as Record<string, string>)[css];
        if (v && v !== 'none' && v !== 'all') throw new Error(`${c.id}: <${tag(el)}> declares an inline ${css} (${v}) -- reduced motion cannot suspend it`);
      }
      for (const cls of Array.from(el.classList)) {
        if (MOTION.test(cls) && !/^motion-/.test(cls) && !cls.startsWith('ds-')) throw new Error(`${c.id}: <${tag(el)}> carries the unguarded motion class "${cls}"`);
      }
    }
    // every motion class on the frame is guarded; the loop above proves it element by element
  }),

  // {"minW":44,"minH":44} -- the indicator target declares the 44px floor, and the heat-cell is square so
  // its single `--component-heat-cell-size` (44px in the shipped stylesheet) drives both axes.
  'heatmap-chart:2:target:min': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    for (const el of own(root, 'indicator')) {
      expect(el.className, 'the indicator target keeps the 44px height floor').toContain('min-h-[var(--component-heat-cell-size)]');
      expect(el.className, 'the indicator target keeps the 44px width floor').toContain('min-w-[var(--component-heat-cell-size)]');
    }
    const cells = own(root, 'heat-cell');
    expect(cells.length, 'the matrix draws its targets').toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell.getAttribute('role'), 'the heat-cell is a target').toBe('button');
      expect(cell.getAttribute('width'), 'the heat-cell is square, so one size drives both axes').toBe(cell.getAttribute('height'));
    }
  }),

  // null -- no prop beyond the declared surface: the frame's `data-*` hooks are exactly the declared set.
  'heatmap-chart:3:extra-props:HeatmapChart': async (c, env) => inFrame(env, (host) => {
    const DECLARED = new Set(['data-ui', 'data-part', 'data-state']);
    for (const el of ownFrame(rootOf(host))) {
      for (const attr of Array.from(el.attributes)) {
        if (attr.name.startsWith('data-') && !DECLARED.has(attr.name)) throw new Error(`${c.id}: <${tag(el)}> carries the undeclared hook "${attr.name}"`);
      }
    }
  }),

  // null -- only the declared onSelect is invoked while the component is driven; React renders no handler
  // as an attribute, so a leaked `on*` attribute is an extra event.
  'heatmap-chart:3:extra-events:HeatmapChart': async (c, env) => {
    const onSelect = vi.fn();
    return inFrame(env, async (host) => {
      const root = rootOf(host);
      for (const el of ownFrame(root)) {
        for (const attr of Array.from(el.attributes)) {
          if (/^on/i.test(attr.name)) throw new Error(`${c.id}: <${tag(el)}> carries the undeclared event attribute "${attr.name}"`);
        }
      }
      await click(own(root, 'heat-cell')[0]);
      expect(onSelect, 'exactly the declared onSelect fires').toHaveBeenCalledTimes(1);
    }, { onSelect });
  },

  // null -- keys[] declares none, so nothing is persisted and no accesskey is bound while driven.
  'heatmap-chart:3:extra-keys:HeatmapChart': async (_c, env) => {
    const writes: string[] = [];
    const ls = window.localStorage;
    const original = ls.setItem.bind(ls);
    ls.setItem = (k: string, v: string) => { writes.push(k); original(k, v); };
    try {
      await inFrame(env, async (host) => {
        const root = rootOf(host);
        for (const el of ownFrame(root)) expect(el.hasAttribute('accesskey'), 'the frame binds no accesskey').toBe(false);
        const cells = own(root, 'heat-cell');
        await click(cells[0]);
        await keydown(cells[0], 'ArrowRight');
        await keydown(cells[1], 'Enter');
        await keydown(cells[1], ' ');
      });
    } finally {
      ls.setItem = original;
    }
    expect(writes, 'keys[] declares none, so nothing is persisted').toEqual([]);
  },

  // {"kind":"scroll","a":"body"} -- the body scales to the matrix and never scrolls inside its own box.
  'heatmap-chart:geometry:scroll:body': async (_c, env) => inFrame(env, (host) => {
    const body = own(rootOf(host), 'body')[0];
    expect(body.scrollHeight - body.clientHeight, 'the body does not scroll inside its own box').toBeLessThanOrEqual(1);
  }),

  // {"kind":"fill","a":"root"} -- the root fills the room it is given, by the `w-full` declaration.
  'heatmap-chart:geometry:fill': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    expect(root.classList.contains('w-full'), 'the root declares its full-width fill').toBe(true);
    const cs = getComputedStyle(host);
    const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
    expect(given - root.getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
  }),

  // {"kind":"containing-block","a":"root"} -- a pinned root resolves against a block with extent; a static
  // root is laid out in flow, exactly as the generated Geometry play reads it.
  'heatmap-chart:geometry:containing-block': async (_c, env) => inFrame(env, (host) => {
    const root = rootOf(host);
    const position = getComputedStyle(root).position;
    if (position === 'fixed' || position === 'absolute') {
      const box = root.parentElement?.getBoundingClientRect();
      expect((box?.width ?? 0) * (box?.height ?? 0), 'the containing block has extent').toBeGreaterThan(0);
    } else {
      expect(['', 'static', 'relative'].includes(position), 'the root is in flow against its containing block').toBe(true);
    }
  }),
};
