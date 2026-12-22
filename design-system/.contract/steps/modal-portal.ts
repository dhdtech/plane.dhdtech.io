// Steps for modal-portal: OVR-02 portal wrapper, target manager, layer stacking policy, focus trap
// and return, scroll lock and Escape/outside dismissal. The panel lives in a portal node in the page,
// so every read is scoped to document by the component's own `data-ui="modal-portal"` hook.
import { act } from 'react';
import type { Env, Step } from '../runtime';

const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const part = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-ui="modal-portal"][data-part="${name}"]`);
const need = (name: string): HTMLElement => {
  const el = part(name);
  check(el, `the ${name} part is not in the frame`);
  return el as HTMLElement;
};
const rootEl = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="modal-portal"][data-part="root"]');
const partsOf = (name: string): HTMLElement[] =>
  [...document.querySelectorAll<HTMLElement>(`[data-ui="modal-portal"][data-part="${name}"]`)];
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
  // {"when":"open=true","observe":"the dialog renders into the resolved portal node with aria-modal=true, scroll locked and focus inside"}
  'modal-portal:2:prop:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = need('panel');
      check(panel.getAttribute('aria-modal') === 'true', 'the open panel is modal');
      check(document.body.style.overflow === 'hidden', 'body scroll is locked while open');
      await act(async () => { await tick(); });
      check(panel.contains(document.activeElement), 'focus is inside the modal portal');
    });
  },
  // {"when":"portalId is set","observe":"the portal wrapper creates or reuses one portal node for that id"}
  'modal-portal:2:prop:portalId': async (_c, env) => {
    const id = 'portal-reuse-check';
    await withFrame(env, { ...env.args, open: true, portalId: id }, () => {
      const node = document.getElementById(`portal-${id}`);
      check(node, 'the portal node is created for the portal id');
      check(node!.getAttribute('data-portal-id') === id, 'the portal node carries its portal id');
    });
    await withFrame(env, { ...env.args, open: true, portalId: id }, () => {
      const nodes = [...document.querySelectorAll(`[data-portal-id="${id}"][data-part="portal"]`)];
      check(nodes.length === 1, `the portal id reuses one node, found ${nodes.length}`);
    });
  },
  // {"when":"target is set","observe":"the portal node is appended to the supplied target element"}
  'modal-portal:2:prop:target': async (_c, env) => {
    const target = document.createElement('div');
    target.id = 'modal-portal-target';
    document.body.appendChild(target);
    try {
      await withFrame(env, { ...env.args, open: true, portalId: 'modal-portal-target-id', target }, () => {
        const node = target.querySelector('[data-portal-id="modal-portal-target-id"]');
        check(node, 'the portal node is rendered inside the explicit target');
        check(target.contains(need('panel')), 'the panel is rendered inside the explicit target');
      });
    } finally { target.remove(); }
  },
  // {"when":"position=top","observe":"the panel pins to the top edge and records the position"}
  'modal-portal:2:prop:position': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, position: 'top' }, () => {
      const panel = need('panel');
      check(panel.getAttribute('data-position') === 'top', 'the panel records position=top');
      check(panel.className.includes('top-[calc(env(safe-area-inset-top)+var(--space-8))]'), 'the top panel anchors to the top inset');
    });
    await withFrame(env, { ...env.args, open: true, position: 'center' }, () => {
      check(need('panel').className.includes('top-1/2'), 'the centred panel keeps its centred placement');
    });
  },
  // {"when":"width is set","observe":"the panel takes the requested step of the SM-XXXXL width scale"}
  'modal-portal:2:prop:width': async (_c, env) => {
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
        const panel = need('panel');
        check(panel.getAttribute('data-width') === width, `width=${width} is recorded on the panel`);
        check(panel.className.includes(cls), `width=${width} takes its scale step`);
      });
    }
  },
  // {"when":"fullscreen=true","observe":"the panel fills the viewport and carries the fullscreen state"}
  'modal-portal:2:prop:fullscreen': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, fullscreen: true }, () => {
      const panel = need('panel');
      check(stateOf(panel).split(/\s+/).includes('fullscreen'), 'the fullscreen state is carried');
      check(panel.className.includes('inset-0'), 'the fullscreen panel fills the viewport');
      check(panel.getAttribute('data-width') === 'fullscreen', 'the panel records the fullscreen width');
    });
  },
  // {"when":"layer is set","observe":"the z-index is computed from that layer token plus open order within the layer"}
  'modal-portal:2:prop:layer': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, layer: 'popover' }, () => {
      const panel = need('panel');
      const z = panel.getAttribute('data-z-index') ?? panel.style.zIndex ?? '';
      check(z.includes('var(--layer-popover)'), `the panel z-index reads the popover layer, got "${z}"`);
      check(rootEl()!.getAttribute('data-layer') === 'popover', 'the root records the layer');
    });
  },
  // {"via":"dismiss","on":"close"}
  'modal-portal:2:event:onOpenChange': async (_c, env) => {
    const seen: boolean[] = [];
    await withFrame(env, { ...env.args, open: true, onOpenChange: (v: boolean) => seen.push(v) }, async () => {
      await act(async () => { need('close').click(); });
      await act(async () => { await tick(); });
      check(seen[0] === false, 'closing the modal portal fires onOpenChange(false)');
    });
  },
  // {"via":"activate","on":"confirm"}
  'modal-portal:2:event:onConfirm': async (_c, env) => {
    let fired = 0;
    await withFrame(env, { ...env.args, open: true, onConfirm: () => { fired += 1; } }, async () => {
      await act(async () => { need('confirm').click(); });
      check(fired === 1, 'activating confirm fires onConfirm');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:portal': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const id = String(env.args.portalId ?? 'modal-portal');
      const nodes = [...document.querySelectorAll<HTMLElement>(`[data-part="portal"][data-portal-id="${id}"]`)];
      check(nodes.length === 1, `expected one portal node for ${id}, found ${nodes.length}`);
      check(nodes[0]!.tagName.toLowerCase() === 'div', 'the portal part is a div');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:scrim': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('scrim');
      check(found.length === 1, `expected one scrim, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'div', 'the scrim is a div');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:panel': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('panel');
      check(found.length === 1, `expected one panel, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'div', 'the panel is a div');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:header': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('header');
      check(found.length === 1, `expected one header, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'div', 'the header is a div');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:body': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('body');
      check(found.length === 1, `expected one body, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'div', 'the body is a div');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'modal-portal:2:part:footer': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('footer');
      check(found.length === 1, `expected one footer, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'div', 'the footer is a div');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'modal-portal:2:part:close': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('close');
      check(found.length === 1, `expected one close control, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'button', 'the close control is a button');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'modal-portal:2:part:cancel': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('cancel');
      check(found.length === 1, `expected one cancel control, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'button', 'the cancel control is a button');
    });
  },
  // {"element":"button","multiplicity":"one"}
  'modal-portal:2:part:confirm': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const found = partsOf('confirm');
      check(found.length === 1, `expected one confirm control, found ${found.length}`);
      check(found[0]!.tagName.toLowerCase() === 'button', 'the confirm control is a button');
    });
  },
  // null
  'modal-portal:2:state:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('open'), 'the open state is carried on the root');
    });
  },
  // null
  'modal-portal:2:state:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed state is carried on the root');
      check(part('panel') === null, 'a closed modal portal renders no panel');
    });
  },
  // null
  'modal-portal:2:state:fullscreen': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, fullscreen: true }, () => {
      check(stateOf(need('panel')).split(/\s+/).includes('fullscreen'), 'the fullscreen state is carried on the panel');
    });
  },
  // "the panel is a dialog with an accessible name from the title"
  'modal-portal:2:a11y:role': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, title: 'Edit workspace' }, () => {
      const panel = need('panel');
      check(panel.getAttribute('role') === 'dialog', 'the panel carries role=dialog');
      const id = panel.getAttribute('aria-labelledby');
      check(id, 'the panel names itself via aria-labelledby');
      check(document.getElementById(id!)?.textContent === 'Edit workspace', 'the accessible name equals the title');
    });
  },
  // "Escape closes only the topmost portal"
  'modal-portal:2:keyboard:Escape': async (_c, env) => {
    let top = 0;
    let bottom = 0;
    await withFrame(env, { ...env.args, open: true, portalId: 'mp-bottom', onOpenChange: (v: boolean) => { if (!v) bottom += 1; } }, async () => {
      const topMount = await env.mount({ ...env.args, open: true, portalId: 'mp-top', onOpenChange: (v: boolean) => { if (!v) top += 1; } });
      try {
        await act(async () => { await tick(); });
        await escape();
        check(top === 1, 'Escape did not close the topmost portal');
        check(bottom === 0, 'Escape closed the bottom portal as well');
      } finally { await topMount.unmount(); }
    });
  },
  // "Tab cycles focus inside the topmost portal"
  'modal-portal:2:keyboard:Tab': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = need('panel');
      await act(async () => { await tick(); });
      const first = document.activeElement as HTMLElement;
      check(panel.contains(first), 'focus starts inside the panel');
      await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); });
      check(panel.contains(document.activeElement), 'Tab keeps focus inside the panel');
    });
  },
  // "the first focusable control in the panel"
  'modal-portal:2:focus:entry': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, async () => {
      const panel = need('panel');
      await act(async () => { await tick(); });
      check(panel.contains(document.activeElement), 'focus enters the panel on open');
    });
  },
  // "the opener element through the stack"
  'modal-portal:2:focus:return': async (_c, env) => {
    const opener = document.createElement('button');
    opener.textContent = 'Open portal';
    document.body.appendChild(opener);
    try {
      opener.focus();
      await withFrame(env, { ...env.args, open: true }, async () => {
        await act(async () => { await tick(); });
        await escape();
        await act(async () => { await tick(); });
        check(part('panel') === null, 'Escape closes the portal');
        check(document.activeElement === opener, 'focus returns to the opener element');
      });
    } finally { opener.remove(); }
  },
  // null
  'modal-portal:2:motion:open': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const cls = need('panel').className;
      check(cls.includes('motion-safe:transition-[opacity,transform]'), 'the open panel carries the entrance transition');
      check(cls.includes('motion-reduce:transition-none') || cls.includes('motion-safe:'), 'motion is guarded');
    });
  },
  // null
  'modal-portal:2:motion:closed': async (_c, env) => {
    await withFrame(env, { ...env.args, open: false }, () => {
      check(stateOf(rootEl()).split(/\s+/).includes('closed'), 'the closed frame carries the closed state');
      check(part('panel') === null, 'no panel renders to carry closed motion');
    });
  },
  // "the entrance transition is disabled"
  'modal-portal:2:motion:reducedMotion': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const panel = need('panel');
      const bare = [...panel.classList].filter((t) => !t.includes(':') && /^(animate-|transition$|transition-)/.test(t));
      check(bare.length === 0, `unguarded motion utility: ${bare.join(', ')}`);
    });
  },
  // {"minW":44,"minH":44}
  'modal-portal:2:target:min': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('close').className.includes('min-h-[var(--component-field-height)]'), 'the close control clears the 44px floor');
      check(need('confirm').className.includes('min-h-[var(--component-field-height)]'), 'the confirm control clears the 44px floor');
      check(need('cancel').className.includes('min-h-[var(--component-field-height)]'), 'the cancel control clears the 44px floor');
    });
  },
  // null
  'modal-portal:3:extra-props:ModalPortal': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true, 'data-extra-prop': 'forwarded' }, () => {
      check(rootEl()!.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop forwards to the root');
    });
  },
  // null
  'modal-portal:3:extra-events:ModalPortal': async (_c, env) => {
    const fired: string[] = [];
    await withFrame(env, { ...env.args, open: true, onOpen: () => fired.push('onOpen'), onSelect: () => fired.push('onSelect') }, async () => {
      await act(async () => { need('cancel').click(); });
      await act(async () => { await tick(); });
    });
    check(fired.length === 0, `undeclared callbacks fired: ${fired.join(', ')}`);
  },
  // null
  'modal-portal:3:extra-keys:ModalPortal': async (_c, env) => {
    const writes: string[] = [];
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    try {
      await withFrame(env, { ...env.args, open: true }, async () => { await act(async () => { await tick(); }); });
    } finally { proto.setItem = real; }
    check(writes.length === 0, 'the component writes no undeclared persistence keys');
  },
  // null -- header and body share the region inset
  'modal-portal:geometry:inset:header': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const header = need('header').className;
      const body = need('body').className;
      const inset = /(?:^|\s)(px-\d+\s+py-\d+)(?:\s|$)/.exec(header)?.[1];
      check(inset, 'the header declares its region inset');
      check(body.includes(inset!), 'the body carries the same region inset as the header');
    });
  },
  // null -- the body is the scroll region
  'modal-portal:geometry:scroll:body': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      check(need('body').className.includes('overflow-y-auto'), 'the body is the panel scroll region');
    });
  },
  // null
  'modal-portal:geometry:containing-block': async (_c, env) => {
    await withFrame(env, { ...env.args, open: true }, () => {
      const root = rootEl();
      check(root, 'the root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root!).position)) {
        check(root!.parentElement, 'a pinned root has a containing block');
      }
    });
  },
};
