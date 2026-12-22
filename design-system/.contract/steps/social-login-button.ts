// Steps for social-login-button: one per prose fact. Each step asserts the fact its own case states -- read off contract.json.
import { act } from 'react';
import { type Env, type Step } from '../runtime';
import { defaultMessage } from '../../messages';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };

const rootOf = (host: HTMLElement): HTMLElement => {
  const root = host.querySelector('[data-part="root"]') as HTMLElement | null;
  if (!root) throw new Error('the frame renders no [data-part="root"]');
  return root;
};
const partOf = (host: HTMLElement, name: string): HTMLElement | null =>
  host.querySelector(`[data-part="${name}"]`) as HTMLElement | null;

/** The state tokens the root carries, `data-state` read the way the runtime reads it. */
const statesOf = (el: HTMLElement): string[] =>
  (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);

/** The className as a token set -- jsdom paints no Tailwind, so the class token is the observable carrier. */
const tokensOf = (el: HTMLElement): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const hasToken = (el: HTMLElement, test: (t: string) => boolean): boolean => tokensOf(el).some(test);

/** A pointer event under whichever name the environment carries; the component only reads the type. */
const pointer = async (el: HTMLElement, type: string): Promise<void> => {
  const Ctor = (globalThis as { PointerEvent?: typeof PointerEvent }).PointerEvent ?? MouseEvent;
  await act(async () => { el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true } as EventInit)); });
};
const click = async (el: HTMLElement): Promise<void> => {
  await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
};

/** Normalize a CSS colour through the DOM itself, so `white` and `#FFFFFF` compare equal. */
const norm = (v: string): string => {
  const s = document.createElement('span');
  s.style.color = v;
  document.body.appendChild(s);
  const out = getComputedStyle(s).color;
  s.remove();
  return out;
};

/** The declared palette is the frame's own inline style; read it the way the component writes it. */
const styleOf = (el: HTMLElement): { fill: string; text: string; border: string } => ({
  fill: el.style.backgroundColor,
  text: el.style.color,
  border: el.style.borderTopColor || el.style.borderColor,
});

