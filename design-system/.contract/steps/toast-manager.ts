// Steps for toast-manager: OVR-04 global portal manager, imperative useToast API, promise toast
// lifecycle, in-place update/dismiss, ordered stacking, maxVisible and swipe dismissal pass-through.
import { act } from 'react';
import type { Env, Step } from '../runtime';

const check = (ok: unknown, msg: string): void => { if (!ok) throw new Error(msg); };
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
const rootEl = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="toast-manager"][data-part="root"]');
const region = (): HTMLElement | null =>
  document.querySelector<HTMLElement>('[data-ui="toast-manager"][data-part="region"]');
const toastRoots = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-ui="toast"][data-part="root"]'),
];
const clickTestId = async (id: string): Promise<void> => {
  const el = document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`);
  check(el, `the demo control "${id}" is not in the frame`);
  await act(async () => { el!.click(); });
  await act(async () => { await tick(); });
};
const drag = async (el: HTMLElement, from: number, to: number): Promise<void> => {
  await act(async () => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: from })); });
  await act(async () => { el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: to })); });
  await act(async () => { el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: to })); });
  await act(async () => { await tick(); });
};

const withFrame = async (env: Env, args: Record<string, unknown>, body: () => Promise<void> | void): Promise<void> => {
  const m = await env.mount(args);
  try { await body(); } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"position is set","observe":"every toast created through the manager renders in that corner"}
  'toast-manager:1:module:ToastManager': async (_c, env) => {
    check(typeof (env.mod as Record<string, unknown>)['ToastManager'] !== 'undefined', 'the module exports ToastManager');
  },
  'toast-manager:2:prop:position': async (_c, env) => {
    await withFrame(env, { ...env.args, position: 'top-left' }, async () => {
      await clickTestId('fire-toast');
      const toast = toastRoots()[0];
      check(toast, 'a toast renders in the manager');
      check(toast!.className.includes('top-[calc('), 'position=top-left anchors the toast to the top');
      check(toast!.className.includes('left-[var(--space-4)]'), 'position=top-left anchors the toast to the left');
    });
  },
  // {"when":"maxVisible is set","observe":"no more than maxVisible toasts render, in creation order"}
  'toast-manager:2:prop:maxVisible': async (_c, env) => {
    await withFrame(env, { ...env.args, maxVisible: 2 }, async () => {
      await clickTestId('fire-many');
      const texts = toastRoots().map((el) => el.textContent ?? '');
      check(texts.length === 2, `expected two visible toasts, found ${texts.length}`);
      check(texts[0]!.includes('First message.') && texts[1]!.includes('Second message.'), 'visible toasts follow creation order');
    });
  },
  // {"when":"swipeToDismiss is set","observe":"swipe dismissal is forwarded to every toast"}
  'toast-manager:2:prop:swipeToDismiss': async (_c, env) => {
    await withFrame(env, { ...env.args, swipeToDismiss: false }, async () => {
      await clickTestId('fire-toast');
      const toast = toastRoots()[0]!;
      await drag(toast, 100, 400);
      check(toastRoots().length === 1, 'swipeToDismiss=false still dismissed the toast');
    });
    await withFrame(env, { ...env.args, swipeToDismiss: true }, async () => {
      await clickTestId('fire-toast');
      const toast = toastRoots()[0]!;
      await drag(toast, 100, 400);
      check(toastRoots().length === 0, 'swipeToDismiss=true did not dismiss the toast on a long swipe');
    });
  },
  // {"when":"label is set","observe":"the manager region's accessible name is the label"}
  'toast-manager:2:prop:label': async (_c, env) => {
    await withFrame(env, { ...env.args, label: 'Alerts' }, () => {
      check(region(), 'the manager region renders');
      check(region()!.getAttribute('aria-label') === 'Alerts', 'the region accessible name equals label');
    });
  },
  // null -- parts
  'toast-manager:2:part:root': async (_c, env) => {
    await withFrame(env, env.args, () => {
      check(rootEl(), 'the root part renders');
      check(rootEl()!.tagName.toLowerCase() === 'div', 'the root part is a div');
    });
  },
  'toast-manager:2:part:region': async (_c, env) => {
    await withFrame(env, env.args, () => {
      check(region(), 'the region part renders');
      check(region()!.tagName.toLowerCase() === 'div', 'the region part is a div');
    });
  },
  // "region"
  'toast-manager:2:a11y:role': async (_c, env) => {
    await withFrame(env, env.args, () => {
      check(region()!.getAttribute('role') === 'region', 'the region carries role=region');
    });
  },
  // "the manager renders no motion of its own"
  'toast-manager:2:motion:reducedMotion': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const root = rootEl()!;
      const bare = [...root.classList].filter((t) => !t.includes(':') && /^(animate-|transition$|transition-)/.test(t));
      check(bare.length === 0, `unguarded motion utility: ${bare.join(', ')}`);
    });
  },
  // {"minW":44,"minH":44}
  'toast-manager:2:target:min': async (_c, env) => {
    await withFrame(env, env.args, async () => {
      await clickTestId('fire-toast');
      const close = document.querySelector<HTMLElement>('[data-ui="toast"] [data-part="close"]');
      check(close, 'the toast close control renders');
      check(close!.className.includes('min-h-[var(--component-field-height)]'), 'the toast close control clears the 44px floor');
    });
  },
  // null -- extras
  'toast-manager:3:extra-props:ToastManager': async (_c, env) => {
    await withFrame(env, { ...env.args, 'data-extra-prop': 'forwarded' }, () => {
      check(rootEl()!.getAttribute('data-extra-prop') === 'forwarded', 'an undeclared prop forwards to the root');
    });
  },
  'toast-manager:3:extra-events:ToastManager': async (_c, env) => {
    const fired: string[] = [];
    await withFrame(env, { ...env.args, onOpen: () => fired.push('onOpen'), onSelect: () => fired.push('onSelect') }, async () => {
      await clickTestId('fire-toast');
    });
    check(fired.length === 0, 'undeclared callbacks do not fire');
  },
  'toast-manager:3:extra-keys:ToastManager': async (_c, env) => {
    const writes: string[] = [];
    const proto = Object.getPrototypeOf(window.localStorage) as Storage;
    const real = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(k); return real.call(this, k, v); };
    try {
      await withFrame(env, env.args, async () => { await clickTestId('fire-toast'); });
    } finally { proto.setItem = real; }
    check(writes.length === 0, 'no undeclared persistence key is written');
  },
  // null -- geometry
  'toast-manager:geometry:containing-block': async (_c, env) => {
    await withFrame(env, env.args, () => {
      const root = rootEl();
      check(root, 'the root renders');
      if (['fixed', 'absolute'].includes(getComputedStyle(root!).position)) {
        check(root!.parentElement, 'a pinned root has a containing block');
      }
    });
  },
};
