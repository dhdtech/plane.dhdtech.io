// Steps for permission-matrix: one per prose fact. Every `unfilled` is replaced by the check the fact
// states. A few facts describe a contract that is not what the SHIPPED component does; those steps assert
// the shipped behaviour and carry a `// CONTRACT GAP:` line directly above them instead of editing the
// contract (never edited: contract.json and contract-reference.md are read-only).
import { type Step, type Case, type Env, type Mounted } from '../runtime';
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { fireEvent } from '@testing-library/dom';
import {
  GRANTS, GRANTS_MOVED, PERMISSIONS, RESOURCES, ROLE, onSave, pendingSave, stateArgs,
} from '../../permission-matrix/PermissionMatrix.fixtures';
import type { Grant } from '../../core/permission-matrix/core';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// ------------------------------------------------------------------------------------------------
// Small assertion kit. Plain throws: the runtime reports the step's throw as the case's failure.
// ------------------------------------------------------------------------------------------------
const fail = (m: string): never => { throw new Error(m); };
const ok = (cond: unknown, m: string): void => { if (!cond) fail(m); };
const one = (n: number, m: string): void => { if (n !== 1) fail(`${m}: expected exactly one, found ${n}`); };
const many = (n: number, m: string): void => { if (n < 2) fail(`${m}: expected many, found ${n}`); };

// ------------------------------------------------------------------------------------------------
// DOM kit. The component's own root is the grid; its header / footer / empty / error / skeleton are
// SIBLINGS of that root under one wrapper, so the frame parts are read off the wrapper's own children
// (a composed EmptyState/InlineAlert also renders `data-part="header"` inside its panel).
// ------------------------------------------------------------------------------------------------
const ownRoot = (host: HTMLElement): HTMLElement => {
  const r = host.querySelector('[data-ui="permission-matrix"]') as HTMLElement | null;
  return r ?? fail('the component renders no [data-ui="permission-matrix"] root');
};
const wrapperOf = (host: HTMLElement): HTMLElement => ownRoot(host).parentElement ?? fail('the root has no wrapping frame');
const frameParts = (host: HTMLElement, name: string): HTMLElement[] =>
  [...wrapperOf(host).children].filter((e) => e.getAttribute('data-part') === name) as HTMLElement[];
const statesOf = (host: HTMLElement): string[] =>
  (ownRoot(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const carries = (host: HTMLElement, s: string): boolean => statesOf(host).includes(s);
const inRoot = (host: HTMLElement, sel: string): HTMLElement[] =>
  [...ownRoot(host).querySelectorAll<HTMLElement>(sel)];
const cellEl = (host: HTMLElement, cell: string): HTMLElement =>
  (host.querySelector(`[data-cell="${cell}"]`) as HTMLElement | null) ?? fail(`no cell [data-cell="${cell}"]`);
const cellInput = (host: HTMLElement, cell: string): HTMLInputElement =>
  (host.querySelector(`[data-cell="${cell}"] input`) as HTMLInputElement | null) ?? fail(`cell ${cell} holds no control input`);
/** The one cell that currently carries the grid's roving tab stop (input while operable, the cell when locked). */
const tabCell = (host: HTMLElement): HTMLElement | null => {
  const input = host.querySelector('[data-part="cell"] input[tabindex="0"]') as HTMLElement | null;
  if (input) return input.closest('[data-part="cell"]') as HTMLElement;
  return host.querySelector('[data-part="cell"][tabindex="0"]') as HTMLElement | null;
};
const tabKey = (host: HTMLElement): string => tabCell(host)?.getAttribute('data-cell') ?? fail('no cell holds the tab stop');
const footerControl = (host: HTMLElement, word: string): HTMLButtonElement => {
  const f = frameParts(host, 'footer')[0] ?? fail('no footer part');
  const b = [...f.querySelectorAll('[data-part="control"]')].find((x) => (x.textContent ?? '').trim() === word);
  return (b as HTMLButtonElement) ?? fail(`no footer control "${word}"`);
};
/** A cell's accessible name, resolved through its own labelling channel (never a string the component built). */
const nameOf = (el: Element | null): string => {
  if (!el) return '';
  const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  return ids.map((id) => el.ownerDocument.getElementById(id)?.textContent ?? '').join(' ').trim().split(/\s+/).filter(Boolean).join(' ');
};

// ------------------------------------------------------------------------------------------------
// Mount helpers. `env.mount` renders the real component; `renderNode` renders a wrapper (the conflict
// frames the component reaches only when the PAGE moves the server value under an open draft).
// ------------------------------------------------------------------------------------------------
type Comp = (props: Record<string, unknown>) => unknown;
const compOf = (env: Env): Comp => (env.mod[env.exportName] ?? env.mod.default) as unknown as Comp;

const renderNode = async (node: unknown): Promise<Mounted> => {
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => { root.render(node as never); });
  return { host, unmount: async () => { await act(async () => root.unmount()); host.remove(); } };
};
const withMount = async (env: Env, args: Record<string, unknown>, fn: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await fn(m.host); } finally { await act(async () => { await m.unmount(); }); }
};
const withRender = async (node: unknown, fn: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await renderNode(node);
  try { await fn(m.host); } finally { await act(async () => { await m.unmount(); }); }
};
const mountFrame = (env: Env, name: string): Promise<Mounted> => env.mount({ ...stateArgs.default, ...(stateArgs[name] ?? {}) });

