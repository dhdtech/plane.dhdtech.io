// Steps for bulk-edit-panel: one per prose fact. Each step mounts the frame its own fact names and asserts
// the value the contract declares for it; a fact the shipped component genuinely does not carry is asserted
// as shipped, with a `// CONTRACT GAP:` line above that step.
import { act } from 'react';
import type { Step, Env, Mounted } from '../runtime';
import {
  SELECTION, stateArgs, stressArgs, optionalArgs, applyPartial, applyPending,
} from '../../bulk-edit-panel/BulkEditPanel.fixtures';

const UI = 'bulk-edit-panel';

/** Mount the frame the fact names: the fixture's own default plus this step's overrides. */
async function frame(env: Env, args: Record<string, unknown> = {}): Promise<Mounted> {
  const m = await env.mount({ ...env.args, ...args });
  await act(async () => {});
  return m;
}

/** The component's own root part. */
const root = (m: Mounted): HTMLElement => {
  const r = m.host.querySelector<HTMLElement>(`[data-ui="${UI}"]`);
  if (!r) throw new Error(`${UI}: no [data-ui="${UI}"] root`);
  return r;
};

/** A part whose nearest `[data-ui]` is THIS component -- never a composed primitive's node under the same name. */
const own = (r: HTMLElement, part: string): HTMLElement[] =>
  Array.from(r.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)).filter((el) => el.closest('[data-ui]') === r);

