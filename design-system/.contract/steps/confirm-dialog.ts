// Steps for confirm-dialog: OVR-06 named confirmation variants, typed-name gating, permission and
// error gating and the sticky upgrade banner. The panel is portalled to document.body.
import { act, createElement } from 'react';
import type { Env, Step } from '../runtime';
import { defaultMessage } from '../../messages';

const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-ui="confirm-dialog"][data-part="${name}"]`);
const need = (name: string): HTMLElement => {
  const el = part(name);
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};
const rootEl = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="confirm-dialog"][data-part="root"]');
const stateOf = (el: Element | null): string => el?.getAttribute('data-state') ?? '';

const withFrame = async (env: Env, args: Record<string, unknown>, body: () => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(); } finally { await m.unmount(); }
};

const typeInto = async (input: HTMLInputElement, value: string): Promise<void> => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  await act(async () => {
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => { await tick(); });
};

const escape = async (): Promise<void> => {
  await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  await act(async () => { await tick(); });
};

export const steps: Record<string, Step> = {
  // {"when":"open=true","observe":"the alertdialog renders with aria-modal=true and focus inside"}
  'confirm-dialog:2:prop:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = need('panel');
      check(panel.getAttribute('aria-modal') === 'true', 'the confirm dialog is modal');
      check(panel.getAttribute('role') === 'alertdialog', 'the panel is an alertdialog');
      await act(async () => { await tick(); });
      check(panel.contains(document.activeElement), 'focus is inside the confirm dialog');
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the root carries the open state');
    });
  },
  // {"when":"variant is set","observe":"each named variant renders its own title, confirm label and danger tone"}
  'confirm-dialog:2:prop:variant': async (_c, env) => {
    const named: Array<[string, string, boolean]> = [
      ['archive', 'archive', true],
      ['restore', 'restore', false],
      ['draft-discard', 'draftDiscard', true],
      ['draft-save', 'draftSave', false],
      ['join', 'join', false],
      ['leave', 'leave', true],
      ['publish', 'publish', false],
      ['delete', 'delete', true],
    ];
    for (const [variant, key, danger] of named) {
      await withFrame(env, { ...env.args, open: true, variant, title: undefined, description: undefined, itemName: undefined }, () => {
        const title = defaultMessage('confirm-dialog', `${key}Title`, { name: defaultMessage('confirm-dialog', 'itemFallback') });
        check(need('title').textContent === title, `variant=${variant} does not render its named title`);
        const confirm = need('confirm');
        check(confirm.textContent === defaultMessage('confirm-dialog', `${key}Confirm`, { name: defaultMessage('confirm-dialog', 'itemFallback') }), `variant=${variant} does not render its named confirm label`);
        check(danger ? confirm.getAttribute('data-tone') === 'error' : confirm.getAttribute('data-tone') === null, `variant=${variant} carries the wrong tone`);
      });
    }
  },
  // {"when":"title is set","observe":"the title overrides the variant default and names the alertdialog via aria-labelledby"}
  'confirm-dialog:2:prop:title': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, title: 'Delete this project?' }, () => {
      const panel = need('panel');
      const id = panel.getAttribute('aria-labelledby');
      check(id, 'the panel names itself via aria-labelledby');
      check(document.getElementById(id!)?.textContent === 'Delete this project?', 'the accessible name equals the title');
    });
  },
  // {"when":"itemName is set","observe":"the item name interpolates into copy and the exact typed name is required"}
  'confirm-dialog:2:prop:itemName': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, variant: 'delete', itemName: 'Roadmap Q4', title: undefined, description: undefined }, () => {
      const description = need('description').textContent ?? '';
      check(description.includes('Roadmap Q4'), 'the item name interpolates into the description');
      check(part('field'), 'archive and delete require the typed-name field when an item name is set');
    });
  },
  // {"when":"typedName is set","observe":"confirm stays disabled with a mismatch error until the exact name is typed"}
  'confirm-dialog:2:prop:typedName': async (_c, env) => {
    const typed: string[] = [];
    await withFrame(env, { ...env.args, open: true, variant: 'delete', itemName: 'Website Redesign', typedName: true, onConfirm: (v: string) => typed.push(v) }, async () => {
      const field = need('field') as HTMLInputElement;
      const confirm = need('confirm') as HTMLButtonElement;
      check(confirm.disabled, 'confirm starts disabled before the exact name is typed');
      await typeInto(field, 'Wrong Name');
      check((need('confirm') as HTMLButtonElement).disabled, 'confirm is enabled for a mismatched name');
      check(part('error')?.getAttribute('role') === 'alert', 'a mismatched name does not show an alert error');
      await typeInto(field, 'Website Redesign');
      check(!(need('confirm') as HTMLButtonElement).disabled, 'confirm does not enable for the exact name');
      check(part('error') === null, 'the mismatch error stays after an exact match');
      await act(async () => { need('confirm').click(); });
      check(typed[0] === 'Website Redesign', 'onConfirm carries the typed name');
    });
  },
  // {"when":"confirmLabel is set","observe":"the confirm label is the supplied text"}
  'confirm-dialog:2:prop:confirmLabel': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, confirmLabel: 'Archive now' }, () => {
      check(need('confirm').textContent === 'Archive now', 'confirmLabel overrides the variant confirm label');
    });
  },
  // {"when":"primaryIcon is set","observe":"the non-destructive variant renders the supplied primary icon slot"}
  'confirm-dialog:2:prop:primaryIcon': async (_c, env) => {
    const custom = createElement('span', { 'data-testid': 'confirm-primary-icon' });
    await withFrame(env, { ...env.args, open: true, variant: 'publish', primaryIcon: custom }, () => {
      check(need('icon').querySelector('[data-testid="confirm-primary-icon"]'), 'the primary icon slot renders its supplied node');
    });
  },
  // {"when":"dangerIcon is set","observe":"the destructive variant renders the supplied danger icon slot"}
  'confirm-dialog:2:prop:dangerIcon': async (_c, env) => {
    const custom = createElement('span', { 'data-testid': 'confirm-danger-icon' });
    await withFrame(env, { ...env.args, open: true, variant: 'delete', dangerIcon: custom }, () => {
      check(need('icon').querySelector('[data-testid="confirm-danger-icon"]'), 'the danger icon slot renders its supplied node');
    });
  },
  // {"when":"loading=true","observe":"the dialog is busy, confirm is inert and Escape is held"}
  'confirm-dialog:2:prop:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, loading: true }, async () => {
      const panel = need('panel');
      check(panel.getAttribute('aria-busy') === 'true', 'the loading dialog is announced busy');
      check((need('confirm') as HTMLButtonElement).disabled, 'confirm is inert while loading');
      check(stateOf(rootEl()).split(/\s+/).includes('loading'), 'the root carries the loading state');
      await escape();
      check(part('panel') !== null, 'Escape is held while loading');
    });
  },
  // {"when":"error is set","observe":"the dialog stays open with an alert error and confirm available to retry"}
  'confirm-dialog:2:prop:error': async (_c, env) => {
    let attempts = 0;
    await withFrame(env, { ...env.args, open: true, error: 'Could not archive the workspace.', onConfirm: () => { attempts += 1; } }, async () => {
      const error = need('error');
      check(error.getAttribute('role') === 'alert', 'the error is announced through an alert role');
      check(error.textContent === 'Could not archive the workspace.', 'the error message renders');
      check(!(need('confirm') as HTMLButtonElement).disabled, 'confirm stays available for retry');
      await act(async () => { need('confirm').click(); });
      check(attempts === 1, 'confirm invokes onConfirm again for retry');
      check(part('panel') !== null, 'the dialog stays open after a failed submit');
      check(stateOf(rootEl()).split(/\s+/).includes('error'), 'the error state is carried on the root');
    });
  },
  // {"when":"disabled=true","observe":"confirm is disabled with an explanation in the status region"}
  'confirm-dialog:2:prop:disabled': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, disabled: true, permissionMessage: 'You need admin access.' }, () => {
      const confirm = need('confirm') as HTMLButtonElement;
      check(confirm.disabled, 'the permission-gated confirm is disabled');
      check(confirm.getAttribute('aria-disabled') === 'true', 'the gated confirm is announced disabled');
      const status = need('status');
      check(status.textContent === 'You need admin access.', 'the permission explanation renders');
      check(stateOf(rootEl()).split(/\s+/).includes('disabled'), 'the disabled state is carried on the root');
    });
  },
  // {"when":"upgrade=true","observe":"the sticky upgrade banner renders with a 44px call-to-action that fires onUpgrade"}
  'confirm-dialog:2:prop:upgrade': async (_c, env) => {
    let upgraded = 0;
    await withFrame(env, { ...env.args, open: true, upgrade: true, upgradeLabel: 'Upgrade to Pro', onUpgrade: () => { upgraded += 1; } }, async () => {
      const banner = need('banner');
      check(banner.tagName.toLowerCase() === 'button', 'the upgrade call-to-action is a button');
      check(banner.textContent === 'Upgrade to Pro', 'the upgrade label renders');
      check(banner.className.includes('min-h-[var(--component-field-height)]'), 'the upgrade CTA clears the 44px floor');
      check(banner.className.includes('sticky'), 'the upgrade banner is sticky');
      await act(async () => { banner.click(); });
      check(upgraded === 1, 'activating the upgrade CTA fires onUpgrade');
    });
  },
  // {"via":"toggle","on":"close"}
  'confirm-dialog:2:event:onOpenChange': async (_c, env) => {
    const seen: boolean[] = [];
    await withFrame(env, { ...env.args, open: true, onOpenChange: (v: boolean) => seen.push(v) }, async () => {
      await act(async () => { need('close').click(); });
      await act(async () => { await tick(); });
      check(seen[0] === false, 'closing the confirm dialog fires onOpenChange(false)');
    });
  },
  // {"via":"activate","on":"confirm"}
  'confirm-dialog:2:event:onConfirm': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, open: true, onConfirm: () => { fired += 1; } }, async () => {
      await act(async () => { need('confirm').click(); });
      check(fired === 1, 'confirm fires onConfirm');
    });
  },
  // {"via":"activate","on":"cancel"}
  'confirm-dialog:2:event:onCancel': async (_c, env) => {
    let cancelled = 0;
    await withFrame(env, { ...env.args, open: true, onCancel: () => { cancelled += 1; } }, async () => {
      await act(async () => { need('cancel').click(); });
      await act(async () => { await tick(); });
      check(cancelled === 1, 'cancel fires onCancel');
    });
  },
  // {"via":"activate","on":"banner"}
  'confirm-dialog:2:event:onUpgrade': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, open: true, upgrade: true, onUpgrade: () => { fired += 1; } }, async () => {
      await act(async () => { need('banner').click(); });
      check(fired === 1, 'the upgrade banner fires onUpgrade');
    });
  },
  // null -- parts
  'confirm-dialog:2:part:scrim': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(document.querySelectorAll('[data-ui="confirm-dialog"][data-part="scrim"]').length === 1, 'one scrim renders');
    });
  },
  'confirm-dialog:2:part:panel': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = need('panel');
      check(panel.tagName.toLowerCase() === 'div', 'the panel is a div');
    });
  },
  'confirm-dialog:2:part:header': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('header').tagName.toLowerCase() === 'div', 'the header is a div');
    });
  },
  'confirm-dialog:2:part:title': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('title').tagName.toLowerCase() === 'h2', 'the title is an h2');
    });
  },
  'confirm-dialog:2:part:body': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('body').tagName.toLowerCase() === 'div', 'the body is a div');
    });
  },
  'confirm-dialog:2:part:icon': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('icon').tagName.toLowerCase() === 'div', 'the icon slot is a div');
    });
  },
  'confirm-dialog:2:part:description': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('description').tagName.toLowerCase() === 'div', 'the description is a div');
    });
  },
  'confirm-dialog:2:part:status': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const status = need('status');
      check(status.tagName.toLowerCase() === 'div', 'the status is a div');
      check(status.getAttribute('role') === 'status', 'the status is a live status region');
    });
  },
  'confirm-dialog:2:part:footer': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('footer').tagName.toLowerCase() === 'div', 'the footer is a div');
    });
  },
  'confirm-dialog:2:part:cancel': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('cancel').tagName.toLowerCase() === 'button', 'cancel is a button');
    });
  },
  'confirm-dialog:2:part:confirm': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('confirm').tagName.toLowerCase() === 'button', 'confirm is a button');
    });
  },
  'confirm-dialog:2:part:close': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('close').tagName.toLowerCase() === 'button', 'close is a button');
    });
  },
  'confirm-dialog:2:part:field': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, variant: 'delete', itemName: 'Website Redesign' }, () => {
      const field = need('field');
      check(field.tagName.toLowerCase() === 'input', 'the typed-name field is an input');
    });
  },
  'confirm-dialog:2:part:error': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, error: 'Could not archive.' }, () => {
      const error = need('error');
      check(error.tagName.toLowerCase() === 'div', 'the error part is a div');
    });
  },
  'confirm-dialog:2:part:banner': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, upgrade: true }, () => {
      check(need('banner').tagName.toLowerCase() === 'button', 'the banner CTA is a button');
    });
  },
  // null -- states
  'confirm-dialog:2:state:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the open state is carried');
    });
  },
  'confirm-dialog:2:state:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed state is carried');
      check(part('panel') === null, 'no panel renders while closed');
    });
  },
  'confirm-dialog:2:state:loading': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, loading: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('loading'), 'the loading state is carried');
    });
  },
  'confirm-dialog:2:state:disabled': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, disabled: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('disabled'), 'the disabled state is carried');
    });
  },
  'confirm-dialog:2:state:error': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, error: 'Could not archive.' }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('error'), 'the error state is carried');
    });
  },
  // "alertdialog"
  'confirm-dialog:2:a11y:role': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('panel').getAttribute('role') === 'alertdialog', 'the panel carries role=alertdialog');
    });
  },
  // "Escape closes the dialog"
  'confirm-dialog:2:keyboard:Escape': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      check(part('panel'), 'the dialog is open before Escape');
      await escape();
      check(part('panel') === null, 'Escape closes the confirm dialog');
    });
  },
  // "Tab cycles focus inside the dialog"
  'confirm-dialog:2:keyboard:Tab': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = need('panel');
      const first = document.activeElement as HTMLElement;
      check(panel.contains(first), 'focus is inside the dialog');
      await act(async () => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
      check(panel.contains(document.activeElement), 'Tab keeps focus inside the dialog');
    });
  },
  // "the confirm control, or the typed-name field when required"
  'confirm-dialog:2:focus:entry': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      await act(async () => { await tick(); });
      check(need('panel').contains(document.activeElement), 'focus enters the dialog');
    });
    await withFrame(env, { ...env.args, open: true, variant: 'delete', itemName: 'Website Redesign' }, async () => {
      await act(async () => { await tick(); });
      check(document.activeElement === part('field'), 'the typed-name field receives focus when required');
    });
  },
  // "the opener element"
  'confirm-dialog:2:focus:return': async (_c, env) => {
    const opener = document.createElement('button');
    opener.textContent = 'Archive';
    document.body.appendChild(opener);
    try {
      opener.focus();
      await withFrame(env, { ...env.args, open: true }, async () => {
        await act(async () => { await tick(); });
        await escape();
        await act(async () => { await tick(); });
        check(document.activeElement === opener, 'focus returns to the opener element');
      });
    } finally { opener.remove(); }
  },
  // null -- motion
  'confirm-dialog:2:motion:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const cls = need('panel').className;
      check(cls.includes('motion-safe:transition-[opacity,transform]'), 'the open dialog carries its transition');
    });
  },
  'confirm-dialog:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed frame carries closed');
      check(part('panel') === null, 'no panel renders to carry closed motion');
    });
  },
  'confirm-dialog:2:motion:reducedMotion': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = need('panel');
      check(panel.className.includes('motion-reduce:transition-none'), 'the reduced-motion path disables the transition');
      const bare = [...panel.classList].filter((t) => !t.includes(':') && /^(animate-|transition$|transition-)/.test(t));
      check(bare.length === 0, `unguarded motion utility: ${bare.join(', ')}`);
    });
  },
  // {"minW":44,"minH":44}
  'confirm-dialog:2:target:min': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, upgrade: true }, () => {
      check(need('confirm').className.includes('min-h-[var(--component-field-height)]'), 'confirm clears the 44px floor');
      check(need('cancel').className.includes('min-h-[var(--component-field-height)]'), 'cancel clears the 44px floor');
      check(need('banner').className.includes('min-h-[var(--component-field-height)]'), 'the upgrade banner clears the 44px floor');
    });
  },
  // null -- extras
  'confirm-dialog:3:extra-props:ConfirmDialog': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, 'data-extra-prop': 'forwarded' }, () => {
      check(rootEl()!.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop forwards to the root');
    });
  },
  'confirm-dialog:3:extra-events:ConfirmDialog': async (_c, env) => {
    const fired: string[] = [];
    await withFrame(env, { ...env.args, open: true, onOpen: () => fired.push('onOpen'), onSelect: () => fired.push('onSelect') }, async () => {
      await act(async () => { need('cancel').click(); });
      await act(async () => { await tick(); });
    });
    check(fired.length === 0, 'undeclared callbacks do not fire');
  },
  'confirm-dialog:3:extra-keys:ConfirmDialog': async (_c, env) => {
    const writes: string[] = [];
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    try {
      await withFrame(env, { ...env.args, open: true }, async () => { await act(async () => { await tick(); }); });
    } finally { proto.setItem = real; }
    check(writes.length === 0, 'no undeclared persistence key is written');
  },
  // null -- geometry
  'confirm-dialog:geometry:inset:header': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const header = need('header').className;
      const body = need('body').className;
      const inset = /(?:^|\s)(px-\d+\s+py-\d+)(?:\s|$)/.exec(header)?.[1];
      check(inset, 'the header declares its region inset');
      check(body.includes(inset!), 'the body carries the same region inset');
    });
  },
  'confirm-dialog:geometry:scroll:body': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('body').className.includes('overflow-y-auto'), 'the body is the scroll region');
    });
  },
  'confirm-dialog:geometry:containing-block': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const root = rootEl();
      check(root, 'the root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root!).position)) {
        check(root!.parentElement, 'a pinned root has a containing block');
      }
    });
  },
};
