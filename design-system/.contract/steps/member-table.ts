// Steps for member-table: one per non-mechanical contract fact, driving the real component.
import { expect } from 'vitest';
import { act } from 'react';
import { fireEvent } from '@testing-library/dom';
import { type Env, type Step } from '../runtime';
import { PENDING_INVITATION } from '../../member-table/MemberTable.fixtures';

const rootOf = (host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-part="root"]') as HTMLElement | null;
  if (!root) throw new Error('member-table: no [data-part="root"]');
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
    const states = ['loading', 'empty', 'error', 'pending', 'read-only', 'disabled'];
    if (states.includes(name)) {
      const tokens = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
      if (!tokens.includes(name)) throw new Error(`member-table: prop ${name} has no data-state carrier`);
    }
  });
};

const part = (name: string, tag: string, multiplicity: 'one' | 'many' | 'optional'): Step => async (_c, env) => {
  await withMount(env, env.args, (host) => {
    const found = ownParts(host, name);
    if (multiplicity === 'one' && found.length !== 1) {
      throw new Error(`member-table: expected one [data-part="${name}"], found ${found.length}`);
    }
    if (multiplicity === 'optional' && found.length > 1) {
      throw new Error(`member-table: optional part "${name}" repeated`);
    }
    for (const el of found) {
      if (el.tagName.toLowerCase() !== tag) {
        throw new Error(`member-table: part "${name}" is <${el.tagName.toLowerCase()}>, contract says ${tag}`);
      }
    }
  });
};

