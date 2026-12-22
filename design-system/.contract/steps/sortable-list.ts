// Steps for sortable-list: pointer drag, keyboard reorder, cancellation, drop zones, preview and live announcements.
import { act } from 'react';
import type { Env, Step } from '../runtime';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: ParentNode): HTMLElement => host.querySelector('[data-ui="sortable-list"]') as HTMLElement;
const partsOf = (host: ParentNode, name: string): HTMLElement[] => [...host.querySelectorAll(`[data-part="${name}"]`)] as HTMLElement[];
const itemsOf = (host: ParentNode): HTMLElement[] => [...host.querySelectorAll('[data-part="item"]')] as HTMLElement[];
const handleOf = (host: ParentNode, id: string): HTMLElement => host.querySelector(`[data-part="item"][data-id="${id}"] [data-part="handle"]`) as HTMLElement;
const ITEMS = [{ id: 'a', label: 'Item A' }, { id: 'b', label: 'Item B' }, { id: 'c', label: 'Item C' }];
const PE = (globalThis as { PointerEvent?: typeof PointerEvent }).PointerEvent ?? MouseEvent;
const pointer = async (target: EventTarget, type: string, init: Record<string, unknown> = {}): Promise<void> => {
  await act(async () => {
    target.dispatchEvent(new PE(type, { bubbles: true, cancelable: true, ...init } as EventInit));
  });
};
const mount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(m.host); } finally { await m.unmount(); }
};
const settle = async (): Promise<void> => { await act(async () => { await new Promise((r) => setTimeout(r, 5)); }); };
const startDrag = async (host: HTMLElement, id: string): Promise<void> => {
  await pointer(handleOf(host, id), 'pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
};
const moveOver = async (host: HTMLElement, id: string, clientY: number): Promise<void> => {
  const target = itemsOf(host).find((el) => el.getAttribute('data-id') === id);
  ok(target, `no item ${id}`);
  await pointer(target!, 'pointermove', { pointerId: 1, clientX: 0, clientY });
};
const drop = async (): Promise<void> => {
  await pointer(window, 'pointerup', { pointerId: 1 });
};

export const steps: Record<string, Step> = {
  'sortable-list:2:event:onReorder': async (_c, env) => {
    const seen: string[][] = [];
    await mount(env, { ...env.args, items: ITEMS, onReorder: (next: Array<{ id: string }>) => seen.push(next.map((x) => x.id)) }, async (host) => {
      await startDrag(host, 'a');
      await moveOver(host, 'c', 100);
      await drop();
      ok(seen.length === 1, `onReorder must fire once on a valid drop (got ${seen.length})`);
      ok(seen[0]?.join(',') === 'b,c,a', `dragging A below C yields b,c,a (got ${seen[0]?.join(',')})`);
    });
  },

  'sortable-list:2:part:item': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      const items = itemsOf(host);
      ok(items.length === 3, `three items render (got ${items.length})`);
      ok(items[0]!.tagName.toLowerCase() === 'div', 'item part is a div');
    });
  },

  'sortable-list:2:part:handle': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      const handles = partsOf(host, 'handle');
      ok(handles.length === 3, `one shared drag handle per item (got ${handles.length})`);
      ok(handles[0]!.tagName.toLowerCase() === 'button', 'handle is a button');
    });
  },

  'sortable-list:2:part:label': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      const labels = partsOf(host, 'label');
      ok(labels.length === 3, `one label per item (got ${labels.length})`);
      ok(labels[0]!.tagName.toLowerCase() === 'span', 'label is a span');
    });
  },

  'sortable-list:2:part:drop-indicator': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, async (host) => {
      await startDrag(host, 'a');
      await moveOver(host, 'c', 100);
      const indicators = partsOf(host, 'drop-indicator');
      ok(indicators.length === 1, `drop indicator renders for the target (got ${indicators.length})`);
      ok(indicators[0]!.tagName.toLowerCase() === 'div', 'drop indicator is a div');
      ok(indicators[0]!.getAttribute('data-position') === 'after', 'closest-edge below midpoint targets after');
    });
  },

  'sortable-list:2:part:drag-preview': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS, renderPreview: (item: { label: string }) => item.label + ' preview' }, async (host) => {
      await startDrag(host, 'a');
      const preview = partsOf(host, 'drag-preview');
      ok(preview.length === 1, `custom drag preview renders during drag (got ${preview.length})`);
      ok(preview[0]!.tagName.toLowerCase() === 'div', 'drag preview is a div');
      ok(preview[0]!.textContent === 'Item A preview', 'drag preview renders the custom preview node');
    });
  },

  'sortable-list:2:part:status': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, async (host) => {
      const status = partsOf(host, 'status');
      ok(status.length === 1, `live status region renders once (got ${status.length})`);
      ok(status[0]!.tagName.toLowerCase() === 'span', 'status is a span');
      await startDrag(host, 'a');
      await moveOver(host, 'c', 100);
      await pointer(window, 'pointerdown', { pointerId: 1 });
      await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      ok((status[0]!.textContent ?? '').length > 0, 'cancellation is announced in the status region');
    });
  },

  'sortable-list:2:a11y:role': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      ok(rootOf(host).getAttribute('role') === 'list', 'the root carries role=list');
    });
  },

  'sortable-list:2:keyboard:ArrowDown': async (_c, env) => {
    const seen: string[][] = [];
    await mount(env, { ...env.args, items: ITEMS, onReorder: (next: Array<{ id: string }>) => seen.push(next.map((x) => x.id)) }, async (host) => {
      const handle = handleOf(host, 'a');
      await act(async () => { handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); });
      await settle();
      ok(seen[0]?.join(',') === 'b,a,c', `ArrowDown moves A below B (got ${seen[0]?.join(',')})`);
    });
  },

  'sortable-list:2:keyboard:ArrowUp': async (_c, env) => {
    const seen: string[][] = [];
    await mount(env, { ...env.args, items: ITEMS, onReorder: (next: Array<{ id: string }>) => seen.push(next.map((x) => x.id)) }, async (host) => {
      const handle = handleOf(host, 'c');
      await act(async () => { handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })); });
      await settle();
      ok(seen[0]?.join(',') === 'a,c,b', `ArrowUp moves C above B (got ${seen[0]?.join(',')})`);
    });
  },

  'sortable-list:2:keyboard:Escape': async (_c, env) => {
    let calls = 0;
    await mount(env, { ...env.args, items: ITEMS, onReorder: () => { calls += 1; } }, async (host) => {
      await startDrag(host, 'a');
      await moveOver(host, 'c', 100);
      await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
      ok(calls === 0, 'Escape cancels the drag without calling onReorder');
      ok(!positionOf(host), 'Escape removes the drop indicator');
      ok(document.activeElement === handleOf(host, 'a'), 'focus returns to the source drag handle');
    });
  },

  'sortable-list:2:motion:reducedMotion': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      const unguarded = [...rootOf(host).classList].filter((t) => /^(transition|animate)(-|$)/.test(t));
      ok(unguarded.length === 0, `unguarded motion utility: ${unguarded.join(', ')}`);
    });
  },

  'sortable-list:2:target:min': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      const handle = handleOf(host, 'a');
      ok(handle.classList.contains('min-h-[var(--component-field-height)]'), 'the handle declares the 44px floor');
    });
  },

  'sortable-list:3:extra-props:SortableList': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS, 'data-probe': 'forwards' }, (host) => {
      ok(rootOf(host).getAttribute('data-probe') === 'forwards', 'undeclared data-* prop forwards to root');
    });
  },

  'sortable-list:3:extra-events:SortableList': async (_c, env) => {
    const fired: string[] = [];
    const probes: Record<string, unknown> = {};
    for (const p of ['onOpen', 'onClose', 'onToggle', 'onValueChange', 'onSelect', 'onDismiss', 'onSubmit']) probes[p] = () => fired.push(p);
    await mount(env, { ...env.args, items: ITEMS, ...probes }, (host) => { rootOf(host).click(); });
    ok(fired.length === 0, `undeclared callbacks fired: ${fired.join(', ')}`);
  },

  'sortable-list:3:extra-keys:SortableList': async (_c, env) => {
    const written: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) { written.push(k); return orig.call(this, k, v); };
    try {
      await mount(env, { ...env.args, items: ITEMS }, (host) => { rootOf(host).click(); });
    } finally { proto.setItem = orig; }
    ok(written.length === 0, 'no persistence key is written');
  },

  'sortable-list:geometry:containing-block': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      ok(rootOf(host), 'the root renders in its containing block');
    });
  },

  'sortable-list:geometry:fill': async (_c, env) => {
    await mount(env, { ...env.args, items: ITEMS }, (host) => {
      ok(rootOf(host).classList.contains('w-full'), 'the root fills the width it is given');
    });
  },
};

function positionOf(host: HTMLElement): string | null {
  const indicator = host.querySelector('[data-part="drop-indicator"]');
  return indicator ? indicator.getAttribute('data-position') : null;
}