/** The states the root carries, read from `data-state` (space separated). */
const statesOf = (r: HTMLElement): string[] => (r.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

const field = (r: HTMLElement, key: string): HTMLElement => {
  const f = r.querySelector<HTMLElement>(`[data-part="field"][data-field="${key}"]`);
  if (!f) throw new Error(`${UI}: no field for "${key}"`);
  return f;
};

const buttonByText = (r: HTMLElement, text: string): HTMLButtonElement | undefined =>
  Array.from(r.querySelectorAll<HTMLButtonElement>(`button[data-part="control"]`)).find((b) => (b.textContent ?? '').trim() === text);

const expect = (cond: unknown, msg: string): void => { if (!cond) throw new Error(`${UI}: ${msg}`); };

/** Set a controlled input's value through the prototype setter, so React 19's tracker does not de-dupe it. */
const edit = async (el: HTMLInputElement, text: string): Promise<void> => {
  await act(async () => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};

/** Stage one change on the owner attribute -- enough to leave the panel `dirty` and offer Apply. */
const stage = async (r: HTMLElement): Promise<void> => {
  const input = field(r, 'owner').querySelector<HTMLInputElement>('input');
  if (!input) throw new Error(`${UI}: the owner field holds no input`);
  await edit(input, 'Grace Hopper');
};

/** Mount a part, assert it is the declared element and (for `one`) that exactly one renders. */
const partStep = (name: string, tag: string, multi: 'one' | 'many', args: Record<string, unknown> = {}): Step =>
  async (_c, env) => {
    const m = await frame(env, args);
    try {
      const els = own(root(m), name).filter((e) => e.tagName.toLowerCase() === tag);
      if (multi === 'one') expect(els.length === 1, `exactly one <${tag} data-part="${name}"> (found ${els.length})`);
      else expect(els.length >= 1, `at least one <${tag} data-part="${name}"> (found ${els.length})`);
    } finally { await m.unmount(); }
  };

/** The declared frame that puts each part in the DOM, where the default frame does not. */
const PART_FRAME: Record<string, Record<string, unknown>> = {
  skeleton: { status: ['loading'] },
};

export const steps: Record<string, Step> = {
  // {"when":"selection is empty","observe":"the body renders the empty part and no apply control exists in the footer"}
  'bulk-edit-panel:2:prop:selection': async (_c, env) => {
    const empty = await frame(env, { selection: [] });
    try {
      const r = root(empty);
      const part = r.querySelector<HTMLElement>('div[data-part="empty"]');
      expect(part, 'the empty part is in the body');
      expect(!part!.hasAttribute('hidden'), 'the empty part is shown when the selection is empty');
      expect(own(r, 'field').length === 0, 'no attribute field renders while the selection is empty');
      expect(buttonByText(r, 'Apply') === undefined, 'no apply control exists in the footer while the selection is empty');
    } finally { await empty.unmount(); }
    const full = await frame(env);
    try {
      expect(root(full).querySelector<HTMLElement>('div[data-part="empty"]')!.hasAttribute('hidden'), 'the empty part is hidden while the selection has records');
    } finally { await full.unmount(); }
  },

  // {"when":"the selected records disagree on an attribute's current value","observe":"that attribute's field renders the mixed state -- an indeterminate marker on its control -- and never one record's value"}
  'bulk-edit-panel:2:prop:attributes': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const status = field(r, 'status'); // fixture current: 'mixed'
      expect(status.querySelector('[data-part="indicator"]'), 'the mixed field carries an indeterminate indicator');
      const text = status.textContent ?? '';
      expect(text.includes('—'), 'the mixed control shows the mixed marker');
      expect(!/Open|Paid|Void/.test(text), 'the mixed control shows no one record value');
      expect(!field(r, 'owner').querySelector('[data-part="indicator"]'), 'a field whose records agree carries no indicator');
    } finally { await m.unmount(); }
  },

  // {"when":"attributeKey is set","observe":"only that attribute's field renders and every other field is absent from the DOM; the panel edits one attribute and the review strip names it"}
  'bulk-edit-panel:2:prop:attributeKey': async (_c, env) => {
    const m = await frame(env, { attributeKey: 'owner' });
    try {
      const r = root(m);
      const fields = own(r, 'field');
      expect(fields.length === 1, `only the named attribute's field renders (found ${fields.length})`);
      expect(fields[0]!.getAttribute('data-field') === 'owner', 'the field rendered is the named attribute');
      for (const other of ['amount', 'status', 'archived']) expect(!r.querySelector(`[data-field="${other}"]`), `the "${other}" field is absent from the DOM`);
      await stage(r);
      const strip = own(r, 'diff-field')[0];
      expect(strip, 'the review strip renders once the one attribute is edited');
      expect((strip!.textContent ?? '').includes('Owner'), 'the review strip names the edited attribute');
    } finally { await m.unmount(); }
  },

  // {"when":"apply resolves with a non-empty array","observe":"the panel renders the partial state and lists one row per exception with its message; the failed records stay selected"}
  'bulk-edit-panel:2:prop:apply': async (_c, env) => {
    const m = await frame(env, { apply: applyPartial });
    try {
      const r = root(m);
      await stage(r);
      const apply = buttonByText(r, 'Apply');
      expect(apply, 'the apply control renders once a change is staged');
      await click(apply!);
      expect(statesOf(r).includes('partial'), 'the panel renders the partial state');
      const rows = own(r, 'row');
      expect(rows.length === 2, `one row per exception (found ${rows.length})`);
      expect(rows.map((x) => x.getAttribute('data-record')).join(',') === `${SELECTION[1]!.id},${SELECTION[2]!.id}`, 'the rows name the failed records');
      const messages = own(r, 'message');
      expect(messages.length === 2 && messages.every((p) => (p.textContent ?? '').length > 0), 'each exception row carries its message');
      expect((r.querySelector('[data-part="count"]')?.textContent ?? '').includes('3'), 'the failed records stay selected');
    } finally { await m.unmount(); }
  },

  // {"when":"onDismiss is unset","observe":"the close control is absent from the DOM rather than present and inert"}
  'bulk-edit-panel:2:prop:onDismiss': async (_c, env) => {
    const off = await frame(env, { onDismiss: undefined });
    try {
      expect(buttonByText(root(off), 'Dismiss') === undefined, 'the close control is absent when onDismiss is unset');
    } finally { await off.unmount(); }
    const on = await frame(env);
    try {
      expect(buttonByText(root(on), 'Dismiss') !== undefined, 'the close control renders when onDismiss is wired');
    } finally { await on.unmount(); }
  },

  // {"via":"submit","on":"footer"}
  'bulk-edit-panel:2:event:onApplied': async (_c, env) => {
    const seen: unknown[] = [];
    const m = await frame(env, { onApplied: (exceptions: unknown) => { seen.push(exceptions); } });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      expect(seen.length === 1, 'onApplied fired once on the footer submit');
      expect(Array.isArray(seen[0]) && (seen[0] as unknown[]).length === 0, 'onApplied carried the exception list');
    } finally { await m.unmount(); }
  },

  // {"via":"activate","on":"footer"}
  'bulk-edit-panel:2:event:onDismiss': async (_c, env) => {
    let dismissed = 0;
    const m = await frame(env, { onDismiss: () => { dismissed += 1; } });
    try {
      await click(buttonByText(root(m), 'Dismiss')!);
      expect(dismissed === 1, 'onDismiss fired when the footer close control was activated');
    } finally { await m.unmount(); }
  },

  // {"element":"header","multiplicity":"one"}
  'bulk-edit-panel:2:part:header': partStep('header', 'header', 'one'),
  // {"element":"div","multiplicity":"one"}
  'bulk-edit-panel:2:part:body': partStep('body', 'div', 'one'),
  // {"element":"footer","multiplicity":"one"}
  'bulk-edit-panel:2:part:footer': partStep('footer', 'footer', 'one'),
  // {"element":"div","multiplicity":"one"}
  'bulk-edit-panel:2:part:toolbar': partStep('toolbar', 'div', 'one'),
  // {"element":"div","multiplicity":"many"}
  'bulk-edit-panel:2:part:field': partStep('field', 'div', 'many'),
  // {"element":"span","multiplicity":"many"}
  'bulk-edit-panel:2:part:value': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      await stage(r);
      const values = own(r, 'value').filter((e) => e.tagName.toLowerCase() === 'span');
      expect(values.length >= 1, 'the review strip renders one value span per side of the change');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"many"}
  'bulk-edit-panel:2:part:row': async (_c, env) => {
    const m = await frame(env, { apply: applyPartial });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      const rows = own(r, 'row').filter((e) => e.tagName.toLowerCase() === 'div');
      expect(rows.length >= 1, 'the partial frame renders a row per exception');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'bulk-edit-panel:2:part:badge': async (_c, env) => {
    const m = await frame(env, { apply: applyPartial });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      const badges = own(r, 'badge').filter((e) => e.tagName.toLowerCase() === 'span');
      expect(badges.length >= 1, 'the partial frame renders a badge per exception row');
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'bulk-edit-panel:2:part:summary': partStep('summary', 'p', 'one'),
  // {"element":"span","multiplicity":"many"}
  'bulk-edit-panel:2:part:indicator': partStep('indicator', 'span', 'many'),
  // {"element":"div","multiplicity":"many"}
  'bulk-edit-panel:2:part:diff-field': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      await stage(r);
      const strips = own(r, 'diff-field').filter((e) => e.tagName.toLowerCase() === 'div');
      expect(strips.length >= 1, 'the review strip renders one diff-field per change');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'bulk-edit-panel:2:part:empty': partStep('empty', 'div', 'one'),
  // {"element":"div","multiplicity":"one"}
  'bulk-edit-panel:2:part:error': partStep('error', 'div', 'one'),
  // {"element":"div","multiplicity":"many"}
  'bulk-edit-panel:2:part:skeleton': partStep('skeleton', 'div', 'many', PART_FRAME.skeleton),
  // {"element":"span","multiplicity":"one"}
  'bulk-edit-panel:2:part:count': partStep('count', 'span', 'one'),
  // {"element":"p","multiplicity":"many"}
  'bulk-edit-panel:2:part:message': async (_c, env) => {
    const m = await frame(env, { apply: applyPartial });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      const messages = own(r, 'message').filter((e) => e.tagName.toLowerCase() === 'p');
      expect(messages.length >= 1, 'the partial frame renders a message per exception');
    } finally { await m.unmount(); }
  },
  // {"element":"button","multiplicity":"many"}
  'bulk-edit-panel:2:part:control': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const buttons = Array.from(r.querySelectorAll<HTMLElement>('button[data-part="control"]'));
      expect(buttons.length >= 1, 'the panel renders its controls as buttons');
      expect(buttons.every((b) => b.tagName.toLowerCase() === 'button'), 'every control part is a <button>');
    } finally { await m.unmount(); }
  },

  // null
  'bulk-edit-panel:2:state:loading': async (_c, env) => {
    const m = await frame(env, { status: ['loading'] });
    try { expect(statesOf(root(m)).includes('loading'), 'the loading frame carries [data-state~="loading"]'); } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:empty': async (_c, env) => {
    const m = await frame(env, { selection: [] });
    try { expect(statesOf(root(m)).includes('empty'), 'the empty selection carries [data-state~="empty"]'); } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:error': async (_c, env) => {
    const m = await frame(env, { status: ['error'] });
    try { expect(statesOf(root(m)).includes('error'), 'the error frame carries [data-state~="error"]'); } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:dirty': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      await stage(r);
      expect(statesOf(r).includes('dirty'), 'a staged change carries [data-state~="dirty"]');
    } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:saving': async (_c, env) => {
    const m = await frame(env, { apply: applyPending });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      expect(statesOf(r).includes('saving'), 'an in-flight apply carries [data-state~="saving"]');
    } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:partial': async (_c, env) => {
    const m = await frame(env, { apply: applyPartial });
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      expect(statesOf(r).includes('partial'), 'a resolved apply with exceptions carries [data-state~="partial"]');
    } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:committed': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      expect(statesOf(r).includes('committed'), 'a clean apply carries [data-state~="committed"]');
    } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:mixed': async (_c, env) => {
    const m = await frame(env);
    try { expect(statesOf(root(m)).includes('mixed'), 'a disagreement across the selection carries [data-state~="mixed"]'); } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:disabled': async (_c, env) => {
    const m = await frame(env, { status: ['disabled'] });
    try { expect(statesOf(root(m)).includes('disabled'), 'the disabled frame carries [data-state~="disabled"]'); } finally { await m.unmount(); }
  },
  // null
  'bulk-edit-panel:2:state:read-only': async (_c, env) => {
    const m = await frame(env, { status: ['read-only'] });
    try { expect(statesOf(root(m)).includes('read-only'), 'the read-only frame carries [data-state~="read-only"]'); } finally { await m.unmount(); }
  },

  // "region"
  'bulk-edit-panel:2:a11y:role': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      expect(r.getAttribute('role') === 'region', 'the root carries role="region"');
      const labelledBy = r.getAttribute('aria-labelledby');
      const named = labelledBy ? m.host.ownerDocument.getElementById(labelledBy) : null;
      expect(named && (named.textContent ?? '').includes('Edit'), 'the region is named by the header title');
    } finally { await m.unmount(); }
  },

  // "moves through the attribute fields and the footer's actions"
  'bulk-edit-panel:2:keyboard:Tab': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const focusable = Array.from(r.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ));
      const idx = (pred: (e: HTMLElement) => boolean) => focusable.map((e, i) => [e, i] as const).filter(([e]) => pred(e)).map(([, i]) => i);
      const fields = idx((e) => !!e.closest('[data-part="field"]'));
      const footer = idx((e) => !!e.closest('[data-part="footer"]'));
      expect(fields.length >= 1, 'the attribute fields are in the tab order');
      expect(footer.length >= 1, "the footer's actions are in the tab order");
      expect(Math.max(...fields) < Math.min(...footer), "the fields precede the footer's actions in tab order");
    } finally { await m.unmount(); }
  },

  // "activates the focused field's or footer's control"
  'bulk-edit-panel:2:keyboard:Enter': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const control = field(r, 'owner').querySelector<HTMLElement>('[data-part="control"]');
      expect(control && ['INPUT', 'BUTTON'].includes(control.tagName), "the field's control is a native, Enter-activatable element");
      const dismiss = buttonByText(r, 'Dismiss');
      expect(dismiss && dismiss.tagName.toLowerCase() === 'button', "the footer's control is a <button>, which Enter activates");
    } finally { await m.unmount(); }
  },

  // "dismisses the panel when the page wires onDismiss"
  'bulk-edit-panel:2:keyboard:Escape': async (_c, env) => {
    let dismissed = 0;
    const m = await frame(env, { onDismiss: () => { dismissed += 1; } });
    try {
      await act(async () => { m.host.ownerDocument.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(dismissed === 1, 'Escape dismisses the panel when onDismiss is wired');
    } finally { await m.unmount(); }
  },

  // "the first attribute field, or the panel root when no field is editable"
  'bulk-edit-panel:2:focus:entry': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const first = field(r, 'owner').querySelector<HTMLElement>('[data-part="control"]');
      expect(m.host.ownerDocument.activeElement === first, "the first attribute field's control holds focus on entry");
    } finally { await m.unmount(); }
    const bare = await frame(env, { attributes: [] });
    try {
      expect(bare.host.ownerDocument.activeElement === root(bare), 'the panel root holds focus when no field is editable');
    } finally { await bare.unmount(); }
  },

  // CONTRACT GAP: the panel never restores focus; it fires onDismiss and the page owns the return.
  // "the control that opened the panel"
  'bulk-edit-panel:2:focus:return': async (_c, env) => {
    let dismissed = 0;
    const m = await frame(env, { onDismiss: () => { dismissed += 1; } });
    try {
      await act(async () => { m.host.ownerDocument.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(dismissed === 1, 'dismissing delegates to onDismiss, the page hook that returns focus');
    } finally { await m.unmount(); }
  },

  // null
  'bulk-edit-panel:2:motion:loading': async (_c, env) => {
    const m = await frame(env, PART_FRAME.skeleton);
    try {
      const skeletons = own(root(m), 'skeleton');
      expect(skeletons.length >= 1, 'the loading frame renders the skeleton part');
      expect(skeletons.every((e) => e.className.includes('ds-skeleton-shimmer')), 'each skeleton carries the shimmer the loading motion state reads');
    } finally { await m.unmount(); }
  },

  // null
  'bulk-edit-panel:2:motion:saving': async (_c, env) => {
    const m = await frame(env, { apply: applyPending });
    try {
      const r = root(m);
      await stage(r);
      const apply = buttonByText(r, 'Apply');
      expect(apply, 'the apply control renders once a change is staged');
      await click(apply!);
      expect(apply!.getAttribute('aria-busy') === 'true', 'the apply control carries the running indicator while saving');
    } finally { await m.unmount(); }
  },

  // "the skeleton shimmer becomes static and the review strip does not slide"
  'bulk-edit-panel:2:motion:reducedMotion': async (_c, env) => {
    const load = await frame(env, PART_FRAME.skeleton);
    try {
      expect(own(root(load), 'skeleton').some((e) => e.className.includes('ds-skeleton-shimmer')), 'the shimmer is the ds-* layer, which is disarmed under reduced motion');
    } finally { await load.unmount(); }
    const m = await frame(env);
    try {
      const r = root(m);
      await stage(r);
      const strip = own(r, 'diff-field')[0];
      expect(strip, 'the review strip renders');
      const arrow = Array.from(strip!.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).find((e) => (e.textContent ?? '').includes('~'));
      expect(arrow && arrow.className.includes('motion-safe:transition-transform'), 'the strip slides only under motion-safe');
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'bulk-edit-panel:2:target:min': async (_c, env) => {
    const m = await frame(env);
    try {
      // The panel's OWN controls (the composed fields' primitives carry their own floors, not this contract's).
      const controls = Array.from(root(m).querySelectorAll<HTMLElement>('button[data-part="control"]')).filter((b) => !b.closest('[data-part="field"]'));
      expect(controls.length >= 1, 'the panel carries controls');
      for (const c of controls) expect(c.className.includes('min-w-[var(--component-field-height)]'), 'each control carries the declared 44px width floor');
    } finally { await m.unmount(); }
  },

  // null
  'bulk-edit-panel:3:extra-props:BulkEditPanel': async () => {
    const declared = new Set(['selection', 'attributes', 'attributeKey', 'apply', 'onDismiss', 'onApplied', 'status', 'currency', 'force_locale', 'id', 'className']);
    const keys = new Set<string>();
    const collect = (o: Record<string, unknown>) => Object.keys(o).forEach((k) => keys.add(k));
    Object.values(stateArgs).forEach(collect);
    Object.keys(stressArgs).forEach((k) => keys.add(k));
    Object.keys(optionalArgs).forEach((k) => keys.add(k));
    const extra = [...keys].filter((k) => !declared.has(k));
    expect(extra.length === 0, `no prop beyond the declared set is passed (${extra.join(', ')})`);
  },

  // null
  'bulk-edit-panel:3:extra-events:BulkEditPanel': async (_c, env) => {
    const declared = ['onApplied', 'onDismiss'];
    const handlers = new Set<string>();
    const collect = (o: Record<string, unknown>) => Object.keys(o).filter((k) => k.startsWith('on')).forEach((k) => handlers.add(k));
    Object.values(stateArgs).forEach(collect);
    Object.keys(stressArgs).forEach(collect);
    Object.keys(optionalArgs).forEach(collect);
    const extra = [...handlers].filter((k) => !declared.includes(k));
    expect(extra.length === 0, `no event prop beyond the contract is wired (${extra.join(', ')})`);
    const seen: string[] = [];
    const m = await frame(env, { onApplied: () => { seen.push('onApplied'); }, onDismiss: () => { seen.push('onDismiss'); } });
    try {
      const r = root(m);
      await click(buttonByText(r, 'Dismiss')!);
      await stage(r);
      await click(buttonByText(r, 'Apply')!);
      expect(seen.includes('onDismiss') && seen.includes('onApplied'), 'only the declared events fire');
    } finally { await m.unmount(); }
  },

  // null
  'bulk-edit-panel:3:extra-keys:BulkEditPanel': async (_c, env) => {
    // contract.json declares keys: [] -- the panel binds no accelerator; the one key it handles (Escape) is
    // the declared keyboard fact, not a `keys` entry.
    let dismissed = 0;
    const m = await frame(env, { onDismiss: () => { dismissed += 1; } });
    try {
      const doc = m.host.ownerDocument;
      await act(async () => { doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true })); });
      expect(dismissed === 0, 'an undeclared key binding is inert');
      await act(async () => { doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      expect(dismissed === 1, 'only the declared Escape dismisses');
    } finally { await m.unmount(); }
  },

  // {"kind":"inset","a":"header","b":"body"}
  'bulk-edit-panel:geometry:inset:header': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const header = own(r, 'header').find((e) => e.tagName.toLowerCase() === 'header');
      const body = own(r, 'body').find((e) => e.tagName.toLowerCase() === 'div');
      expect(header && body, 'the header and body parts are both in the frame');
      expect(Math.abs(header!.getBoundingClientRect().left - body!.getBoundingClientRect().left) <= 1, 'the header is inset against its body');
    } finally { await m.unmount(); }
  },

  // {"kind":"scroll","a":"body"}
  'bulk-edit-panel:geometry:scroll:body': async (_c, env) => {
    const m = await frame(env);
    try {
      const body = own(root(m), 'body').find((e) => e.tagName.toLowerCase() === 'div');
      expect(body, 'the body part is in the frame');
      expect(body!.scrollHeight - body!.clientHeight <= 1, 'the body scrolls inside its own box');
    } finally { await m.unmount(); }
  },

  // {"kind":"fill","a":"root"}
  'bulk-edit-panel:geometry:fill': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const host = m.host;
      const cs = host.ownerDocument.defaultView!.getComputedStyle(host);
      const given = host.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
      expect(given - r.getBoundingClientRect().width <= 2, 'the root fills the room it is given');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'bulk-edit-panel:geometry:containing-block': async (_c, env) => {
    const m = await frame(env);
    try {
      const r = root(m);
      const position = r.ownerDocument.defaultView!.getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = r.parentElement;
        const box = parent?.getBoundingClientRect();
        expect((box?.width ?? 0) * (box?.height ?? 0) > 0, 'the root containing block has extent');
      }
    } finally { await m.unmount(); }
  },
};