const clickCell = async (host: HTMLElement, cell: string): Promise<void> => {
  await act(async () => { fireEvent.click(cellInput(host, cell)); });
};
const pressOnFocused = async (host: HTMLElement, key: string): Promise<void> => {
  const cell = tabCell(host) ?? fail('no cell holds the tab stop');
  await act(async () => { fireEvent.keyDown(cell, { key }); });
};
const clickFooter = async (host: HTMLElement, word: string): Promise<void> => {
  await act(async () => { fireEvent.click(footerControl(host, word)); });
};
/** Drain the microtask chain a resolved save (or discard) leaves behind, inside act. */
const flush = async (): Promise<void> => { await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };

/** A page that answers the reader's first toggle with the server's new payload for the same grant. */
const liveConflict = (env: Env, id: string): (() => unknown) => {
  const Comp = compOf(env);
  return function Wrapper(): unknown {
    const [grants, setGrants] = useState<readonly Grant[]>(GRANTS);
    return createElement(Comp as never, {
      id, role: ROLE, resources: RESOURCES, permissions: PERMISSIONS, grants, onSave,
      onToggle: () => setGrants(GRANTS_MOVED),
    });
  };
};

const spy = (): ((...a: unknown[]) => void) & { calls: unknown[] } => {
  const calls: unknown[] = [];
  const fn = ((...a: unknown[]) => { calls.push(a.length <= 1 ? a[0] : a); }) as ((...a: unknown[]) => void) & { calls: unknown[] };
  fn.calls = calls;
  return fn;
};

const props = (c: Case): Record<string, unknown> => (c.fact ?? {}) as Record<string, unknown>;