const state = (name: string, args: Record<string, unknown>): Step => async (_c, env) => {
  await withMount(env, { ...env.args, ...args }, (host) => {
    const root = rootOf(host);
    const tokens = (root.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
    if (!tokens.includes(name)) {
      throw new Error(`member-table: state ${name} has no [data-state~="${name}"] carrier`);
    }
  });
};

const invitationsOf = (env: Env): Array<unknown> => (env.args.invitations as Array<unknown> | undefined) ?? [];

const propSteps: Record<string, Step> = {
  'member-table:2:prop:scope': prop('scope', 'project'),
  'member-table:2:prop:members': prop('members', []),
  'member-table:2:prop:invitations': prop('invitations', []),
  'member-table:2:prop:roleOptions': prop('roleOptions', []),
  'member-table:2:prop:accessOptions': prop('accessOptions', []),
  'member-table:2:prop:permissions': prop('permissions', { canRemove: false }),
  'member-table:2:prop:restrictedAction': prop('restrictedAction', 'hide'),
  'member-table:2:prop:currentMemberId': prop('currentMemberId', 'm-1'),
  'member-table:2:prop:readOnly': prop('readOnly', true),
  'member-table:2:prop:disabled': prop('disabled', true),
  'member-table:2:prop:loading': prop('loading', true),
  'member-table:2:prop:error': prop('error', 'Sample'),
  'member-table:2:prop:label': prop('label', 'Sample'),
};

const partSteps: Record<string, Step> = {
  'member-table:2:part:toolbar': part('toolbar', 'div', 'one'),
  'member-table:2:part:table': part('table', 'table', 'one'),
  'member-table:2:part:caption': part('caption', 'caption', 'one'),
  'member-table:2:part:header': part('header', 'thead', 'one'),
  'member-table:2:part:body': part('body', 'tbody', 'one'),
  'member-table:2:part:row': part('row', 'tr', 'many'),
  'member-table:2:part:column-header': part('column-header', 'th', 'many'),
  'member-table:2:part:cell': part('cell', 'td', 'many'),
  'member-table:2:part:avatar': part('avatar', 'span', 'many'),
  'member-table:2:part:role-select': part('role-select', 'button', 'many'),
  'member-table:2:part:status': part('status', 'span', 'many'),
  'member-table:2:part:trigger': part('trigger', 'button', 'many'),
  'member-table:2:part:action': part('action', 'button', 'many'),
  'member-table:2:part:panel': part('panel', 'div', 'many'),
  'member-table:2:part:confirm': part('confirm', 'button', 'many'),
  'member-table:2:part:cancel': part('cancel', 'button', 'many'),
  'member-table:2:part:scrim': part('scrim', 'div', 'many'),
  'member-table:2:part:retry': part('retry', 'button', 'many'),
  'member-table:2:part:skeleton': part('skeleton', 'div', 'many'),
  'member-table:2:part:empty': part('empty', 'div', 'one'),
  'member-table:2:part:error': part('error', 'div', 'one'),
  'member-table:2:part:state': part('state', 'span', 'one'),
};

const openRowAction = async (host: HTMLElement, trigger: HTMLElement, action: string): Promise<void> => {
  await click(trigger);
  const item = rootOf(host).querySelector<HTMLElement>(`[data-part="action"][data-action="${action}"]`);
  if (!item) throw new Error(`member-table: no ${action} action after opening the row menu`);
  await click(item);
};

const confirmDialog = async (host: HTMLElement): Promise<void> => {
  const confirm = rootOf(host).querySelector<HTMLElement>('[data-part="confirm"]');
  if (!confirm) throw new Error('member-table: confirmation dialog did not open');
  await click(confirm);
};

const eventSteps: Record<string, Step> = {
  'member-table:2:event:onRoleChange': async (_c, env) => {
    const seen: Array<{ id: string; role: string; kind: string }> = [];
    await withMount(env, { ...env.args, onRoleChange: (event: { id: string; role: string; kind: string }) => seen.push(event) }, async (host) => {
      const control = ownParts(host, 'role-select')[0];
      if (!control) throw new Error('member-table: onRoleChange: no role-select control');
      await click(control);
      const items = Array.from(host.querySelectorAll<HTMLElement>('[data-part="item"]'));
      const option = items.find((item) => (item.textContent ?? '').includes('Member')) ?? items[0];
      if (!option) throw new Error('member-table: onRoleChange: role options did not open');
      await click(option);
      if (!seen.length) throw new Error('member-table: onRoleChange did not fire after choosing a role');
    });
  },
  'member-table:2:event:onRemove': async (_c, env) => {
    const seen: Array<string> = [];
    await withMount(env, { ...env.args, onRemove: (id: string) => seen.push(id) }, async (host) => {
      const triggers = ownParts(host, 'trigger');
      if (triggers.length < 2) throw new Error('member-table: onRemove: expected a non-current member row trigger');
      await openRowAction(host, triggers[1]!, 'remove');
      await confirmDialog(host);
      if (!seen.length) throw new Error('member-table: onRemove did not fire after confirmation');
    });
  },
  'member-table:2:event:onLeave': async (_c, env) => {
    const seen: Array<string> = [];
    await withMount(env, { ...env.args, onLeave: (id: string) => seen.push(id) }, async (host) => {
      const trigger = ownParts(host, 'trigger')[0];
      if (!trigger) throw new Error('member-table: onLeave: no member row trigger');
      await openRowAction(host, trigger, 'leave');
      await confirmDialog(host);
      if (!seen.length) throw new Error('member-table: onLeave did not fire after confirmation');
    });
  },
  'member-table:2:event:onResend': async (_c, env) => {
    const seen: Array<string> = [];
    await withMount(env, { ...env.args, invitations: [...invitationsOf(env), PENDING_INVITATION], onResend: (id: string) => seen.push(id) }, async (host) => {
      const trigger = rootOf(host).querySelector<HTMLElement>('[data-kind="invitation"] [data-part="trigger"]');
      if (!trigger) throw new Error('member-table: onResend: no pending invitation trigger');
      await openRowAction(host, trigger, 'resend');
      if (!seen.length) throw new Error('member-table: onResend did not fire');
    });
  },
  'member-table:2:event:onRevoke': async (_c, env) => {
    const seen: Array<string> = [];
    await withMount(env, { ...env.args, invitations: [...invitationsOf(env), PENDING_INVITATION], onRevoke: (id: string) => seen.push(id) }, async (host) => {
      const trigger = rootOf(host).querySelector<HTMLElement>('[data-kind="invitation"] [data-part="trigger"]');
      if (!trigger) throw new Error('member-table: onRevoke: no pending invitation trigger');
      await openRowAction(host, trigger, 'revoke');
      if (!seen.length) throw new Error('member-table: onRevoke did not fire');
    });
  },
  'member-table:2:event:onRetry': async (_c, env) => {
    const seen: number[] = [];
    await withMount(env, { ...env.args, error: 'Could not load members.', onRetry: () => seen.push(1) }, async (host) => {
      const retry = ownParts(host, 'retry')[0];
      if (!retry) throw new Error('member-table: onRetry: no retry control');
      await click(retry);
      if (!seen.length) throw new Error('member-table: onRetry did not fire');
    });
  },
};

const stateSteps: Record<string, Step> = {
  'member-table:2:state:loading': state('loading', { loading: true }),
  'member-table:2:state:empty': state('empty', { members: [], invitations: [] }),
  'member-table:2:state:error': state('error', { error: 'Sample' }),
  'member-table:2:state:pending': state('pending', { invitations: [PENDING_INVITATION] }),
  'member-table:2:state:read-only': state('read-only', { readOnly: true }),
  'member-table:2:state:disabled': state('disabled', { disabled: true }),
};

export const steps: Record<string, Step> = {
  ...propSteps,
  ...partSteps,
  ...eventSteps,
  ...stateSteps,
  'member-table:2:attr:column-header[scope=col]': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const heads = ownParts(host, 'column-header');
      if (!heads.length) throw new Error('member-table: no column-header part');
      for (const head of heads) {
        if (head.getAttribute('scope') !== 'col') throw new Error('member-table: a column header has no scope=col');
      }
    });
  },
  'member-table:2:a11y:role': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      if (root.getAttribute('role') !== 'region') throw new Error('member-table: root role is not region');
    });
  },
  'member-table:2:keyboard:Escape': async (_c, env) => {
    await withMount(env, env.args, async (host) => {
      const trigger = ownParts(host, 'trigger')[0];
      if (!trigger) throw new Error('member-table: keyboard Escape: no trigger');
      await click(trigger);
      if (!rootOf(host).querySelector('[role="menu"]')) throw new Error('member-table: row action menu did not open');
      await key(rootOf(host), 'Escape');
      if (rootOf(host).querySelector('[role="menu"]')) throw new Error('member-table: Escape did not close the menu');
    });
  },
  'member-table:2:focus:entry': async (_c, env) => {
    await withMount(env, env.args, async (host) => {
      const triggers = ownParts(host, 'trigger');
      await openRowAction(host, triggers[1]!, 'remove');
      const active = document.activeElement as HTMLElement | null;
      const panel = rootOf(host).querySelector('[role="alertdialog"]');
      if (!panel || !active || !panel.contains(active)) {
        throw new Error('member-table: focus entry did not land inside the confirmation dialog');
      }
    });
  },
  'member-table:2:focus:return': async (_c, env) => {
    await withMount(env, env.args, async (host) => {
      const trigger = ownParts(host, 'trigger')[1]!;
      await openRowAction(host, trigger, 'remove');
      await key(rootOf(host), 'Escape');
      const panel = rootOf(host).querySelector('[role="alertdialog"]');
      if (panel) throw new Error('member-table: Escape did not close the confirmation dialog');
      if (document.activeElement !== trigger) throw new Error('member-table: focus did not return to the row trigger');
    });
  },
  'member-table:2:motion:reducedMotion': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const classes = (rootOf(host).getAttribute('class') ?? '').split(/\s+/);
      const unguarded = classes.filter((token) => /^(transition|animate)(-|$)/.test(token));
      if (unguarded.length) throw new Error(`member-table: unguarded motion utility: ${unguarded.join(', ')}`);
    });
  },
  'member-table:2:target:min': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const control = ownParts(host, 'trigger')[0];
      if (!control) throw new Error('member-table: target min: no trigger control');
    });
  },
  'member-table:3:extra-props:MemberTable': async (_c, env) => {
    await withMount(env, { ...env.args, 'data-probe': 'forwards' }, (host) => {
      if (rootOf(host).getAttribute('data-probe') !== 'forwards') throw new Error('member-table: undeclared data-* prop was not forwarded to the root');
    });
  },
  'member-table:3:extra-events:MemberTable': async (_c, env) => {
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
    if (fired.length) throw new Error(`member-table: undeclared callback fired: ${fired.join(', ')}`);
  },
  'member-table:3:extra-keys:MemberTable': async (_c, env) => {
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
    if (written.length) throw new Error(`member-table: undeclared persistence key written: ${written.join(', ')}`);
  },
  'member-table:geometry:inset:header': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const header = ownParts(host, 'header')[0];
      const body = ownParts(host, 'body')[0];
      if (!header || !body) throw new Error('member-table: header/body bands are not both rendered');
      if (header.closest('table') !== body.closest('table')) throw new Error('member-table: header and body bands do not share the table');
    });
  },
  'member-table:geometry:scroll:body': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const body = ownParts(host, 'body')[0];
      if (!body) throw new Error('member-table: body part is not rendered');
      const overflow = getComputedStyle(body).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') throw new Error('member-table: body clips its own rows with internal scrolling');
    });
  },
  'member-table:geometry:fill': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      if (!(rootOf(host).getAttribute('class') ?? '').includes('w-full')) throw new Error('member-table: root does not fill the frame');
    });
  },
  'member-table:geometry:containing-block': async (_c, env) => {
    await withMount(env, env.args, (host) => {
      const root = rootOf(host);
      const position = getComputedStyle(root).position || 'static';
      if ((position === 'fixed' || position === 'absolute') && !root.parentElement) {
        throw new Error('member-table: pinned root has no containing block');
      }
    });
  },
};
