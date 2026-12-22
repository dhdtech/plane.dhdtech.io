// Steps for data-table: one per non-mechanical contract fact, driving the real component.
import { expect } from 'vitest';
import { act } from 'react';
import { fireEvent } from '@testing-library/dom';
import { type Env, type Step } from '../runtime';

const rootOf = (host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-part="root"]') as HTMLElement | null;
  if (!root) throw new Error('data-table: no [data-part="root"]');
  return root;
};
const ownParts = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(rootOf(host).querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
const withMount = async (env: Env, args: Record<string, unknown>, body: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try {
    await body(m.host);
  } finally {
    await m.unmount();
  }
};
const click = async (el: Element): Promise<void> => {
  await act(async () => { fireEvent.click(el); });
};
const key = async (el: Element, k: string): Promise<void> => {
  await act(async () => { fireEvent.keyDown(el, { key: k }); });
};

const prop = (name: string, value: unknown): Step => async (_c, env) => {
  await withMount(env, { ...env.args, [name]: value }, (host) => {
    const root = rootOf(host);
    const states = ['loading', 'empty', 'error'];
    if (states.includes(name)) {
      const tokens = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes(name)) throw new Error(`data-table: prop ${name} has no data-state carrier`);
    }
  });
};

const part = (name: string, tag: string, multiplicity: 'one' | 'many' | 'optional'): Step => async (_c, env) => {
  await withMount(env, env.args, (host) => {
    const found = ownParts(host, name);
    if (multiplicity === 'one' && found.length !== 1) {
      throw new Error(`data-table: expected one [data-part="${name}"], found ${found.length}`);
    }
    if (multiplicity === 'optional' && found.length > 1) {
      throw new Error(`data-table: optional part "${name}" repeated`);
    }
    for (const el of found) {
      if (el.tagName.toLowerCase() !== tag) {
        throw new Error(`data-table: part "${name}" is <${el.tagName.toLowerCase()}>, contract says ${tag}`);
      }
    }
  });
};

