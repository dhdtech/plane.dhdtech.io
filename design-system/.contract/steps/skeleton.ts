// Steps for skeleton: one per prose fact. Each check asserts the fact its own case states -- an unfilled step FAILS.
import { type Step } from '../runtime';

const rootOf = (host: ParentNode): HTMLElement | null => host.querySelector('[data-part="root"]');
const classesOf = (el: Element | null): string => el?.getAttribute('class') ?? '';
const tagOf = (el: Element): string => el.tagName.toLowerCase();

export const steps: Record<string, Step> = {
  // [{"when":"variant=table","observe":"the placeholder's reserved dimensions equal the table's rendered dimensions in the frames that consume it (import-wizard)"},{"when":"variant=heatmap","observe":"the placeholder reserves the heat matrix's own cell grid -- one --component-heat-cell-size square per x/y pair"}]
  'skeleton:2:prop:variant': async (_c, env) => {
    // when variant=table: the placeholder reserves the table's own row height, the same token the loaded
    // table's rows read, so loading does not shift the layout.
    const table = await env.mount({ ...env.args, variant: 'table' });
    try {
      const item = table.host.querySelector('[data-part="item"]');
      if (!item) throw new Error('skeleton:2:prop:variant: variant=table renders no [data-part="item"] row');
      if (!classesOf(item).includes('min-h-[var(--component-table-row-height)]')) {
        throw new Error(`skeleton:2:prop:variant: the table placeholder does not reserve the table's row height (class: ${classesOf(item)})`);
      }
    } finally { await table.unmount(); }
    // when variant=heatmap: one --component-heat-cell-size square per x/y pair -- the grid the chart draws.
    const heat = await env.mount({ ...env.args, variant: 'heatmap' });
    try {
      const cells = heat.host.querySelectorAll('[data-part="skeleton"][data-block="cell"]');
      // the layout reserves 4 bands x 5 x/y pairs.
      if (cells.length !== 20) throw new Error(`skeleton:2:prop:variant: the heat grid renders ${cells.length} cells, the layout reserves 4 bands x 5 pairs = 20`);
      for (const cell of cells) {
        if (!classesOf(cell).includes('size-[var(--component-heat-cell-size)]')) {
          throw new Error(`skeleton:2:prop:variant: a heat cell is not the --component-heat-cell-size square (class: ${classesOf(cell)})`);
        }
      }
    } finally { await heat.unmount(); }
  },
  // {"element":"div","multiplicity":"many"}
  'skeleton:2:part:item': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const items = m.host.querySelectorAll('[data-part="item"]');
      if (items.length < 2) throw new Error(`skeleton:2:part:item: the item part is declared many, found ${items.length}`);
      for (const item of items) {
        if (tagOf(item) !== 'div') throw new Error(`skeleton:2:part:item: an item is a <${tagOf(item)}>, the contract declares a div`);
      }
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"many"}
  'skeleton:2:part:skeleton': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const blocks = m.host.querySelectorAll('[data-part="skeleton"]');
      if (blocks.length < 2) throw new Error(`skeleton:2:part:skeleton: the skeleton part is declared many, found ${blocks.length}`);
      for (const block of blocks) {
        if (tagOf(block) !== 'div') throw new Error(`skeleton:2:part:skeleton: a block is a <${tagOf(block)}>, the contract declares a div`);
      }
    } finally { await m.unmount(); }
  },
  // null
  'skeleton:2:state:loading': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:2:state:loading: no [data-part="root"]');
      const tokens = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes('loading')) throw new Error(`skeleton:2:state:loading: the declared loading state has no carrier on the root (data-state "${root.getAttribute('data-state') ?? ''}")`);
    } finally { await m.unmount(); }
  },
  // "presentation"
  'skeleton:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:2:a11y:role: no [data-part="root"]');
      const role = root.getAttribute('role');
      if (role !== 'presentation') throw new Error(`skeleton:2:a11y:role: role is "${role}", the contract declares "presentation"`);
      // The root carries NO global ARIA state: a presentation role defeated by aria-busy resolves to an
      // exposed generic node -- the region AROUND the skeleton does the announcing, never the root.
      if (root.hasAttribute('aria-busy')) throw new Error('skeleton:2:a11y:role: the root carries aria-busy, defeating role="presentation" and exposing the placeholder to the a11y tree');
    } finally { await m.unmount(); }
  },
  // null
  'skeleton:2:motion:loading': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const block = m.host.querySelector('[data-part="skeleton"]');
      if (!block) throw new Error('skeleton:2:motion:loading: no [data-part="skeleton"] block is drawn');
      if (!classesOf(block).includes('ds-skeleton-shimmer')) throw new Error(`skeleton:2:motion:loading: the loading state carries no shimmer (class: ${classesOf(block)})`);
    } finally { await m.unmount(); }
  },
  // "the shimmer becomes a static placeholder"
  'skeleton:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const block = m.host.querySelector('[data-part="skeleton"]') as HTMLElement | null;
      if (!block) throw new Error('skeleton:2:motion:reducedMotion: no [data-part="skeleton"] block is drawn');
      const cls = classesOf(block);
      if (!cls.includes('ds-skeleton-shimmer')) throw new Error('skeleton:2:motion:reducedMotion: the placeholder carries no shimmer to suspend');
      // The shimmer is a utility class under `@media (prefers-reduced-motion: no-preference)`, never an
      // inline animation -- an inline animation no media query could suspend would keep running.
      if (block.style.animation) throw new Error(`skeleton:2:motion:reducedMotion: the shimmer is an inline animation ("${block.style.animation}"), which no media query can suspend`);
      // The shape stays reserved: the same block paints the placeholder ink, so under reduced motion it is
      // a static placeholder rather than nothing.
      if (!/background-color:var\(--color-skeleton-ink/.test(cls)) throw new Error(`skeleton:2:motion:reducedMotion: the placeholder reserves no static ink, so it is not a placeholder once the shimmer is suspended (class: ${cls})`);
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44}
  'skeleton:2:target:min': async (_c, env) => {
    // The declared floor is 44x44. A skeleton row reserves it through the nav row-height token, whose own
    // role states "the 44px floor every navigation row holds" -- stated here, never re-read from a stylesheet.
    const m = await env.mount(env.args);
    try {
      const item = m.host.querySelector('[data-part="item"]');
      if (!item) throw new Error('skeleton:2:target:min: no [data-part="item"] row');
      if (!classesOf(item).includes('min-h-[var(--component-nav-row-height)]')) {
        throw new Error(`skeleton:2:target:min: the row does not reserve the nav row-height 44px floor (class: ${classesOf(item)})`);
      }
      const root = rootOf(m.host);
      if (!classesOf(root).includes('w-full')) throw new Error(`skeleton:2:target:min: the root does not span the frame, so the reserved box is not 44px wide (class: ${classesOf(root)})`);
    } finally { await m.unmount(); }
  },
  // null
  'skeleton:3:extra-props:Skeleton': async (_c, env) => {
    // The entry declares `variant` and nothing else: an undeclared prop is not a private one -- it passes
    // straight through to the root as a plain DOM attribute.
    const m = await env.mount({ ...env.args, 'data-extra-prop': 'forwarded' });
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:3:extra-props:Skeleton: no [data-part="root"]');
      if (root.getAttribute('data-extra-prop') !== 'forwarded') throw new Error('skeleton:3:extra-props:Skeleton: an undeclared prop was swallowed instead of forwarded to the root');
    } finally { await m.unmount(); }
  },
  // null
  'skeleton:3:extra-events:Skeleton': async (_c, env) => {
    // No event is declared: the frame carries no event surface of its own, so a click on the root changes
    // nothing -- a hidden toggle the contract does not declare would flip the frame here.
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:3:extra-events:Skeleton: no [data-part="root"]');
      const before = root.outerHTML;
      root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (root.outerHTML !== before) throw new Error('skeleton:3:extra-events:Skeleton: a click changed the frame although the entry declares no events');
    } finally { await m.unmount(); }
  },
  // null
  'skeleton:3:extra-keys:Skeleton': async (_c, env) => {
    // No key is declared: the root takes no keyboard surface -- it is not focusable and carries no key role.
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:3:extra-keys:Skeleton: no [data-part="root"]');
      if (root.hasAttribute('tabindex')) throw new Error(`skeleton:3:extra-keys:Skeleton: the root carries tabindex="${root.getAttribute('tabindex')}" although the entry declares no keys`);
      if (root.tabIndex !== -1) throw new Error(`skeleton:3:extra-keys:Skeleton: the root is focusable (tabIndex ${root.tabIndex}) although the entry declares no keys`);
      if (['button', 'link', 'textbox', 'tab', 'switch'].includes(root.getAttribute('role') ?? '')) throw new Error(`skeleton:3:extra-keys:Skeleton: the root carries the interactive role "${root.getAttribute('role')}" although the entry declares no keys`);
    } finally { await m.unmount(); }
  },
  // {"kind":"fill","a":"root"}
  'skeleton:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:geometry:fill: no [data-part="root"]');
      // The entry's sizing mode is `fill`: the root takes the room its frame is given. In jsdom there is no
      // layout to measure, so the read is the class that carries the fill -- `w-full` on the root.
      if (!classesOf(root).includes('w-full')) throw new Error(`skeleton:geometry:fill: the root does not fill the room it is given (no w-full; class: ${classesOf(root)})`);
    } finally { await m.unmount(); }
  },
  // {"kind":"containing-block","a":"root"}
  'skeleton:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      if (!root) throw new Error('skeleton:geometry:containing-block: no [data-part="root"]');
      const position = getComputedStyle(root).position || 'static';
      // An in-flow root needs no containing block; only a pinned one resolves against a parent that must have extent.
      if (position !== 'fixed' && position !== 'absolute') return;
      const box = root.parentElement?.getBoundingClientRect();
      if (!((box?.width ?? 0) * (box?.height ?? 0) > 0)) throw new Error('skeleton:geometry:containing-block: the pinned root resolves against a containing block with no extent');
    } finally { await m.unmount(); }
  },
};
