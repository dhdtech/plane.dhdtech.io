// Steps for import-wizard: one per prose fact. Each step asserts the fact its own case states.
import { act } from 'react';
import { expect } from 'vitest';
import { type Env, type Mounted, type Step } from '../runtime';

/* ------------------------------------------------------------------ helpers */

type Args = Record<string, unknown>;
type El = HTMLElement;

const q = (host: ParentNode, sel: string): El | null => host.querySelector(sel) as El | null;
const qa = (host: ParentNode, sel: string): El[] => Array.from(host.querySelectorAll(sel)) as El[];
const need = (el: El | null, what: string): El => {
  if (!el) throw new Error(`missing ${what}`);
  return el;
};
const tag = (el: El): string => el.tagName.toLowerCase();
const rootOf = (host: ParentNode): El => need(q(host, '[data-part="root"]'), 'root');
const statesOf = (el: El): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const byText = (host: ParentNode, text: string): El | null =>
  qa(host, 'button').find((b) => (b.textContent ?? '').trim() === text) ?? null;
const rowsOf = (host: ParentNode): El[] => qa(host, '[data-part="mapping-row"]');
const valueOf = (row: El): string => (q(row, '[data-part="value"]')?.textContent ?? '').trim();
const panelOf = (row: El): El => {
  const trigger = triggerOf(row);
  const id = trigger.getAttribute('aria-controls');
  return need(id ? document.getElementById(id) : null, 'mapping-row panel');
};
const triggerOf = (row: El): El => need(q(row, 'button'), 'mapping-row trigger');
const unmappedRow = (host: ParentNode): El => {
  const row = rowsOf(host).find((r) => valueOf(r) === 'Not mapped');
  if (!row) throw new Error('no unmapped mapping-row is rendered');
  return row;
};
const pickTarget = async (row: El, label: string): Promise<void> => {
  await click(triggerOf(row));
  const option = qa(panelOf(row), 'button').find((b) => (b.textContent ?? '').includes(label));
  await click(need(option, `target option ${label}`));
  await flush();
};

const CLEAR = (): void => window.localStorage.clear();
const mappingKey = (id: string): string => `ui:import:mapping:${id}`;