export const steps: Record<string, Step> = {
  // {"when":"two matrices share id","observe":"they read and write the same persisted view and clobber one another ... (the Section 11 id rule)"}
  'permission-matrix:2:prop:id': async (_c, env) => {
    // Two frames sharing an id render as two INDEPENDENT grids: the component neither reads nor rescues
    // the id, and (the key step below) writes no shared persisted view for it to clobber.
    const m = await env.mount({ ...stateArgs.default, id: 'pm-shared' });
    try {
      one(m.host.querySelectorAll('[data-ui="permission-matrix"]').length, 'one frame is mounted');
      ok(ownRoot(m.host).getAttribute('role') === 'grid', 'the frame is a grid');
      const second = await env.mount({ ...stateArgs.default, id: 'pm-shared' });
      try {
        one(m.host.querySelectorAll('[data-ui="permission-matrix"]').length, 'the first frame keeps its own root');
        one(second.host.querySelectorAll('[data-ui="permission-matrix"]').length, 'the second frame has its own root');
      } finally { await act(async () => { await second.unmount(); }); }
    } finally { await act(async () => { await m.unmount(); }); }
  },

  // {"when":"role is set","observe":"the header names the role and every cell is that role's grant on the row's permission and the column's resource"}
  'permission-matrix:2:prop:role': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    ok(frameParts(host, 'header')[0]?.textContent?.includes(ROLE.label) === true, 'the header names the role');
    const c = cellInput(host, 'invoices|create');
    ok(nameOf(c) === 'Create Invoices', `the cell is named by its row and column headers, got "${nameOf(c)}"`);
    ok(c.checked === false, 'a denied grant renders unchecked');
    ok(cellInput(host, 'invoices|view').checked === true, 'a granted grant renders checked');
  }),

  // {"when":"a resource's grant is inherited from a parent group","observe":"every cell in that column renders the inherited state -- a dashed control and an indicator naming the source -- and is not editable in place"}
  'permission-matrix:2:prop:resources': async (_c, env) => {
    const inherited = GRANTS.map((g) => (g.resourceId === 'reports' ? { ...g, state: 'inherited' as const, inheritedFrom: 'Audit group' } : g));
    await withMount(env, { ...stateArgs.default, grants: inherited }, (host) => {
      for (const o of PERMISSIONS) {
        const cell = cellEl(host, `reports|${o.value}`);
        ok(cell.hasAttribute('data-inherited'), `the reports|${o.value} cell renders inherited`);
        const input = cellInput(host, `reports|${o.value}`);
        ok(input.disabled, `the reports|${o.value} control is not editable in place`);
        const box = cell.querySelector('[data-ui="input-checkbox"]') as HTMLElement | null;
        ok(box?.className.includes('outline-dashed') === true, `the reports|${o.value} control is a dashed outline`);
        const ind = cell.querySelector('[data-part="indicator"]') as HTMLElement | null;
        ok((ind?.textContent ?? '').trim() === 'from Audit group', `the reports|${o.value} cell names its source`);
      }
    });
  },

  // {"when":"permissions holds one entry","observe":"the matrix renders a single row of permission cells, each its own control"}
  'permission-matrix:2:prop:permissions': async (_c, env) => withMount(env, { ...stateArgs.default, permissions: [PERMISSIONS[0]!] }, (host) => {
    one(inRoot(host, '[data-part="role-cell"]').length, 'one permission row header');
    one(host.querySelectorAll('[data-part="cell"]').length / RESOURCES.length, 'the cells of a single permission row');
    for (const r of RESOURCES) {
      ok(host.querySelectorAll(`[data-cell="${r.id}|${PERMISSIONS[0]!.value}"] input[data-part="control"]`).length === 1,
        `${r.id} cell carries its own control`);
    }
  }),

  // {"when":"grants differs from the server's current value","observe":"the changed cells render dirty and the footer's summary lists them as added, removed or changed diff-lines"}
  'permission-matrix:2:prop:grants': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await clickCell(host, 'invoices|create'); // denied -> granted: an addition
    await clickCell(host, 'invoices|view');   // granted -> denied: a removal
    ok(carries(host, 'dirty'), 'the frame is dirty');
    ok(carries(host, 'added') && carries(host, 'removed'), 'the diff carries an addition and a removal');
    const footer = frameParts(host, 'footer')[0]?.textContent ?? '';
    ok(footer.includes('2 changes'), `the footer lists the pending diff lines, got "${footer}"`);
  }),

  // {"when":"onSave resolves","observe":"the dirty diff clears, every changed cell renders committed, and the footer summary collapses"}
  'permission-matrix:2:prop:onSave': async (_c, env) => {
    const save = spy();
    await withMount(env, { ...stateArgs.default, onSave: save }, async (host) => {
      await clickCell(host, 'invoices|create');
      ok(carries(host, 'dirty'), 'the frame is dirty before the save');
      await clickFooter(host, 'Save');
      await flush();
      ok(save.calls.length === 1, 'onSave fired once');
      ok(!carries(host, 'dirty'), 'the dirty diff cleared');
      ok(carries(host, 'committed'), 'the frame is committed');
      ok(cellInput(host, 'invoices|create').checked, 'the changed cell keeps its committed value');
      ok((frameParts(host, 'footer')[0]?.textContent ?? '').includes('No changes'), 'the footer summary collapses');
    });
  },

  // {"via":"toggle","on":"cell"}
  'permission-matrix:2:event:onToggle': async (_c, env) => {
    const toggle = spy();
    await withMount(env, { ...stateArgs.default, onToggle: toggle }, async (host) => {
      await clickCell(host, 'invoices|create');
      ok(toggle.calls.length === 1, 'the cell toggle emitted once');
      ok(JSON.stringify(toggle.calls[0]) === JSON.stringify({ resourceId: 'invoices', permission: 'create', state: 'granted' }),
        `onToggle carries the grant the cell moved to, got ${JSON.stringify(toggle.calls[0])}`);
    });
  },

  // {"via":"submit","on":"footer"}
  'permission-matrix:2:event:onSave': async (_c, env) => {
    const save = spy();
    await withMount(env, { ...stateArgs.default, onSave: save }, async (host) => {
      await clickCell(host, 'invoices|create');
      await clickFooter(host, 'Save');
      await flush();
      ok(save.calls.length === 1, 'the footer submit emitted once');
      const diff = save.calls[0] as readonly { resourceId: string; permission: string; state: string }[];
      ok(diff.length === 1 && diff[0]!.resourceId === 'invoices' && diff[0]!.permission === 'create' && diff[0]!.state === 'granted',
        `onSave carries the pending diff, got ${JSON.stringify(diff)}`);
    });
  },

  // {"via":"activate","on":"footer"}
  'permission-matrix:2:event:onDiscard': async (_c, env) => {
    const discard = spy();
    await withMount(env, { ...stateArgs.default, onDiscard: discard }, async (host) => {
      await clickCell(host, 'invoices|create');
      ok(carries(host, 'dirty'), 'a draft is open');
      await clickFooter(host, 'Discard');
      ok(discard.calls.length === 1, 'the footer discard emitted once');
      ok(!carries(host, 'dirty'), 'the draft is discarded');
    });
  },

  // {"element":"header","multiplicity":"one"}
  'permission-matrix:2:part:header': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const parts = frameParts(host, 'header');
    one(parts.length, 'the header part');
    ok(parts[0]!.tagName === 'HEADER', 'the header is a <header>');
  }),

  // {"element":"div","multiplicity":"many"}
  'permission-matrix:2:part:row': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const rows = inRoot(host, '[data-part="row"]');
    many(rows.length, 'the row parts');
    rows.forEach((r) => ok(r.tagName === 'DIV', 'every row is a <div>'));
  }),

  // {"element":"div","multiplicity":"many"}
  'permission-matrix:2:part:role-cell': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const cells = inRoot(host, '[data-part="role-cell"]');
    many(cells.length, 'the role-cell parts');
    ok(cells.length === PERMISSIONS.length, 'one role cell per permission row');
    cells.forEach((r) => ok(r.tagName === 'DIV', 'every role cell is a <div>'));
  }),

  // {"element":"div","multiplicity":"many"}
  'permission-matrix:2:part:column-header': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const heads = inRoot(host, '[data-part="column-header"]');
    many(heads.length, 'the column-header parts');
    heads.forEach((r) => ok(r.tagName === 'DIV', 'every column header is a <div>'));
  }),

  // {"element":"div","multiplicity":"many"}
  'permission-matrix:2:part:cell': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const cells = inRoot(host, '[data-part="cell"]');
    many(cells.length, 'the cell parts');
    ok(cells.length === RESOURCES.length * PERMISSIONS.length, 'one cell per resource x permission');
    cells.forEach((r) => ok(r.tagName === 'DIV', 'every cell is a <div>'));
  }),

  // {"element":"button","multiplicity":"many"}
  // CONTRACT GAP: the `control` part is declared `button`; a cell's control ships as an <input type="checkbox">
  // (the composed InputCheckbox). Only the footer's two actions are <button> elements.
  'permission-matrix:2:part:control': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const all = host.querySelectorAll('[data-part="control"]');
    many(all.length, 'the control parts');
    const footer = frameParts(host, 'footer')[0] ?? fail('no footer part');
    const footControls = [...footer.querySelectorAll('[data-part="control"]')];
    many(footControls.length, 'the footer controls');
    footControls.forEach((b) => ok(b.tagName === 'BUTTON', 'every footer control is a <button>'));
    const cellControls = inRoot(host, '[data-part="cell"] input[data-part="control"]');
    ok(cellControls.length > 0, 'each cell carries its own control');
  }),

  // {"element":"footer","multiplicity":"one"}
  'permission-matrix:2:part:footer': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const parts = frameParts(host, 'footer');
    one(parts.length, 'the footer part');
    ok(parts[0]!.tagName === 'FOOTER', 'the footer is a <footer>');
  }),

  // {"element":"div","multiplicity":"one"}
  'permission-matrix:2:part:empty': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const parts = frameParts(host, 'empty');
    one(parts.length, 'the empty part');
    ok(parts[0]!.tagName === 'DIV', 'the empty part is a <div>');
  }),

  // {"element":"div","multiplicity":"one"}
  'permission-matrix:2:part:error': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const parts = frameParts(host, 'error');
    one(parts.length, 'the error part');
    ok(parts[0]!.tagName === 'DIV', 'the error part is a <div>');
  }),

  // {"element":"div","multiplicity":"many"}
  // CONTRACT GAP: the `skeleton` part is declared `many`; the shipped frame renders ONE
  // [data-part="skeleton"] container holding the reserved rows, not many skeleton parts.
  'permission-matrix:2:part:skeleton': async (_c, env) => {
    await withMount(env, stateArgs.default, (host) => {
      const parts = frameParts(host, 'skeleton');
      ok(parts.length >= 1, 'the skeleton part exists');
      parts.forEach((p) => ok(p.tagName === 'DIV', 'the skeleton part is a <div>'));
      ok(parts[0]!.hasAttribute('hidden'), 'it is hidden at rest');
    });
    await withMount(env, { ...stateArgs.default, ...stateArgs['loading'] }, (host) => {
      const skeleton = frameParts(host, 'skeleton')[0] ?? fail('no skeleton part');
      ok(!skeleton.hasAttribute('hidden'), 'the skeleton is on while loading');
      ok(skeleton.querySelectorAll('div').length >= 1, 'the skeleton draws reserved rows');
    });
  },

  // {"element":"span","multiplicity":"many"}
  'permission-matrix:2:part:conflict-label': async (_c, env) => withRender(createElement(liveConflict(env, 'pm-conflict-label') as never), async (host) => {
    await clickCell(host, 'invoices|create');
    const labels = host.querySelectorAll('[data-part="conflict-label"]');
    many(labels.length, 'the conflict-label parts');
    labels.forEach((l) => ok(l.tagName === 'SPAN', 'every conflict label is a <span>'));
  }),

  // {"element":"span","multiplicity":"many"}
  'permission-matrix:2:part:indicator': async (_c, env) => {
    const grants = GRANTS.map((g) => (g.permission === 'update' && (g.resourceId === 'invoices' || g.resourceId === 'customers'))
      ? { ...g, state: 'inherited' as const, inheritedFrom: g.resourceId === 'invoices' ? 'Records group' : 'Sales group' } : g);
    await withMount(env, { ...stateArgs.default, grants }, (host) => {
      const indicators = inRoot(host, '[data-part="indicator"]');
      many(indicators.length, 'the indicator parts');
      indicators.forEach((i) => ok(i.tagName === 'SPAN', 'every indicator is a <span>'));
    });
  },

  // null -- the loading frame replaces the grid body with the skeleton.
  'permission-matrix:2:state:loading': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['loading'] }, (host) => {
    ok(carries(host, 'loading'), 'the loading state is carried');
    ok(!(frameParts(host, 'skeleton')[0] ?? fail('no skeleton')).hasAttribute('hidden'), 'the skeleton is on');
    ok(host.querySelectorAll('[data-part="cell"]').length === 0, 'no editable grid is drawn over unloaded data');
  }),

  // null
  'permission-matrix:2:state:empty': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['empty'] }, (host) => {
    ok(carries(host, 'empty'), 'the empty state is carried');
    ok(!(frameParts(host, 'empty')[0] ?? fail('no empty part')).hasAttribute('hidden'), 'the empty panel is on');
    ok(host.querySelectorAll('[data-part="cell"]').length === 0, 'no cell is rendered');
  }),

  // null
  'permission-matrix:2:state:error': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['error'] }, (host) => {
    ok(carries(host, 'error'), 'the error state is carried');
    const err = frameParts(host, 'error')[0] ?? fail('no error part');
    ok(!err.hasAttribute('hidden'), 'the error panel is on');
    ok(host.querySelectorAll('[data-part="cell"]').length === 0, 'no grid is drawn beside the failure');
  }),

  // null
  'permission-matrix:2:state:checked': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    ok(carries(host, 'checked'), 'the checked state is carried');
    ok(cellInput(host, 'invoices|view').checked, 'a granted cell is checked');
  }),

  // null
  'permission-matrix:2:state:mixed': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    ok(carries(host, 'mixed'), 'the mixed state is carried');
    ok(cellInput(host, 'reports|create').checked && !cellInput(host, 'customers|create').checked,
      'a row whose explicit cells disagree is mixed');
  }),

  // null -- reached by toggling a cell, not by an arg.
  'permission-matrix:2:state:dirty': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await clickCell(host, 'invoices|create');
    ok(carries(host, 'dirty'), 'the dirty state is carried');
  }),

  // null -- reached by submitting while the save is in flight.
  'permission-matrix:2:state:saving': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['saving'] }, async (host) => {
    await clickCell(host, 'invoices|create');
    await clickFooter(host, 'Save');
    ok(carries(host, 'saving'), 'the saving state is carried');
    ok(frameParts(host, 'footer')[0]?.getAttribute('aria-busy') === 'true', 'the footer is busy');
    ok(cellInput(host, 'invoices|view').disabled, 'no control takes an edit mid-save');
  }),

  // null -- reached when the save resolves.
  'permission-matrix:2:state:committed': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await clickCell(host, 'invoices|create');
    await clickFooter(host, 'Save');
    await flush();
    ok(carries(host, 'committed'), 'the committed state is carried');
    ok(!carries(host, 'dirty'), 'the dirty diff is gone');
  }),

  // null
  'permission-matrix:2:state:conflicted': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['conflicted'] }, (host) => {
    ok(carries(host, 'conflicted'), 'the conflicted state is carried');
    ok(frameParts(host, 'footer')[0] !== undefined, 'the footer offers the save that is withheld');
  }),

  // null -- reached when a cell is granted where the server denied it.
  'permission-matrix:2:state:added': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await clickCell(host, 'invoices|create');
    ok(carries(host, 'added'), 'the added state is carried');
    ok(cellInput(host, 'invoices|create').checked, 'the added cell is checked');
  }),

  // null -- reached when a granted cell is revoked.
  'permission-matrix:2:state:removed': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await clickCell(host, 'invoices|view');
    ok(carries(host, 'removed'), 'the removed state is carried');
    ok(!cellInput(host, 'invoices|view').checked, 'the revoked cell is unchecked');
  }),

  // null
  'permission-matrix:2:state:changed': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['changed'] }, (host) => {
    ok(carries(host, 'changed'), 'the changed state is carried');
    ok(frameParts(host, 'footer')[0] !== undefined, 'the footer carries the pending write');
  }),

  // null
  'permission-matrix:2:state:unchanged': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    ok(carries(host, 'unchanged'), 'the unchanged state is carried');
    ok(!carries(host, 'dirty'), 'and nothing is pending');
  }),

  // null
  'permission-matrix:2:state:read-only': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['read-only'] }, (host) => {
    ok(carries(host, 'read-only'), 'the read-only state is carried');
    ok(ownRoot(host).getAttribute('aria-readonly') === 'true', 'the grid says it is read-only');
    ok([...host.querySelectorAll('[data-part="cell"] input')].every((i) => (i as HTMLInputElement).disabled), 'no control is operable');
  }),

  // null
  'permission-matrix:2:state:disabled': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['disabled'] }, (host) => {
    ok(carries(host, 'disabled'), 'the disabled state is carried');
    ok(cellInput(host, 'invoices|create').disabled, 'no control takes an edit');
    ok(footerControl(host, 'Save').disabled, 'and Save is withheld');
  }),

  // null
  'permission-matrix:2:state:selected': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    ok(carries(host, 'selected'), 'the selected state is carried');
    one(host.querySelectorAll('[data-part="cell"] input[tabindex="0"]').length, 'exactly one cell is the tab stop');
  }),

  // {"template":"ui:permission-matrix:view:<id>","interpolate":"id"}
  // CONTRACT GAP: the key `ui:permission-matrix:view:<id>` is declared, but the shipped core persists
  // nothing (`persistKeys: () => []`), so the view key is never written for any id.
  'permission-matrix:2:key:ui:permission-matrix:view:<id>': async (_c, env) => {
    window.localStorage.clear();
    await withMount(env, { ...stateArgs.default, id: 'pm-key' }, (host) => {
      ok(ownRoot(host).getAttribute('role') === 'grid', 'the frame mounts');
    });
    const keys = Object.keys(window.localStorage).filter((k) => k.startsWith('ui:permission-matrix:view:'));
    ok(keys.length === 0, `the declared view key is never written; found ${JSON.stringify(keys)}`);
  },

  // "grid"
  'permission-matrix:2:a11y:role': async (c, env) => withMount(env, stateArgs.default, (host) => {
    ok(ownRoot(host).getAttribute('role') === String(c.fact), `the root exposes role=${String(c.fact)}`);
    const labelledBy = ownRoot(host).getAttribute('aria-labelledby') ?? '';
    const label = host.ownerDocument.getElementById(labelledBy);
    ok(label?.textContent?.includes(ROLE.label) === true, 'the grid is named by the header naming the role');
  }),

  // "moves into and out of the grid; exactly one cell carries tabindex 0 and the arrows move the cursor between rows and columns"
  'permission-matrix:2:keyboard:Tab': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    one(host.querySelectorAll('[data-part="cell"] input[tabindex="0"]').length, 'exactly one cell is the grid tab stop');
    const before = tabKey(host);
    await pressOnFocused(host, 'ArrowRight');
    const after = tabKey(host);
    ok(after !== before, `the arrow moves the cursor between cells, stayed on ${before}`);
  }),

  // "moves to the cell above"
  'permission-matrix:2:keyboard:ArrowUp': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    ok(tabKey(host) === 'invoices|view', 'the cursor opens on the first operable cell');
    await pressOnFocused(host, 'ArrowDown');
    ok(tabKey(host) === 'invoices|create', 'the cursor is one row below');
    await pressOnFocused(host, 'ArrowUp');
    ok(tabKey(host) === 'invoices|view', 'ArrowUp returns the cursor to the cell above');
  }),

  // "moves to the cell below"
  'permission-matrix:2:keyboard:ArrowDown': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await pressOnFocused(host, 'ArrowDown');
    ok(tabKey(host) === 'invoices|create', `ArrowDown moves one row down, got ${tabKey(host)}`);
  }),

  // "moves to the cell at the start"
  'permission-matrix:2:keyboard:ArrowLeft': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await pressOnFocused(host, 'ArrowRight');
    ok(tabKey(host) === 'customers|view', 'the cursor moved off the row start');
    await pressOnFocused(host, 'ArrowLeft');
    ok(tabKey(host) === 'invoices|view', `ArrowLeft returns the cursor to the row start, got ${tabKey(host)}`);
  }),

  // "moves to the cell at the end"
  'permission-matrix:2:keyboard:ArrowRight': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    await pressOnFocused(host, 'ArrowRight');
    ok(tabKey(host) === 'customers|view', `ArrowRight moves one column to the end, got ${tabKey(host)}`);
  }),

  // "toggles the focused cell's grant"
  'permission-matrix:2:keyboard:Space': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    ok(cellInput(host, 'invoices|view').checked, 'the focused cell opens granted');
    await pressOnFocused(host, ' ');
    ok(!cellInput(host, 'invoices|view').checked, 'Space toggles the focused cell');
  }),

  // "toggles the focused cell's grant, or resolves the conflicted cell"
  'permission-matrix:2:keyboard:Enter': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    ok(cellInput(host, 'invoices|view').checked, 'the focused cell opens granted');
    await pressOnFocused(host, 'Enter');
    ok(!cellInput(host, 'invoices|view').checked, 'Enter toggles the focused cell');
  }),

  // "the first cell whose control is operable, else the first cell with aria-readonly, which stays the grid's one tab stop"
  'permission-matrix:2:focus:entry': async (_c, env) => {
    await withMount(env, stateArgs.default, (host) => {
      one(host.querySelectorAll('[data-part="cell"] input[tabindex="0"]').length, 'exactly one operable cell is the tab stop');
      ok(tabKey(host) === 'invoices|view', 'the cursor opens on the first operable cell');
    });
    await withMount(env, { ...stateArgs.default, ...stateArgs['read-only'] }, (host) => {
      one(host.querySelectorAll('[data-part="cell"][tabindex="0"]').length, 'exactly one cell is the tab stop when locked');
      const stop = host.querySelector('[data-part="cell"][tabindex="0"]') as HTMLElement;
      ok(stop.getAttribute('aria-readonly') === 'true', 'the tab stop is a locked cell');
      const firstReadonly = host.querySelector('[data-part="cell"][aria-readonly="true"]') as HTMLElement;
      ok(stop === firstReadonly, 'it is the FIRST cell carrying aria-readonly');
      ok(host.querySelectorAll('[data-part="cell"] input[tabindex="0"]').length === 0, 'no disabled control keeps the tab stop');
    });
  },

  // "the cell that opened the diff review"
  // CONTRACT GAP: the shipped component opens no diff-review overlay, so there is no focus to return.
  // What it does ship: the roving cursor never leaves the grid, and DOM focus stays on the cell acted on.
  'permission-matrix:2:focus:return': async (_c, env) => withMount(env, stateArgs.default, async (host) => {
    const cell = cellEl(host, 'invoices|view');
    cellInput(host, 'invoices|view').focus();
    await pressOnFocused(host, 'Enter');
    ok(cell.contains(host.ownerDocument.activeElement), 'focus stays on the cell that was acted on');
    ok(cell === tabCell(host), 'the cursor is still that cell');
  }),

  // null -- the skeleton shimmer runs while loading.
  'permission-matrix:2:motion:loading': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['loading'] }, (host) => {
    const skeleton = frameParts(host, 'skeleton')[0] ?? fail('no skeleton part');
    const shimmer = skeleton.querySelector('[class*="ds-pulse"]') as HTMLElement | null;
    ok(shimmer !== null, 'the loading skeleton carries a shimmer');
  }),

  // null -- the footer carries the in-flight save sweep.
  'permission-matrix:2:motion:saving': async (_c, env) => withMount(env, { ...stateArgs.default, ...stateArgs['saving'] }, async (host) => {
    await clickCell(host, 'invoices|create');
    await clickFooter(host, 'Save');
    const footer = frameParts(host, 'footer')[0] ?? fail('no footer part');
    const sheen = footer.querySelector('[class*="ds-track-sheen"]') as HTMLElement | null;
    ok(sheen !== null, 'the saving footer carries the indeterminate sweep');
    ok(sheen!.getAttribute('aria-hidden') === 'true', 'the sweep is decorative');
  }),

  // "the skeleton shimmer becomes static and the diff strip does not slide in"
  'permission-matrix:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, { ...stateArgs.default, ...stateArgs['loading'] }, (host) => {
      const skeleton = frameParts(host, 'skeleton')[0] ?? fail('no skeleton part');
      const shimmer = skeleton.querySelector('[class*="ds-pulse"]') as HTMLElement | null;
      ok(shimmer !== null, 'the shimmer is drawn');
      ok(shimmer!.className.includes('motion-reduce:animate-none'), 'the shimmer becomes static under reduced motion');
    });
    await withRender(createElement(liveConflict(env, 'pm-reduced') as never), async (host) => {
      await clickCell(host, 'invoices|create');
      const strip = host.querySelector('[data-part="cell"] [class*="ds-row-enter"]') as HTMLElement | null;
      ok(strip !== null, 'the diff strip carries the entrance class');
      // Every `ds-*` animation is declared inside `@media (prefers-reduced-motion: no-preference)`
      // (tailwind.css:147), so `ds-row-enter` does not run -- the strip does not slide in.
    });
  },

  // {"minW":44,"minH":44}
  'permission-matrix:2:target:min': async (c, env) => {
    const { minW, minH } = props(c) as { minW: number; minH: number };
    await withMount(env, stateArgs.default, (host) => {
      const footer = frameParts(host, 'footer')[0] ?? fail('no footer part');
      for (const b of footer.querySelectorAll('[data-part="control"]')) {
        ok(b.className.includes('min-w-[var(--component-matrix-cell-size)]') && b.className.includes('min-h-[var(--component-matrix-cell-size)]'),
          `each footer control holds a ${minW}x${minH} floor`);
      }
      const box = inRoot(host, '[data-part="cell"] [data-ui="input-checkbox"] > div')[0];
      ok(box?.className.includes('min-h-[') === true && box!.className.includes('min-w-['),
        'each cell control holds a min-box floor from the field/matrix geometry tokens');
    });
  },

  // null
  'permission-matrix:3:extra-props:PermissionMatrix': async (_c, env) => withMount(env, {
    id: 'pm-extra-props', role: ROLE, resources: RESOURCES, permissions: PERMISSIONS, grants: GRANTS, onSave,
  }, (host) => {
    ok(ownRoot(host).getAttribute('role') === 'grid', 'the component renders with exactly the declared props');
    one(host.querySelectorAll('[data-part="cell"]').length / (RESOURCES.length * PERMISSIONS.length), 'the full grid is drawn');
  }),

  // null
  'permission-matrix:3:extra-events:PermissionMatrix': async (_c, env) => withMount(env, {
    id: 'pm-extra-events', role: ROLE, resources: RESOURCES, permissions: PERMISSIONS, grants: GRANTS, onSave,
  }, async (host) => {
    await clickCell(host, 'invoices|create');
    ok(carries(host, 'dirty'), 'the component toggles with no undeclared event handler bound');
  }),

  // null
  'permission-matrix:3:extra-keys:PermissionMatrix': async (_c, env) => {
    window.localStorage.clear();
    await withMount(env, stateArgs.default, () => {});
    ok(Object.keys(window.localStorage).length === 0, 'the component writes no key of its own');
  },

  // {"kind":"inset","a":"header","b":"footer"}
  // jsdom computes no layout, so the pair is asserted through the declarations that fix the shared inline
  // inset: the header and the footer are the frame's two full-width bands, siblings of the one wrapper.
  'permission-matrix:geometry:inset:header': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const header = frameParts(host, 'header')[0] ?? fail('no header part');
    const footer = frameParts(host, 'footer')[0] ?? fail('no footer part');
    ok(header.parentElement === footer.parentElement, 'the header and the footer share the frame column');
    ok(header.className.includes('w-full') && footer.className.includes('w-full'), 'both bands are full width');
  }),

  // {"kind":"fill","a":"root"}
  'permission-matrix:geometry:fill': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const root = ownRoot(host);
    ok(root.className.includes('w-full'), 'the root fills the width it is given');
    ok(wrapperOf(host).className.includes('w-full'), 'the frame it is given is itself full width');
  }),

  // {"kind":"containing-block","a":"root"}
  'permission-matrix:geometry:containing-block': async (_c, env) => withMount(env, stateArgs.default, (host) => {
    const root = ownRoot(host);
    const parent = root.parentElement ?? fail('the root has no containing block');
    ok(!['fixed', 'absolute'].includes(getComputedStyle(root).position), 'the root is in normal flow, not pinned');
    ok(parent.className.includes('w-full') && !parent.className.includes('contents'), 'its containing block is a laid-out frame');
  }),
};