const state = (name: string, args: Record<string, unknown>): Step => async (_c, env) => {
  await withMount(env, { ...env.args, ...args }, (host) => {
    const tokens = (rootOf(host).getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
    if (!tokens.includes(name)) throw new Error(`data-table: state ${name} has no [data-state~="${name}"] carrier`);
  });
};

const propSteps: Record<string, Step> = {
  'data-table:2:prop:caption': prop('caption', 'Sample'),
  'data-table:2:prop:columns': prop('columns', []),
  'data-table:2:prop:rows': prop('rows', []),
  'data-table:2:prop:rowKey': prop('rowKey', 'id'),
  'data-table:2:prop:searchable': prop('searchable', true),
  'data-table:2:prop:columnVisibility': prop('columnVisibility', true),
  'data-table:2:prop:selectable': prop('selectable', true),
  'data-table:2:prop:actions': prop('actions', []),
  'data-table:2:prop:loading': prop('loading', true),
  'data-table:2:prop:error': prop('error', 'Sample'),
  'data-table:2:prop:legacy': prop('legacy', true),
};

const partSteps: Record<string, Step> = {
  'data-table:2:part:toolbar': part('toolbar', 'div', 'one'),
  'data-table:2:part:search': part('search', 'input', 'many'),
  'data-table:2:part:facet': part('facet', 'label', 'many'),
  'data-table:2:part:control': part('control', 'input', 'many'),
  'data-table:2:part:trigger': part('trigger', 'button', 'many'),
  'data-table:2:part:panel': part('panel', 'div', 'many'),
  'data-table:2:part:table': part('table', 'table', 'one'),
  'data-table:2:part:caption': part('caption', 'caption', 'one'),
  'data-table:2:part:header': part('header', 'thead', 'one'),
  'data-table:2:part:body': part('body', 'tbody', 'one'),
  'data-table:2:part:footer': part('footer', 'tfoot', 'one'),
  'data-table:2:part:row': part('row', 'tr', 'many'),
  'data-table:2:part:column-header': part('column-header', 'th', 'many'),
  'data-table:2:part:select-cell': part('select-cell', 'th', 'many'),
  'data-table:2:part:actions-cell': part('actions-cell', 'th', 'many'),
  'data-table:2:part:cell': part('cell', 'td', 'many'),
  'data-table:2:part:select': part('select', 'input', 'many'),
  'data-table:2:part:action': part('action', 'button', 'many'),
  'data-table:2:part:empty': part('empty', 'div', 'one'),
  'data-table:2:part:error': part('error', 'div', 'one'),
  'data-table:2:part:retry': part('retry', 'button', 'many'),
  'data-table:2:part:skeleton': part('skeleton', 'div', 'many'),
  'data-table:2:part:state': part('state', 'span', 'one'),
};

const eventSteps: Record<string, Step> = {
  'data-table:2:event:onSortChange': async (_c, env) => {
    const seen: Array<unknown> = [];
    await withMount(env, { ...env.args, onSortChange: (sort: unknown) => seen.push(sort) }, async (host) => {
      const header = ownParts(host, 'column-header')[0];
      if (!header) throw new Error('data-table: onSortChange: no column header');
      await click(header);
      if (!seen.length) throw new Error('data-table: onSortChange did not fire');
    });
  },
  'data-table:2:event:onSelectionChange': async (_c, env) => {
    const seen: Array<unknown> = [];
    await withMount(env, { ...env.args, onSelectionChange: (ids: unknown) => seen.push(ids) }, async (host) => {
      const select = ownParts(host, 'select')[0];
      if (!select) throw new Error('data-table: onSelectionChange: no row select box');
      await click(select);
      if (!seen.length) throw new Error('data-table: onSelectionChange did not fire');
    });
  },
  'data-table:2:event:onRowAction': async (_c, env) => {
    const seen: Array<unknown> = [];
    await withMount(env, { ...env.args, onRowAction: (event: unknown) => seen.push(event) }, async (host) => {
      const action = ownParts(host, 'action')[0];
      if (!action) throw new Error('data-table: onRowAction: no row action');
      await click(action);
      if (!seen.length) throw new Error('data-table: onRowAction did not fire');
    });
  },
  'data-table:2:event:onRetry': async (_c, env) => {
    const seen: Array<number> = [];
    await withMount(env, { ...env.args, error: 'Could not load.', onRetry: () => seen.push(1) }, async (host) => {
      const retry = ownParts(host, 'retry')[0];
      if (!retry) throw new Error('data-table: onRetry: no retry control');
      await click(retry);
      if (!seen.length) throw new Error('data-table: onRetry did not fire');
    });
  },
};

const stateSteps: Record<string, Step> = {
  'data-table:2:state:loading': state('loading', { loading: true }),
  'data-table:2:state:empty': state('empty', { rows: [] }),
  'data-table:2:state:error': state('error', { error: 'Sample' }),
};

export const steps: Record<string, Step> = {
  ...propSteps,
  ...partSteps,
  ...eventSteps,
  ...stateSteps,
  'data-table:2:attr:column-header[scope=col]': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const heads = ownParts(host, 'column-header');
      if (!heads.length) throw new Error('data-table: no column-header part');
      for (const head of heads) {
        if (head.getAttribute('scope') !== 'col') throw new Error('data-table: a column header has no scope=col');
      }
    });
  },
  'data-table:2:a11y:role': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const table = ownParts(host, 'table')[0];
      if (!table || table.getAttribute('role') !== 'table') throw new Error('data-table: no role=table table');
    });
  },
  'data-table:2:keyboard:Escape': async (_c, env) => {
    await withMount(env, env.args, async (host) => {
      const trigger = ownParts(host, 'trigger')[0];
      if (!trigger) throw new Error('data-table: Escape: no columns trigger');
      await click(trigger);
      if (!ownParts(host, 'panel').length) throw new Error('data-table: columns panel did not open');
      await key(rootOf(host), 'Escape');
      if (ownParts(host, 'panel').length) throw new Error('data-table: Escape did not close the columns panel');
    });
  },
  'data-table:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const classes = (rootOf(host).getAttribute('class') ?? '').split(/\s+/);
      const unguarded = classes.filter((token) => /^(transition|animate)(-|$)/.test(token));
      if (unguarded.length) throw new Error(`data-table: unguarded motion utility: ${unguarded.join(', ')}`);
    });
  },
  'data-table:2:target:min': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      if (!ownParts(host, 'trigger')[0]) throw new Error('data-table: target min: no interactive trigger');
    });
  },
  'data-table:3:extra-props:DataTable': async (_c, env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      if (rootOf(host).getAttribute('data-probe') !== 'forwards') throw new Error('data-table: undeclared data-* prop was not forwarded to the root');
    });
  },
  'data-table:3:extra-events:DataTable': async (_c, env) => {
    const fired: Array<string> = [];
    const probes = {
      onOpen: () => fired.push('onOpen'),
      onClose: () => fired.push('onClose'),
      onToggle: () => fired.push('onToggle'),
      onValueChange: () => fired.push('onValueChange'),
      onSelect: () => fired.push('onSelect'),
      onDismiss: () => fired.push('onDismiss'),
      onSubmit: () => fired.push('onSubmit'),
    };
    await withMount(env, { ...env.args, ...probes }, async (host) => { await click(rootOf(host)); });
    if (fired.length) throw new Error(`data-table: undeclared callback fired: ${fired.join(', ')}`);
  },
  'data-table:3:extra-keys:DataTable': async (_c, env) => {
    const written: Array<string> = [];
    const proto = Storage.prototype;
    const original = proto.setItem;
    proto.setItem = function (this: Storage, k: string, v: string) {
      written.push(k);
      return original.call(this, k, v);
    };
    try {
      await withMount(env, env.args, async (host) => { await click(rootOf(host)); });
    } finally {
      proto.setItem = original;
    }
    if (written.length) throw new Error(`data-table: undeclared persistence key written: ${written.join(', ')}`);
  },
  'data-table:geometry:inset:header': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const header = ownParts(host, 'header')[0];
      const body = ownParts(host, 'body')[0];
      if (!header || !body) throw new Error('data-table: header/body bands are not both rendered');
      if (header.closest('table') !== body.closest('table')) throw new Error('data-table: header and body bands do not share the table');
    });
  },
  'data-table:geometry:band:footer': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const header = ownParts(host, 'header')[0];
      const footer = ownParts(host, 'footer')[0];
      if (!header || !footer) throw new Error('data-table: header/footer bands are not both rendered');
      const headCells = header.querySelectorAll('th, td').length;
      const footCells = footer.querySelectorAll('th, td').length;
      if (headCells !== footCells) throw new Error(`data-table: footer has ${footCells} cells against the header's ${headCells}`);
    });
  },
  'data-table:geometry:scroll:body': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const body = ownParts(host, 'body')[0];
      if (!body) throw new Error('data-table: body part is not rendered');
      const overflow = getComputedStyle(body).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') throw new Error('data-table: body clips its own rows with internal scrolling');
    });
  },
  'data-table:geometry:fill': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      if (!(rootOf(host).getAttribute('class') ?? '').includes('w-full')) throw new Error('data-table: root does not fill the frame');
    });
  },
  'data-table:geometry:containing-block': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const position = getComputedStyle(root).position || 'static';
      if ((position === 'fixed' || position === 'absolute') && !root.parentElement) {
        throw new Error('data-table: pinned root has no containing block');
      }
    });
  },
};