const rgbOf = (v: string): [number, number, number] => {
  const s = document.createElement('span');
  s.style.color = v;
  document.body.appendChild(s);
  const c = getComputedStyle(s).color;
  s.remove();
  const m = c.match(/\d+(?:\.\d+)?/g) ?? ['0', '0', '0'];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
};
const lin = (c: number): number => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const lum = (rgb: [number, number, number]): number =>
  0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const contrast = (a: string, b: string): number => {
  const la = lum(rgbOf(a)); const lb = lum(rgbOf(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** A declared message's English default -- the value the label renders under no provider. */
const msg = (key: string): string => defaultMessage('social-login-button', key);

export const steps: Record<string, Step> = {
  // {"when":"provider='microsoft'","observe":"the mark part renders the file under design-system/assets/social/microsoft/ and the root paints the microsoft palette"}
  'social-login-button:2:prop:provider': async (_c, env) => {
    const m = await env.mount({ provider: 'microsoft' });
    try {
      const root = rootOf(m.host);
      const s = styleOf(root);
      ok(norm(s.fill) === norm('#FFFFFF'), `provider: the root must paint the microsoft brand/light fill #FFFFFF (got "${s.fill}")`);
      ok(norm(s.border) === norm('#8C8C8C'), `provider: the root must paint the microsoft brand/light border #8C8C8C (got "${s.border}")`);
      ok(norm(s.text) === norm('#5E5E5E'), `provider: the root must paint the microsoft brand/light text #5E5E5E (got "${s.text}")`);
      const mark = partOf(m.host, 'mark') as HTMLImageElement | null;
      ok(mark, 'provider: the mark part must render the microsoft file');
      ok((mark!.getAttribute('src') ?? '').includes('microsoft-symbol'), `provider: the mark must point at the microsoft symbol (got "${mark!.getAttribute('src')}")`);
    } finally { await m.unmount(); }
  },

  // {"when":"intent='signIn'","observe":"the label part renders the provider's signIn message from providers.<id>.labels"}
  'social-login-button:2:prop:intent': async (_c, env) => {
    const m = await env.mount({ provider: 'google', intent: 'signIn' });
    try {
      const label = partOf(m.host, 'label');
      ok(label, 'intent: the label part must render');
      ok(label!.textContent === msg('googleSignIn'), `intent: intent='signIn' must render the declared signIn message "${msg('googleSignIn')}" (got "${label!.textContent}")`);
    } finally { await m.unmount(); }
  },

  // {"when":"appearance='mono'","observe":"the root paints providers.<id>.palette.mono for the active theme; brand paints palette.brand, minimal paints the button outline tokens at intrinsic width with the provider-name message"}
  'social-login-button:2:prop:appearance': async (_c, env) => {
    const mono = await env.mount({ provider: 'google', appearance: 'mono' });
    try {
      const s = styleOf(rootOf(mono.host));
      ok(norm(s.fill) === norm('white'), `appearance: mono must paint palette.mono.fill white (got "${s.fill}")`);
      ok(norm(s.text) === norm('black'), `appearance: mono must paint palette.mono.text black (got "${s.text}")`);
      ok(norm(s.border) === norm('black'), `appearance: mono must paint palette.mono.border black (got "${s.border}")`);
    } finally { await mono.unmount(); }

    const brand = await env.mount({ provider: 'google', appearance: 'brand' });
    try {
      const s = styleOf(rootOf(brand.host));
      ok(norm(s.fill) === norm('#FFFFFF'), `appearance: brand must paint palette.brand.fill #FFFFFF (got "${s.fill}")`);
      ok(norm(s.border) === norm('#747775'), `appearance: brand must paint palette.brand.border #747775 (got "${s.border}")`);
      ok(norm(s.text) === norm('#1F1F1F'), `appearance: brand must paint palette.brand.text #1F1F1F (got "${s.text}")`);
    } finally { await brand.unmount(); }

    const minimal = await env.mount({ provider: 'google', appearance: 'minimal' });
    try {
      const root = rootOf(minimal.host);
      const s = styleOf(root);
      ok(s.fill === '' && s.text === '' && s.border === '', 'appearance: minimal paints no provider palette (the button outline tokens instead)');
      ok(hasToken(root, (t) => t === 'w-auto'), 'appearance: minimal must paint at intrinsic width (w-auto)');
      ok(hasToken(root, (t) => t === 'border-border-strong'), 'appearance: minimal must carry the button outline border tokens');
      const label = partOf(minimal.host, 'label');
      ok(label && label.textContent === msg('googleName'), `appearance: minimal must render the provider-name message "${msg('googleName')}" (got "${label?.textContent}")`);
    } finally { await minimal.unmount(); }
  },

  // {"when":"short=true on microsoft","observe":"the label renders the microsoftSignInShort message"}
  'social-login-button:2:prop:short': async (_c, env) => {
    const m = await env.mount({ provider: 'microsoft', short: true });
    try {
      const label = partOf(m.host, 'label');
      ok(label, 'short: the label part must render');
      ok(label!.textContent === msg('microsoftSignInShort'), `short: short=true on microsoft must render "${msg('microsoftSignInShort')}" (got "${label!.textContent}")`);
    } finally { await m.unmount(); }
  },

  // {"when":"shape='pill' on a provider whose shapes include pill","observe":"the root's corner radius is half its height; a provider without pill keeps its own shape"}
  'social-login-button:2:prop:shape': async (_c, env) => {
    const pillable = await env.mount({ provider: 'google', shape: 'pill' });
    try {
      ok(hasToken(rootOf(pillable.host), (t) => t === 'rounded-full'), 'shape: a provider whose shapes include pill must carry the full-radius (half-height) utility');
    } finally { await pillable.unmount(); }

    const noPill = await env.mount({ provider: 'microsoft', shape: 'pill' });
    try {
      ok(hasToken(rootOf(noPill.host), (t) => t === 'rounded-none'), 'shape: a provider without pill (microsoft, square) must keep its own shape');
    } finally { await noPill.unmount(); }

    const rectOnly = await env.mount({ provider: 'facebook', shape: 'pill' });
    try {
      ok(hasToken(rootOf(rectOnly.host), (t) => t === 'rounded-md'), 'shape: a provider without pill (facebook, rect) must keep its own shape');
    } finally { await rectOnly.unmount(); }
  },

  // {"when":"disabled=true","observe":"the root is not focusable and activation emits nothing"}
  'social-login-button:2:prop:disabled': async (_c, env) => {
    const emitted: number[] = [];
    const m = await env.mount({ provider: 'google', disabled: true, onActivate: () => { emitted.push(1); } });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.disabled === true, 'disabled: the root must be natively disabled');
      root.focus();
      ok(root.ownerDocument.activeElement !== root, 'disabled: the root must not be focusable');
      await click(root);
      ok(emitted.length === 0, `disabled: a disabled button must emit nothing on activation (emitted ${emitted.length})`);
    } finally { await m.unmount(); }
  },

  // {"via":"click","on":"root"}
  'social-login-button:2:event:onActivate': async (_c, env) => {
    const seen: unknown[] = [];
    const m = await env.mount({ provider: 'google', onActivate: (p: unknown) => { seen.push(p); } });
    try {
      await click(rootOf(m.host));
      ok(seen.length === 1, `onActivate: clicking the root fires onActivate exactly once (got ${seen.length})`);
      ok(seen[0] === 'google', `onActivate: the payload is the provider id "google" (got ${JSON.stringify(seen[0])})`);
    } finally { await m.unmount(); }
  },

  // {"element":"img","multiplicity":"optional"}
  'social-login-button:2:part:mark': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const mark = partOf(m.host, 'mark') as HTMLImageElement | null;
      ok(mark, 'mark: the optional mark part must render when the provider\'s file is placed');
      ok(mark!.tagName.toLowerCase() === 'img', `mark: the mark part is an img (got ${mark!.tagName.toLowerCase()})`);
      ok((mark!.getAttribute('src') ?? '').includes('google-'), `mark: the mark must point at the google file (got "${mark!.getAttribute('src')}")`);
      ok(!(mark!.getAttribute('alt') ?? '').trim(), 'mark: alt is empty -- the label carries the provider name');
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'social-login-button:2:part:label': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const labels = m.host.querySelectorAll('[data-part="label"]');
      ok(labels.length === 1, `label: exactly one node carries data-part="label" (got ${labels.length})`);
      ok(labels[0].tagName.toLowerCase() === 'span', `label: the label part is a span (got ${labels[0].tagName.toLowerCase()})`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:2:state:disabled': async (_c, env) => {
    const m = await env.mount({ provider: 'google', disabled: true });
    try {
      const root = rootOf(m.host);
      ok(statesOf(root).includes('disabled'), `state disabled: the root must carry data-state~="disabled" (got "${root.getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:2:state:focused': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host);
      root.focus();
      await act(async () => {});
      ok(statesOf(root).includes('focused'), `state focused: a focused root must carry data-state~="focused" (got "${root.getAttribute('data-state')}")`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:2:state:pressed': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host);
      await pointer(root, 'pointerdown');
      ok(statesOf(root).includes('pressed'), `state pressed: a held pointer must put the root in data-state~="pressed" (got "${root.getAttribute('data-state')}")`);
      await pointer(root, 'pointerup');
      ok(!statesOf(root).includes('pressed'), 'state pressed: releasing the pointer leaves the pressed state');
    } finally { await m.unmount(); }
  },

  // "button"
  'social-login-button:2:a11y:role': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host);
      const role = root.getAttribute('role') ?? (root.tagName.toLowerCase() === 'button' ? 'button' : '');
      ok(role === 'button', `role: the root's role must be "button" (got "${role}")`);
    } finally { await m.unmount(); }
  },

  // {"part":"label","appearance":"brand","provider":"facebook","ratio":4.23,"reason":"provider-mandated colours"}
  'social-login-button:2:contrast-exception:label/brand/facebook': async (_c, env) => {
    const m = await env.mount({ provider: 'facebook', appearance: 'brand' });
    try {
      const s = styleOf(rootOf(m.host));
      ok(norm(s.fill) === norm('#1877F2'), `contrast-exception: facebook brand must paint the declared fill #1877F2 (got "${s.fill}")`);
      ok(norm(s.text) === norm('#FFFFFF'), `contrast-exception: facebook brand must paint the declared text #FFFFFF (got "${s.text}")`);
      const ratio = contrast('#1877F2', '#FFFFFF');
      ok(Math.abs(ratio - 4.23) < 0.01, `contrast-exception: the declared provider palette yields the declared ratio 4.23 (computed ${ratio.toFixed(2)})`);
    } finally { await m.unmount(); }
  },

  // "activates the button"
  'social-login-button:2:keyboard:Enter': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.tagName.toLowerCase() === 'button', `keyboard Enter: activation must be carried by a native <button> (got ${root.tagName.toLowerCase()})`);
      ok(root.disabled === false, 'keyboard Enter: the button must be enabled so Enter reaches its activation');
      ok(root.tabIndex === 0, 'keyboard Enter: the button must be in the tab order');
    } finally { await m.unmount(); }
  },

  // "activates the button"
  'social-login-button:2:keyboard:Space': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host) as HTMLButtonElement;
      ok(root.tagName.toLowerCase() === 'button', `keyboard Space: activation must be carried by a native <button> (got ${root.tagName.toLowerCase()})`);
      ok(root.disabled === false, 'keyboard Space: the button must be enabled so Space reaches its activation');
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:2:motion:pressed': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => t.startsWith('motion-safe:transition')), 'motion pressed: the root must declare a motion-safe transition covering the pressed state');
      await pointer(root, 'pointerdown');
      ok(statesOf(root).includes('pressed'), 'motion pressed: the pressed state must be reachable to paint its motion');
    } finally { await m.unmount(); }
  },

  // "no motion"
  'social-login-button:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount({ provider: 'google' });
    try {
      const root = rootOf(m.host);
      const label = partOf(m.host, 'label');
      const els = [root, ...(label ? [label] : [])];
      const offenders: string[] = [];
      for (const el of els) {
        for (const t of tokensOf(el)) {
          if (!/(animate|transition|transform|scale|rotate|translate|duration|ease)/.test(t)) continue;
          if (t.startsWith('motion-safe:') || t.startsWith('motion-reduce:')) continue;
          offenders.push(t);
        }
      }
      ok(offenders.length === 0, `reduced motion: every motion utility must be guarded by motion-safe: so motion is disabled when reduced (offenders: ${offenders.join(', ')})`);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'social-login-button:2:target:min': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => t === 'min-h-[var(--component-social-height)]'), 'target: the root must declare the 44px min-height floor');
      ok(hasToken(root, (t) => t === 'min-w-[var(--component-social-height)]'), 'target: the root must declare the 44px min-width floor');
      const box = root.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        ok(box.width >= 44 - 1, `target: the root width ${box.width} must clear the declared 44px floor`);
        ok(box.height >= 44 - 1, `target: the root height ${box.height} must clear the declared 44px floor`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:3:extra-props:SocialLoginButton': async (_c, env) => {
    const m = await env.mount({ provider: 'google', intent: 'signIn', appearance: 'mono', short: false, shape: 'pill', onActivate: () => {} });
    try {
      const root = rootOf(m.host);
      for (const declared of ['provider', 'intent', 'appearance', 'short', 'shape', 'onActivate']) {
        ok(!root.hasAttribute(declared), `extra-props: the declared prop "${declared}" must be consumed by the component, never spread onto the root as an attribute`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:3:extra-events:SocialLoginButton': async (_c, env) => {
    const fired: string[] = [];
    const spy = (name: string) => () => { fired.push(name); };
    const m = await env.mount({
      provider: 'google',
      onActivate: spy('onActivate'),
      onChange: spy('onChange'), onOpenChange: spy('onOpenChange'),
      onToggle: spy('onToggle'), onSelect: spy('onSelect'), onValueChange: spy('onValueChange'),
    });
    try {
      const root = rootOf(m.host);
      await click(root);
      await pointer(root, 'pointerdown');
      await pointer(root, 'pointerup');
      ok(fired.includes('onActivate'), 'extra-events: the declared event onActivate must fire');
      ok(fired.every((f) => f === 'onActivate'), `extra-events: driving the button may invoke only the declared events (fired: ${fired.join(', ') || 'none'})`);
    } finally { await m.unmount(); }
  },

  // null
  'social-login-button:3:extra-keys:SocialLoginButton': async (_c, env) => {
    const writes: string[] = [];
    const proto = Storage.prototype;
    const orig = proto.setItem;
    proto.setItem = function (k: string, v: string) { writes.push(String(k)); return orig.call(this, k, v); };
    try {
      const m = await env.mount({ provider: 'google' });
      try {
        const root = rootOf(m.host);
        await click(root);
        await pointer(root, 'pointerdown');
        await pointer(root, 'pointerup');
      } finally { await m.unmount(); }
    } finally { proto.setItem = orig; }
    ok(writes.length === 0, `extra-keys: the button declares no keys, so a driven run must write none (wrote: ${writes.join(', ') || 'none'})`);
  },

  // {"kind":"fill","a":"root"}
  'social-login-button:geometry:fill': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(hasToken(root, (t) => t === 'w-full'), 'fill: the root must carry the full-width utility, so its width is its container content width');
      const cs = getComputedStyle(m.host);
      const given = m.host.clientWidth - (parseFloat(cs.paddingLeft || '0') || 0) - (parseFloat(cs.paddingRight || '0') || 0);
      const width = root.getBoundingClientRect().width;
      ok(given - width <= 2, `fill: the root width ${width} must fill the room it is given ${given}`);
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'social-login-button:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      const container = root.parentElement;
      ok(container, 'containing-block: the root must be laid out inside a containing block');
      const rb = root.getBoundingClientRect();
      const cb = container!.getBoundingClientRect();
      if (cb.width > 0 || cb.height > 0) {
        ok(rb.left >= cb.left - 1 && rb.top >= cb.top - 1, 'containing-block: the root must resolve inside its containing block, never off-canvas');
        ok(rb.right <= cb.right + 1 && rb.bottom <= cb.bottom + 1, 'containing-block: the root must not overflow its containing block');
      }
    } finally { await m.unmount(); }
  },
};
