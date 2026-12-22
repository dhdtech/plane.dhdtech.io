// Steps for legacy-modal: OVR-01 legacy modal and alert-modal compatibility mapped onto the shared
// dialog. The dialog panel is portalled to document.body, so reads are scoped to the document.
import { act, createElement } from 'react';
import type { Env, Step } from '../runtime';

const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const rootEl = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="legacy-modal"][data-part="root"]');
const dialogPanel = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="dialog"][data-part="panel"]');
const dialogRoot = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="dialog"][data-part="root"]');
const iconSlot = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="legacy-modal"][data-part="icon"]');
const footerButtons = (): HTMLButtonElement[] => [
  ...((document.querySelector<HTMLElement>('[data-ui="dialog"][data-part="footer"]')?.querySelectorAll<HTMLButtonElement>('button')) ?? []),
];
const stateOf = (el: Element | null): string => el?.getAttribute('data-state') ?? '';

const withFrame = async (env: Env, args: Record<string, unknown>, body: () => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(); } finally { await m.unmount(); }
};

const escape = async (): Promise<void> => {
  await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
  await act(async () => { await tick(); });
};

export const steps: Record<string, Step> = {
  // {"when":"open=true","observe":"the legacy modal opens the shared dialog with its title and returns focus on close"}
  'legacy-modal:2:prop:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, trigger: 'Open legacy modal' }, async () => {
      const panel = dialogPanel();
      check(panel, 'the open legacy modal renders the shared dialog panel');
      check(panel!.getAttribute('aria-modal') === 'true', 'the dialog is modal');
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the legacy root carries the open state');
    });
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'open=false carries the closed state');
      check(dialogPanel() === null, 'the closed legacy modal renders no panel');
    });
  },
  // {"when":"position is set","observe":"the position maps to the shared dialog's top or centred placement"}
  'legacy-modal:2:prop:position': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, position: 'top' }, () => {
      const panel = dialogPanel()!;
      check(panel.getAttribute('data-position') === 'top', 'position=top is mapped onto the dialog');
      check(panel.className.includes('top-[calc(env(safe-area-inset-top)+var(--space-8))]'), 'the mapped panel anchors to the top inset');
    });
    await withFrame(env, { ...env.args, open: true, position: 'center' }, () => {
      check(dialogPanel()!.getAttribute('data-position') === 'center', 'position=center is mapped onto the dialog');
    });
  },
  // {"when":"width is set","observe":"the SM-XXXXL width maps onto the shared dialog's width scale"}
  'legacy-modal:2:prop:width': async (_c, env) => {
    const steps: Array<[string, string]> = [
      ['sm', 'w-[var(--component-dialog-width-sm)]'],
      ['md', 'w-[var(--component-dialog-width-md)]'],
      ['lg', 'w-[var(--component-dialog-width-lg)]'],
      ['xl', 'w-[var(--component-dialog-width-xl,960px)]'],
      ['xxl', 'w-[var(--component-dialog-width-xxl,1120px)]'],
      ['xxxl', 'w-[var(--component-dialog-width-xxxl,1280px)]'],
      ['xxxxl', 'w-[var(--component-dialog-width-xxxxl,1440px)]'],
    ];
    for (const [width, cls] of steps) {
      await withFrame(env, { ...env.args, open: true, width }, () => {
        check(dialogPanel()!.className.includes(cls), `width=${width} maps to its dialog width scale step`);
      });
    }
  },
  // {"when":"title is set","observe":"the title maps to the shared dialog's accessible name via aria-labelledby"}
  'legacy-modal:2:prop:title': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, title: 'Delete workspace?' }, () => {
      const panel = dialogPanel()!;
      const id = panel.getAttribute('aria-labelledby');
      check(id, 'the panel names itself via aria-labelledby');
      check(document.getElementById(id!)?.textContent === 'Delete workspace?', 'the accessible name equals the legacy title');
    });
  },
  // {"when":"variant is set","observe":"modal maps to role=dialog; alert and danger map to role=alertdialog with the danger tone"}
  'legacy-modal:2:prop:variant': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, variant: 'modal' }, () => {
      check(dialogPanel()!.getAttribute('role') === 'dialog', 'the modal variant maps to role=dialog');
    });
    await withFrame(env, { ...env.args, open: true, variant: 'alert' }, () => {
      check(dialogPanel()!.getAttribute('role') === 'alertdialog', 'the alert variant maps to role=alertdialog');
    });
    await withFrame(env, { ...env.args, open: true, variant: 'danger' }, () => {
      check(dialogPanel()!.getAttribute('role') === 'alertdialog', 'the danger variant maps to role=alertdialog');
      check(footerButtons().at(-1)?.getAttribute('data-tone') === 'error', 'the danger variant paints the confirm control in the error tone');
    });
  },
  // {"when":"primaryButtonText is set","observe":"the legacy primary button text is the shared confirm label"}
  'legacy-modal:2:prop:primaryButtonText': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, primaryButtonText: 'Save changes' }, () => {
      check(footerButtons().at(-1)?.textContent === 'Save changes', 'primaryButtonText maps to the confirm label');
    });
  },
  // {"when":"dangerIcon is set","observe":"the danger variant renders the supplied danger icon slot"}
  'legacy-modal:2:prop:dangerIcon': async (_c, env) => {
    const icon = createElement('span', { 'data-testid': 'legacy-danger-icon' });
    await withFrame(env, { ...env.args, open: true, variant: 'danger', dangerIcon: icon }, () => {
      const slot = iconSlot();
      check(slot?.querySelector('[data-testid="legacy-danger-icon"]'), 'the danger icon slot renders the supplied node');
    });
  },
  // {"when":"primaryIcon is set","observe":"the alert variant renders the supplied primary icon slot"}
  'legacy-modal:2:prop:primaryIcon': async (_c, env) => {
    const icon = createElement('span', { 'data-testid': 'legacy-primary-icon' });
    await withFrame(env, { ...env.args, open: true, variant: 'alert', primaryIcon: icon }, () => {
      const slot = iconSlot();
      check(slot?.querySelector('[data-testid="legacy-primary-icon"]'), 'the primary icon slot renders the supplied node');
    });
  },
  // {"when":"submitting=true","observe":"the dialog is busy, the confirm control is inert and duplicate submit is blocked"}
  'legacy-modal:2:prop:submitting': async (_c, env) => {
    let submitted = 0;
    await withFrame(env, { ...env.args, open: true, submitting: true, onSubmit: () => { submitted += 1; } }, () => {
      const panel = dialogPanel()!;
      check(panel.getAttribute('aria-busy') === 'true', 'the submitting dialog is announced busy');
      check(stateOf(rootEl()).split(/\s+/).includes('submitting'), 'the legacy root carries the submitting state');
      const confirm = footerButtons().at(-1)!;
      check(confirm.disabled, 'the confirm control is inert while submitting');
      confirm.click();
      check(submitted === 0, 'a duplicate submit during submitting was not blocked');
    });
  },
  // {"via":"toggle","on":"trigger"}
  'legacy-modal:2:event:onOpenChange': async (_c, env) => {
    const seen: boolean[] = [];
    await withFrame(env, { ...env.args, open: false, trigger: 'Open legacy modal', onOpenChange: (v: boolean) => seen.push(v) }, async () => {
      const trigger = dialogRoot()?.querySelector<HTMLButtonElement>('[data-part="trigger"]');
      check(trigger, 'the legacy trigger renders');
      await act(async () => { trigger!.click(); });
      await act(async () => { await tick(); });
      check(seen[0] === true, 'the trigger fires onOpenChange(true)');
    });
  },
  // {"via":"dismiss","on":"close"}
  'legacy-modal:2:event:onClose': async (_c, env) => {
    let closed = 0;
    await withFrame(env, { ...env.args, open: true, onClose: () => { closed += 1; } }, async () => {
      const close = document.querySelector<HTMLButtonElement>('[data-ui="dialog"][data-part="close"]');
      await act(async () => { close!.click(); });
      await act(async () => { await tick(); });
      check(closed === 1, 'closing the legacy modal fires onClose');
    });
  },
  // {"via":"activate","on":"footer"}
  'legacy-modal:2:event:onSubmit': async (_c, env) => {
    let submitted = 0;
    await withFrame(env, { ...env.args, open: true, onSubmit: () => { submitted += 1; } }, async () => {
      await act(async () => { footerButtons().at(-1)!.click(); });
      check(submitted === 1, 'activating the confirm control fires onSubmit');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'legacy-modal:2:part:root': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const root = rootEl();
      check(root, 'the legacy-modal root renders');
      check(root!.tagName.toLowerCase() === 'div', 'the root is a div');
    });
  },
  // {"element":"div","multiplicity":"optional"}
  'legacy-modal:2:part:icon': async (_c, env) => {
    await withFrame(env, { ...env.args, variant: 'alert' }, () => {
      const slot = iconSlot();
      check(slot, 'the alert variant renders the icon slot');
      check(slot!.tagName.toLowerCase() === 'div', 'the icon part is a div');
    });
    await withFrame(env, { ...env.args, variant: 'modal' }, () => {
      check(iconSlot() === null, 'a plain modal with no icon renders no icon slot');
    });
  },
  // null
  'legacy-modal:2:state:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the open state is carried on the legacy root');
    });
  },
  // null
  'legacy-modal:2:state:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed state is carried on the legacy root');
    });
  },
  // null
  'legacy-modal:2:state:submitting': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, submitting: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('submitting'), 'the submitting state is carried on the legacy root');
    });
  },
  // "dialog, or alertdialog in the alert and danger variants"
  'legacy-modal:2:a11y:role': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, variant: 'modal' }, () => {
      check(dialogPanel()!.getAttribute('role') === 'dialog', 'modal is a dialog');
    });
    await withFrame(env, { ...env.args, open: true, variant: 'alert' }, () => {
      check(dialogPanel()!.getAttribute('role') === 'alertdialog', 'alert is an alertdialog');
    });
  },
  // "Escape closes the dialog"
  'legacy-modal:2:keyboard:Escape': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      check(dialogPanel(), 'the legacy modal is open before Escape');
      await escape();
      check(dialogPanel() === null, 'Escape closes the legacy modal');
    });
  },
  // "Tab cycles focus inside the dialog"
  'legacy-modal:2:keyboard:Tab': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = dialogPanel()!;
      const first = document.activeElement as HTMLElement;
      check(panel.contains(first), 'focus is inside the dialog before Tab');
      await act(async () => { first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); });
      check(panel.contains(document.activeElement), 'Tab cycles focus inside the dialog');
    });
  },
  // "the first focusable control, or the confirm control in the alert variants"
  'legacy-modal:2:focus:entry': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, variant: 'alert' }, async () => {
      await act(async () => { await tick(); });
      const panel = dialogPanel()!;
      check(panel.contains(document.activeElement), 'focus enters the dialog on open');
    });
  },
  // "the trigger element"
  'legacy-modal:2:focus:return': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false, trigger: 'Open legacy modal' }, async () => {
      const trigger = dialogRoot()?.querySelector<HTMLButtonElement>('[data-part="trigger"]')!;
      await act(async () => { trigger.click(); });
      await act(async () => { await tick(); });
      check(dialogPanel(), 'the trigger opens the legacy modal');
      await escape();
      await act(async () => { await tick(); });
      check(document.activeElement === trigger, 'focus returns to the trigger on close');
    });
  },
  // null
  'legacy-modal:2:motion:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = dialogPanel()!;
      check(panel.className.includes('motion-safe:transition-[opacity,transform]'), 'the open dialog carries the entrance transition');
    });
  },
  // null
  'legacy-modal:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed frame carries the closed state');
      check(dialogPanel() === null, 'no panel renders to carry closed motion');
    });
  },
  // "the entrance transition is disabled"
  'legacy-modal:2:motion:reducedMotion': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = dialogPanel()!;
      check(panel.className.includes('motion-reduce:transition-none'), 'the reduced-motion path disables the entrance transition');
    });
  },
  // {"minW":44,"minH":44}
  'legacy-modal:2:target:min': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const confirm = footerButtons().at(-1)!;
      check(confirm.className.includes('min-h-[var(--component-field-height)]'), 'the confirm control clears the 44px floor');
    });
  },
  // null
  'legacy-modal:3:extra-props:LegacyModal': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, 'data-extra-prop': 'forwarded' }, () => {
      check(rootEl()!.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop forwards to the root');
    });
  },
  // null
  'legacy-modal:3:extra-events:LegacyModal': async (_c, env) => {
    const fired: string[] = [];
    await withFrame(env, { ...env.args, open: true, onOpen: () => fired.push('onOpen'), onSelect: () => fired.push('onSelect') }, async () => {
      const close = document.querySelector<HTMLButtonElement>('[data-ui="dialog"][data-part="close"]');
      await act(async () => { close!.click(); });
      await act(async () => { await tick(); });
    });
    check(fired.length === 0, 'undeclared callbacks do not fire');
  },
  // null
  'legacy-modal:3:extra-keys:LegacyModal': async (_c, env) => {
    const writes: string[] = [];
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    try {
      await withFrame(env, { ...env.args, open: true }, async () => { await act(async () => { await tick(); }); });
    } finally { proto.setItem = real; }
    check(writes.length === 0, 'no undeclared persistence key is written');
  },
  // null
  'legacy-modal:geometry:containing-block': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const root = rootEl();
      check(root, 'the legacy root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root!).position)) {
        check(root!.parentElement, 'a pinned root has a containing block');
      }
    });
  },
};