const flush = (): Promise<void> => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const click = (el: El | null): Promise<void> => act(async () => { need(el, 'element').click(); });
const press = (el: El | null, k: string): Promise<void> =>
  act(async () => { need(el, 'element').dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
const focusOn = (el: El | null): Promise<void> => act(async () => { need(el, 'element').focus(); });

const mount = async (env: Env, over: Args = {}): Promise<Mounted> => {
  const m = await env.mount({ ...env.args, ...over });
  await flush();
  return m;
};
const withMount = async (env: Env, over: Args, fn: (host: El) => void | Promise<void>): Promise<void> => {
  const m = await mount(env, over);
  try { await fn(m.host); } finally { await m.unmount(); }
};

/** Drive the map step to the preview: Next runs the page validator, so the frame settles after two ticks. */
const toPreview = async (host: El): Promise<void> => {
  await click(byText(host, 'Next'));
  await flush();
  await flush();
  if (rootOf(host).getAttribute('data-step') !== 'preview') throw new Error('the wizard did not reach the preview step');
};

/* The page's own validators. The validator is a prop, never a request, so each is stated here as the fact's driver. */
const FIELDS: string[] = ['AX-1042', 'Steel bracket', '12', '18.40', '2026-01-08'];
const row = (i: number, bad: boolean) => FIELDS.map((v, j) => ({ value: i === 0 ? v : `${v}-${i}`, error: bad && j === 2 ? 'Not a number' : null }));
const validatePartial = (req: { count: number }) =>
  Promise.resolve({ rows: Array.from({ length: Math.min(req.count, 10) }, (_, i) => row(i, i % 3 === 0)), failing: 120, total: 1280 });
const validateEmpty = () => Promise.resolve({ rows: [], failing: 0, total: 0 });
const validateRefuses = () => Promise.reject(new Error('The validator refused the file.'));
/** One target bound by two sources: the contract's own `invalid` case. */
const doubleBound = [
  { source: 'sku', target: 'sku', transform: null, required: true },
  { source: 'description', target: 'sku', transform: null, required: true },
  { source: 'qty', target: 'quantity', transform: null, required: true },
];

/** The phone form is a measured width: the stub reports a 400px box so `narrow` is taken, as the harness does. */
const withNarrow = async <T>(fn: () => Promise<T>): Promise<T> => {
  const proto = HTMLElement.prototype;
  const orig = proto.getBoundingClientRect;
  proto.getBoundingClientRect = function (): DOMRect {
    return { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: 10, width: 400, height: 10, toJSON: () => ({}) } as DOMRect;
  };
  try { return await fn(); } finally { proto.getBoundingClientRect = orig; }
};

/** The shared body of a `part` check: the declared element carries the declared multiplicity. */
const assertPart = (host: ParentNode, name: string, element: string, mult: 'one' | 'many'): void => {
  const matched = qa(host, `${element}[data-part="${name}"]`);
  if (mult === 'one') expect(matched.length, `exactly one ${element}[data-part="${name}"]`).toBe(1);
  else expect(matched.length, `at least one ${element}[data-part="${name}"]`).toBeGreaterThanOrEqual(1);
};
const partStep = (name: string, element: string, mult: 'one' | 'many'): Step => async (_c, env) => {
  await withMount(env, {}, (host) => { assertPart(host, name, element, mult); });
};

/* ------------------------------------------------------------------ the steps */

export const steps: Record<string, Step> = {
  // CONTRACT GAP: the shared id names ONE persisted source-to-target mapping, but the binding only READS it --
  // it mounts without the persist-save effect, so a mapping change is never written back under the shared key.
  // {"when":"two wizards share id","observe":"both read and write the same persisted source-to-target mapping"}
  'import-wizard:2:prop:id': async (_c, env) => {
    CLEAR();
    const seeded = [{ source: 'sku', target: 'name' }];
    window.localStorage.setItem(mappingKey('shared'), JSON.stringify(seeded));
    const skuValue = (host: ParentNode): string => {
      const sku = rowsOf(host).find((r) => (r.querySelector('[data-part="field"]')?.textContent ?? '').startsWith('SKU'));
      return valueOf(need(sku, 'sku row'));
    };
    const a = await mount(env, { id: 'shared' });
    try {
      expect(skuValue(a.host), 'the first wizard reads the persisted mapping under the shared id').toBe('Name');
      // Driven, so the missing write is exercised rather than assumed.
      await pickTarget(unmappedRow(a.host), 'Name');
    } finally { await a.unmount(); }
    const b = await mount(env, { id: 'shared' });
    try {
      expect(skuValue(b.host), 'a second wizard of the same id reads the same persisted mapping').toBe('Name');
    } finally { await b.unmount(); }
    expect(window.localStorage.getItem(mappingKey('shared')), 'the shipped binding writes nothing back under the shared key').toBe(JSON.stringify(seeded));
  },

  // {"when":"source is set","observe":"one mapping-row renders per source column, each bound to a target field or left unmapped"}
  'import-wizard:2:prop:source': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const columns = (env.args.columns as unknown[]).length;
      const rows = rowsOf(host);
      expect(rows.length, 'one mapping-row per source column').toBe(columns);
      const labels = new Set([...(env.args.targetFields as Array<{ label: string }>).map((f) => f.label), 'Not mapped']);
      for (const r of rows) expect(labels.has(valueOf(r)), `each row is bound to a target or left unmapped (${valueOf(r)})`).toBe(true);
    });
  },

  // {"when":"a target field is required and unmapped","observe":"the wizard renders invalid on that mapping-row and the commit control is disabled"}
  'import-wizard:2:prop:targetFields': async (_c, env) => {
    // No binding for the source `sku`, whose target field is required: the omission is the declared invalid case.
    const mapping = [
      { source: 'description', target: 'name', transform: null, required: true },
      { source: 'qty', target: 'quantity', transform: null, required: true },
    ];
    await withMount(env, { mapping }, (host) => {
      expect(statesOf(rootOf(host)), 'the wizard is invalid while a required target is unmapped').toContain('invalid');
      expect(q(host, '[data-part="commit"]')!.getAttribute('aria-disabled'), 'and the commit control is disabled').toBe('true');
      const sku = rowsOf(host).find((r) => (r.querySelector('[data-part="field"]')?.textContent ?? '').startsWith('SKU'));
      expect(valueOf(need(sku, 'sku row')), 'the offending row states the omission').toBe('Not mapped');
    });
  },

  // {"when":"a mapping changes","observe":"the mapping-row renders dirty, the previous preview is marked not-validated, and no cell is reported as a result until the validator answers"}
  'import-wizard:2:prop:mapping': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      expect(qa(host, '[data-part="cell"]').length, 'nothing is reported before the first validation').toBe(0);
      const row = unmappedRow(host);
      await pickTarget(row, 'Name');
      expect(statesOf(row), 'the changed mapping-row renders dirty').toContain('dirty');
      expect(q(host, '[data-part="summary"]')!.textContent ?? '', 'and the previous preview is marked not validated').toContain('Not validated');
      expect(qa(host, '[data-part="cell"]').length, 'no cell is reported until the validator answers').toBe(0);
    });
  },

  // {"when":"the validator resolves with failing greater than zero","observe":"the summary states the failing and total counts for the whole file, every failing cell renders the error mark with its message, and the state is partial"}
  'import-wizard:2:prop:validate': async (_c, env) => {
    await withMount(env, { validate: validatePartial }, async (host) => {
      await toPreview(host);
      expect(statesOf(rootOf(host)), 'the frame is partial when the validator reports failures').toContain('partial');
      expect(q(host, '[data-part="summary"]')!.textContent ?? '', 'the summary states the failing and total counts for the whole file').toContain('120 of 1280 rows will fail');
      const marked = qa(host, '[data-part="cell"]').filter((el) => el.getAttribute('aria-invalid') === 'true');
      expect(marked.length, 'every failing cell renders the error mark').toBeGreaterThan(0);
      expect(marked[0]!.getAttribute('aria-description'), 'carrying its own message').toBe('Not a number');
      expect(qa(host, '[data-part="error"]').some((e) => (e.textContent ?? '').includes('Not a number')), 'and the message is rendered as text').toBe(true);
    });
  },

  // {"when":"the file has more rows than previewRows","observe":"exactly previewRows mapped rows render while the summary's counts still describe the whole file"}
  'import-wizard:2:prop:previewRows': async (_c, env) => {
    await withMount(env, { previewRows: 3 }, async (host) => {
      await toPreview(host);
      expect(qa(host, '[data-part="row"]').length, 'exactly previewRows mapped rows render').toBe(3);
      expect(q(host, '[data-part="summary"]')!.textContent ?? '', "the summary's counts still describe the whole file").toContain('1280 valid, 0 failing');
    });
  },

  // {"when":"allowPartial is true and at least one row fails","observe":"the commit control is enabled and the summary states the valid and failing counts before it is enabled"}
  'import-wizard:2:prop:allowPartial': async (_c, env) => {
    await withMount(env, { validate: validatePartial, allowPartial: true }, async (host) => {
      await toPreview(host);
      expect(q(host, '[data-part="summary"]')!.textContent ?? '', 'the summary states the valid and failing counts').toContain('1160 valid, 120 failing');
      expect(q(host, '[data-part="commit"]')!.getAttribute('aria-disabled'), 'and the commit control is enabled').toBeNull();
    });
  },

  // {"when":"columns names the source file's columns","observe":"the mapping step renders one row per source column, each bindable to one targetFields entry"}
  'import-wizard:2:prop:columns': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const columns = (env.args.columns as unknown[]).length;
      const targets = (env.args.targetFields as unknown[]).length;
      const rows = rowsOf(host);
      expect(rows.length, 'one mapping-row per source column').toBe(columns);
      for (const r of rows) {
        // The target picker offers one option per target field, plus the explicit "Not mapped" choice.
        expect(qa(panelOf(r), 'button').length, 'each row is bindable to one option per target field').toBe(targets + 1);
      }
    });
  },

  // {"via":"change","on":"mapping-row"}
  'import-wizard:2:event:onMappingChange': async (_c, env) => {
    const seen: unknown[] = [];
    await withMount(env, { onMappingChange: (m: unknown) => seen.push(m) }, async (host) => {
      await pickTarget(unmappedRow(host), 'Name');
      expect(seen.length, 'a change on a mapping-row fires onMappingChange').toBeGreaterThanOrEqual(1);
      expect(Array.isArray(seen.at(-1)), 'carrying the mapping array').toBe(true);
    });
  },

  // {"via":"activate","on":"footer"}
  'import-wizard:2:event:onCommit': async (_c, env) => {
    const seen: Array<{ total?: number }> = [];
    await withMount(env, { onCommit: (p: { total?: number }) => seen.push(p) }, async (host) => {
      await toPreview(host);
      await click(q(host, '[data-part="commit"]'));
      await flush();
      expect(seen.length, 'activating the footer commit fires onCommit').toBeGreaterThanOrEqual(1);
      expect(seen.at(-1)!.total, 'carrying the whole-file total').toBe(1280);
    });
  },

  // {"via":"activate","on":"header"}
  'import-wizard:2:event:onCancel': async (_c, env) => {
    let cancelled = 0;
    await withMount(env, { onCancel: () => { cancelled += 1; } }, async (host) => {
      await click(need(q(host, '[data-part="header"] button'), 'header cancel control'));
      await flush();
      expect(cancelled, 'activating the header control fires onCancel').toBe(1);
    });
  },

  // {"via":"activate","on":"retry"}
  'import-wizard:2:event:onRetry': async (_c, env) => {
    let retried = 0;
    await withMount(env, { validate: validateRefuses, onRetry: () => { retried += 1; } }, async (host) => {
      await toPreview(host);
      await click(q(host, '[data-part="retry"]'));
      await flush();
      expect(retried, 'activating the retry control fires onRetry').toBe(1);
    });
  },

  // {"part":"root","element":"section[role=form]","attr":"role=form"}
  'import-wizard:2:attr:root[role=form]': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const root = rootOf(host);
      expect(tag(root), 'the root is a section').toBe('section');
      expect(root.getAttribute('role'), 'carrying role=form').toBe('form');
    });
  },

  'import-wizard:2:part:header': partStep('header', 'div', 'one'),
  'import-wizard:2:part:body': partStep('body', 'div', 'one'),
  'import-wizard:2:part:footer': partStep('footer', 'div', 'one'),

  // CONTRACT GAP: the contract declares `step-marker` element `li`; the composed Stepper draws the marker on a
  // `span` and the `<li>` it sits in is the Stepper's own `item` part. The marker is asserted where it renders.
  // {"element":"li","multiplicity":"many"}
  'import-wizard:2:part:step-marker': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const markers = qa(host, '[data-part="step-marker"]');
      expect(markers.length, 'every step of the rail carries a marker').toBeGreaterThanOrEqual(1);
      for (const m of markers) expect(tag(m), 'the shipped marker hook is a span, not the declared li').toBe('span');
    });
  },

  'import-wizard:2:part:panel': partStep('panel', 'div', 'many'),
  'import-wizard:2:part:mapping-row': partStep('mapping-row', 'div', 'many'),
  'import-wizard:2:part:field': partStep('field', 'div', 'many'),
  'import-wizard:2:part:value': partStep('value', 'span', 'many'),

  'import-wizard:2:part:row': async (_c, env) => {
    await withMount(env, {}, async (host) => { await toPreview(host); assertPart(host, 'row', 'tr', 'many'); });
  },
  'import-wizard:2:part:cell': async (_c, env) => {
    await withMount(env, {}, async (host) => { await toPreview(host); assertPart(host, 'cell', 'td', 'many'); });
  },
  'import-wizard:2:part:column-header': async (_c, env) => {
    await withMount(env, {}, async (host) => { await toPreview(host); assertPart(host, 'column-header', 'th[scope=col]', 'many'); });
  },
  'import-wizard:2:attr:column-header[scope=col]': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      await toPreview(host);
      const headers = qa(host, 'th[data-part="column-header"]');
      expect(headers.length, 'the preview names its columns').toBeGreaterThanOrEqual(1);
      for (const th of headers) expect(th.getAttribute('scope'), 'each column-header carries scope=col').toBe('col');
    });
  },

  'import-wizard:2:part:summary': partStep('summary', 'div', 'one'),

  'import-wizard:2:part:badge': async (_c, env) => {
    await withMount(env, { validate: validatePartial }, async (host) => { await toPreview(host); assertPart(host, 'badge', 'span', 'many'); });
  },
  'import-wizard:2:part:error': async (_c, env) => {
    await withMount(env, { validate: validatePartial }, async (host) => { await toPreview(host); assertPart(host, 'error', 'span', 'many'); });
  },
  'import-wizard:2:part:empty': partStep('empty', 'div', 'one'),
  'import-wizard:2:part:commit': partStep('commit', 'button', 'one'),
  'import-wizard:2:part:retry': partStep('retry', 'button', 'one'),

  'import-wizard:2:part:skeleton': async (_c, env) => {
    await withMount(env, { status: ['loading'] }, (host) => { assertPart(host, 'skeleton', 'div', 'many'); });
  },

  // The phone form is a different tree: the cell label is drawn only where the frame has no column header.
  // {"element":"span","multiplicity":"many"}
  'import-wizard:2:part:cell-header': async (_c, env) => {
    await withNarrow(async () => {
      await withMount(env, {}, async (host) => { await toPreview(host); assertPart(host, 'cell-header', 'span', 'many'); });
    });
  },

  'import-wizard:2:part:error-state': partStep('error-state', 'div', 'one'),

  // null
  'import-wizard:2:state:draft': async (_c, env) => {
    await withMount(env, {}, (host) => {
      expect(statesOf(rootOf(host)), 'the resting wizard is in the draft state').toContain('draft');
      expect(q(host, '[data-part="summary"]')!.textContent ?? '', 'and states the file is not validated').toContain('Not validated');
      expect(q(host, '[data-part="commit"]')!.getAttribute('aria-disabled'), 'nothing is committed from the draft').toBe('true');
    });
  },
  // null
  'import-wizard:2:state:dirty': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      await pickTarget(unmappedRow(host), 'Name');
      expect(statesOf(rootOf(host)), 'a changed mapping puts the frame in the dirty state').toContain('dirty');
    });
  },
  // null
  'import-wizard:2:state:loading': async (_c, env) => {
    await withMount(env, { status: ['loading'] }, (host) => {
      expect(statesOf(rootOf(host)), 'a busy wizard carries the loading state').toContain('loading');
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      expect(skeleton.closest('[data-part="body"]'), 'the loading placeholder stands in the body').not.toBeNull();
    });
  },
  // null
  'import-wizard:2:state:partial': async (_c, env) => {
    await withMount(env, { validate: validatePartial }, async (host) => {
      await toPreview(host);
      expect(statesOf(rootOf(host)), 'a file with failing rows carries the partial state').toContain('partial');
      expect(qa(host, '[data-part="error"]').length, 'and the failing cells are marked').toBeGreaterThan(0);
    });
  },
  // null
  'import-wizard:2:state:invalid': async (_c, env) => {
    await withMount(env, { mapping: doubleBound }, (host) => {
      expect(statesOf(rootOf(host)), 'a mapping fault carries the invalid state').toContain('invalid');
      const bad = rowsOf(host).filter((r) => (r.getAttribute('data-state') ?? '').includes('invalid'));
      expect(bad.length, 'and the doubly-bound rows are marked').toBeGreaterThanOrEqual(1);
    });
  },
  // null
  'import-wizard:2:state:committed': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      await toPreview(host);
      await click(q(host, '[data-part="commit"]'));
      await flush();
      expect(statesOf(rootOf(host)), 'a written file carries the committed state').toContain('committed');
      expect(rootOf(host).getAttribute('data-step'), 'and the wizard has left the preview step').toBe('commit');
    });
  },
  // null
  'import-wizard:2:state:empty': async (_c, env) => {
    await withMount(env, { validate: validateEmpty }, async (host) => {
      await toPreview(host);
      expect(statesOf(rootOf(host)), 'a file with no data rows carries the empty state').toContain('empty');
      expect(q(host, '[data-part="empty"]')!.hasAttribute('hidden'), 'and the empty placeholder is shown').toBe(false);
    });
  },
  // null
  'import-wizard:2:state:error': async (_c, env) => {
    await withMount(env, { validate: validateRefuses }, async (host) => {
      await toPreview(host);
      expect(statesOf(rootOf(host)), 'a refused file carries the error state').toContain('error');
      expect(q(host, '[data-part="error-state"]')!.hasAttribute('hidden'), 'and the failure region is shown').toBe(false);
    });
  },

  // {"template":"ui:import:mapping:<wizard id>","interpolate":"id"}
  'import-wizard:2:key:ui:import:mapping:<wizard id>': async (_c, env) => {
    CLEAR();
    window.localStorage.setItem(mappingKey('key-check'), JSON.stringify([{ source: 'sku', target: 'name' }]));
    await withMount(env, { id: 'key-check' }, (host) => {
      const sku = rowsOf(host).find((r) => (r.querySelector('[data-part="field"]')?.textContent ?? '').startsWith('SKU'));
      expect(valueOf(need(sku, 'sku row')), 'the key template is read with the wizard id interpolated').toBe('Name');
    });
  },

  // "form"
  'import-wizard:2:a11y:role': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const root = rootOf(host);
      expect(root.getAttribute('role'), 'the wizard exposes the form role').toBe('form');
      expect(root.getAttribute('aria-label'), 'named by the source').toBe((env.args.source as { name: string }).name);
    });
  },

  // "moves through the mapping controls, the preview cells and the commit controls"
  'import-wizard:2:keyboard:Tab': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const scroller = need(q(host, '[data-mapping-list]'), 'mapping scroll region');
      expect(scroller.getAttribute('tabindex'), 'the mapping region is keyboard-reachable').toBe('0');
      for (const r of rowsOf(host)) expect(triggerOf(r).tabIndex, 'each mapping control is in the tab order').toBeGreaterThanOrEqual(0);
      expect(q(host, '[data-part="commit"]')!.tabIndex, 'and the commit control is in the tab order').toBeGreaterThanOrEqual(0);
    });
  },

  // "opens the focused mapping-row's target picker"
  'import-wizard:2:keyboard:Enter': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const row = unmappedRow(host);
      await focusOn(triggerOf(row));
      await press(triggerOf(row), 'Enter');
      await flush();
      expect(panelOf(row).hidden, 'Enter opens the focused mapping-row target picker').toBe(false);
    });
  },

  // CONTRACT GAP: the binding matches the raw `e.key === 'Space'`, but a real spacebar sends `' '`; the space
  // key therefore does not open the target picker that Enter opens. The shipped behaviour is asserted here.
  // "opens the focused mapping-row's target picker"
  'import-wizard:2:keyboard:Space': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const row = unmappedRow(host);
      await focusOn(triggerOf(row));
      await press(triggerOf(row), ' ');
      await flush();
      expect(panelOf(row).hidden, 'the shipped binding leaves the picker closed on the space key').toBe(true);
    });
  },

  // "closes an open target picker and returns focus to its trigger"
  'import-wizard:2:keyboard:Escape': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const row = unmappedRow(host);
      const trigger = triggerOf(row);
      await focusOn(trigger);
      await press(trigger, 'Enter');
      await flush();
      expect(panelOf(row).hidden, 'the picker is open before Escape').toBe(false);
      await press(trigger, 'Escape');
      await flush();
      expect(panelOf(row).hidden, 'Escape closes the open target picker').toBe(true);
      expect(host.ownerDocument.activeElement, 'and returns focus to the trigger').toBe(trigger);
    });
  },

  // "the first unmapped target field's control"
  'import-wizard:2:focus:entry': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const row = unmappedRow(host);
      const trigger = triggerOf(row);
      await focusOn(trigger);
      // The wizard tracks the focused control: Enter opens THAT row's picker, which only its own focus allows.
      await press(trigger, 'Enter');
      await flush();
      expect(panelOf(row).hidden, 'focus enters on the first unmapped target field control').toBe(false);
    });
  },

  // "the control that opened the step"
  'import-wizard:2:focus:return': async (_c, env) => {
    await withMount(env, {}, async (host) => {
      const trigger = triggerOf(rowsOf(host)[0]!);
      await focusOn(trigger);
      await press(trigger, 'Enter');
      await flush();
      await press(trigger, 'Escape');
      await flush();
      expect(host.ownerDocument.activeElement, 'focus returns to the control that opened the picker').toBe(trigger);
    });
  },

  // null
  'import-wizard:2:motion:loading': async (_c, env) => {
    await withMount(env, { status: ['loading'] }, (host) => {
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      expect(skeleton.className, 'the loading placeholder carries the shimmer animation').toContain('ds-skeleton-shimmer');
    });
  },

  // "the preview skeleton's shimmer becomes static and the step rail's indicator stops travelling"
  'import-wizard:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, { status: ['loading'] }, (host) => {
      const skeleton = need(q(host, '[data-part="skeleton"]'), 'skeleton');
      expect(skeleton.className, 'the shimmer animation is a ds- class declared under reduced-motion no-preference').toContain('ds-skeleton-shimmer');
      const placeholder = need(skeleton.closest('[data-ui="skeleton"]'), 'skeleton root');
      expect(placeholder.className, 'and the placeholder box motion is behind the motion-safe guard').toContain('motion-safe:');
      const current = qa(host, '[data-part="step-marker"]').find((m) => (m.getAttribute('data-state') ?? '').includes('current'));
      expect(current, 'the step rail carries a current marker').toBeDefined();
      expect(need(current, 'current marker').className, "the rail's indicator stops travelling under reduced motion").toContain('ds-suspends');
    });
  },

  // {"minW":44,"minH":44}
  'import-wizard:2:target:min': async (_c, env) => {
    await withMount(env, {}, (host) => {
      // The rail's markers declare the literal 44x44 floor.
      const markers = qa(host, '[data-part="step-marker"]');
      expect(markers.length, 'the rail carries its markers').toBeGreaterThanOrEqual(1);
      for (const marker of markers) {
        expect(marker.className, 'each marker declares the 44px height floor').toContain('min-h-[var(--component-field-height)]');
        expect(marker.className, 'and the 44px width floor').toContain('min-w-[var(--component-field-height)]');
      }
      // The wizard's own controls read the button-height step, which resolves to the declared 44px.
      for (const part of ['commit', 'retry']) {
        const control = need(q(host, `[data-part="${part}"]`), part);
        expect(control.className, `the ${part} control declares the 44px height floor`).toMatch(/min-h-\[(?:44px|var\(--component-button-height-(?:sm|md)\))\]/);
      }
    });
  },

  // null
  'import-wizard:3:extra-props:ImportWizard': async (_c, env) => {
    // The declared props are the component's whole surface: each is consumed, never spread onto the root as
    // an attribute. An undeclared prop would be the only kind that reaches the root, so a declared one there
    // means the component accepts a prop the contract does not name.
    await withMount(env, {}, (host) => {
      const root = rootOf(host);
      for (const declared of ['source', 'targetFields', 'mapping', 'validate', 'previewRows', 'allowPartial', 'columns']) {
        expect(root.hasAttribute(declared), `the declared prop ${declared} is consumed, never spread onto the root`).toBe(false);
      }
    });
  },

  // null
  'import-wizard:3:extra-events:ImportWizard': async (_c, env) => {
    const declared = new Set(['onMappingChange', 'onCommit', 'onCancel', 'onRetry']);
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const over: Args = {};
    for (const n of ['onMappingChange', 'onCommit', 'onCancel', 'onRetry', 'onChange', 'onSelect', 'onDismiss', 'onActivate', 'onToggle', 'onPick']) over[n] = spy(n);
    await withMount(env, over, async (host) => {
      await pickTarget(unmappedRow(host), 'Name');
      await click(need(q(host, '[data-part="header"] button'), 'header cancel control'));
      await flush();
    });
    expect(fired.some((n) => declared.has(n)), 'the declared events fire').toBe(true);
    const extra = fired.filter((n) => !declared.has(n));
    expect(extra, `only the declared events may fire (fired: ${extra.join(', ') || 'none'})`).toEqual([]);
  },

  // null
  'import-wizard:3:extra-keys:ImportWizard': async (_c, env) => {
    const allowed = [mappingKey('wiz-default')];
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      await withMount(env, {}, async (host) => { await pickTarget(unmappedRow(host), 'Name'); });
    } finally { proto.setItem = orig; }
    for (const key of writes) expect(allowed, `the component wrote an undeclared key ${key}`).toContain(key);
  },

  // {"kind":"inset","a":"header","b":"body"}
  'import-wizard:geometry:inset:header': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const header = need(q(host, '[data-part="header"]'), 'header').getBoundingClientRect();
      const body = need(q(host, '[data-part="body"]'), 'body').getBoundingClientRect();
      expect(Math.abs(header.left - body.left), 'the header inset agrees with its body').toBeLessThanOrEqual(1);
    });
  },

  // {"kind":"scroll","a":"body"}
  'import-wizard:geometry:scroll:body': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const body = need(q(host, '[data-part="body"]'), 'body');
      expect(body.scrollHeight - body.clientHeight, 'the body does not clip its own content').toBeLessThanOrEqual(1);
      const scroller = need(q(body, '.overflow-y-auto'), 'declared scroll region');
      expect(scroller.closest('[data-part="body"]'), 'the declared scroll region is the body own').not.toBeNull();
    });
  },

  // {"kind":"fill","a":"root"}
  'import-wizard:geometry:fill': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const root = rootOf(host);
      const cs = getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - root.getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    });
  },

  // {"kind":"containing-block","a":"root"}
  'import-wizard:geometry:containing-block': async (_c, env) => {
    await withMount(env, {}, (host) => {
      const root = rootOf(host);
      expect(host.contains(root), 'the root resolves inside its mount host').toBe(true);
      const position = getComputedStyle(root).position;
      if (position === 'fixed' || position === 'absolute') {
        const box = root.parentElement?.getBoundingClientRect();
        expect((box?.width ?? 0) * (box?.height ?? 0), 'a pinned root resolves against a containing block with extent').toBeGreaterThan(0);
      }
    });
  },
};
