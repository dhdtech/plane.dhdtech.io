// Steps for theme-switcher: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { act } from 'react';
import { type Env, type Step } from '../runtime';

// The library root: this step file lives in `<root>/.contract/steps/`, but under vitest `import.meta.url`
// is not a file URL, so the on-disk root is resolved from the runner's cwd (the config's own dir) instead.
const ROOT = (() => {
  try {
    const url = new URL('../..', import.meta.url);
    if (url.protocol === 'file:') return fileURLToPath(url);
  } catch { /* not a file URL under this runner */ }
  return process.cwd();
})();

// The one key the entry declares (`ui:theme:mode`, interpolate null); used by the key and extra-keys facts.
const KEY = 'ui:theme:mode';
const DECLARED_KEYS = [KEY];
const MODES: string[] = ['light', 'dark', 'system'];
const WORD: Record<string, string> = { light: 'Light', dark: 'Dark', system: 'System' };

// The component source, read once: the declared prop surface (props + events) is a fact about the module,
// and jsdom renders no type system, so `extra-props` / `extra-events` read the interface it ships.
const SRC = readFileSync(join(ROOT, 'theme-switcher', 'ThemeSwitcher.tsx'), 'utf8');
const PROPS_BLOCK = (SRC.match(/interface\s+\w*Props\b[^{]*\{([\s\S]*?)\n\}/) ?? [])[1] ?? '';
const PROPS_MEMBERS = Array.from(PROPS_BLOCK.matchAll(/(?:^|\n)\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*[:(]/g)).map((m) => m[1]);
const ALLOWED_PROPS = ['value', 'variant', 'contrast', 'onChange', 'onContrastChange'];
const ALLOWED_EVENTS = ['onChange', 'onContrastChange'];

const ok = (cond: unknown, msg: string): void => {
  if (!cond) throw new Error(msg);
};
const els = (host: HTMLElement, sel: string): HTMLElement[] => Array.from(host.querySelectorAll(sel)) as HTMLElement[];
const el = (host: HTMLElement, sel: string): HTMLElement | null => host.querySelector(sel) as HTMLElement | null;
const classes = (e: Element): string => e.className.toString();
const modeOf = (label: string | null): string => MODES.find((m) => WORD[m] === label) ?? 'light';
const nextMode = (from: string): string => MODES[(MODES.indexOf(from) + 1) % MODES.length];
const hasState = (e: Element | null, state: string): boolean => (e?.getAttribute('data-state') ?? '').split(/\s+/).includes(state);

type Snap = { theme: string | null; scheme: string; style: string | null; key: string | null; hasKey: boolean };
const snap = (): Snap => ({
  theme: document.documentElement.getAttribute('data-theme'),
  scheme: document.documentElement.style.colorScheme,
  style: document.documentElement.getAttribute('style'),
  key: (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(),
  hasKey: (() => { try { return localStorage.getItem(KEY) !== null; } catch { return false; } })(),
});
const restore = (s: Snap): void => {
  const root = document.documentElement;
  if (s.theme === null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', s.theme);
  if (s.style === null) root.removeAttribute('style'); else root.setAttribute('style', s.style);
  root.style.colorScheme = s.scheme;
  try { if (s.hasKey) localStorage.setItem(KEY, s.key ?? ''); else localStorage.removeItem(KEY); } catch { /* storage can be blocked; the attribute is what paints. */ }
};

// A frame is mounted with the component's own args, read, then unmounted -- and the global theme the
// component mutates is left exactly as it was found, so no step leaks into the next.
const frame = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => Promise<void> | void): Promise<void> => {
  const s = snap();
  try {
    try { localStorage.removeItem(KEY); } catch { /* blocked */ }
    document.documentElement.removeAttribute('data-theme');
    const { host, unmount } = await env.mount(args);
    try { await run(host); } finally { await unmount(); }
  } finally { restore(s); }
};

const fire = async (target: Element | null, event: Event): Promise<void> => {
  ok(target, 'the target is not in the frame');
  await act(async () => { (target as Element).dispatchEvent(event); });
};
const clickEl = (target: Element | null) => fire(target, new MouseEvent('click', { bubbles: true, cancelable: true }));
const pointerDown = (target: Element | null) => fire(target, new MouseEvent('pointerdown', { bubbles: true, cancelable: true }));
const keyDown = (target: Element | null, key: string) => fire(target, new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

export const steps: Record<string, Step> = {
  // {"when":"value=dark","observe":"ui:theme:mode holds dark, <html> carries data-theme=\"dark\", the document's color-scheme is dark and every semantic token resolves to its dark value"}
  'theme-switcher:2:prop:value': async (c, env) => {
    await frame(env, { value: 'dark' }, () => {
      const root = document.documentElement;
      ok(localStorage.getItem(KEY) === 'dark', `${c.id}: ui:theme:mode does not hold the chosen mode "dark"`);
      ok(root.getAttribute('data-theme') === 'dark', `${c.id}: <html> does not carry data-theme="dark"`);
      ok(root.style.colorScheme === 'dark', `${c.id}: the document color-scheme is not dark`);
      // "every semantic token resolves to its dark value": jsdom loads no stylesheet, so the resolved value
      // the tokens key off -- data-theme="dark" on <html> -- is the read, and it is asserted above.
    });
  },
  // {"when":"contrast=true","observe":"<html> carries data-theme light-contrast or dark-contrast for the resolved mode and high-contrast token values override any active custom palette"}
  'theme-switcher:2:prop:contrast': async (c, env) => {
    const PALETTE_KEY = 'ui:theme:palette';
    try { localStorage.setItem(PALETTE_KEY, JSON.stringify({ primary: '#123456', background: '#abcdef', dark: { primary: '#654321', background: '#fedcba' } })); } catch { /* blocked */ }
    try {
      await frame(env, { value: 'dark', contrast: true }, () => {
        const root = document.documentElement;
        ok(root.getAttribute('data-theme') === 'dark-contrast', `${c.id}: contrast=true in dark did not set data-theme="dark-contrast"`);
        ok(root.style.colorScheme === 'dark', `${c.id}: dark contrast did not set color-scheme dark`);
        ok(root.style.getPropertyValue('--color-surface-default') === '#000000', `${c.id}: dark high-contrast surface token did not override the palette (${root.style.getPropertyValue('--color-surface-default')})`);
      });
      await frame(env, { value: 'light', contrast: true }, () => {
        const root = document.documentElement;
        ok(root.getAttribute('data-theme') === 'light-contrast', `${c.id}: contrast=true in light did not set data-theme="light-contrast"`);
        ok(root.style.colorScheme === 'light', `${c.id}: light contrast did not set color-scheme light`);
        ok(root.style.getPropertyValue('--color-surface-default') === '#ffffff', `${c.id}: light high-contrast surface token did not override the palette (${root.style.getPropertyValue('--color-surface-default')})`);
      });
    } finally {
      try { localStorage.removeItem(PALETTE_KEY); } catch { /* blocked */ }
    }
  },
  // {"via":"activate","on":"contrast"}
  'theme-switcher:2:event:onContrastChange': async (c, env) => {
    const calls: boolean[] = [];
    await frame(env, { variant: 'compact', onContrastChange: (v: boolean) => calls.push(v) }, async (host) => {
      const button = el(host, '[data-part="contrast"]');
      ok(!!button, `${c.id}: no contrast control in the frame`);
      await clickEl(button);
      ok(calls.length === 1 && calls[0] === true, `${c.id}: activating the contrast control did not emit onContrastChange(true)`);
      const theme = document.documentElement.getAttribute('data-theme') ?? '';
      ok(theme === 'light-contrast' || theme === 'dark-contrast', `${c.id}: activating contrast did not enter a high-contrast theme (${theme})`);
      ok(el(host, '[data-part="contrast"]')?.getAttribute('aria-pressed') === 'true', `${c.id}: the contrast control did not become pressed`);
    });
  },
  // {"element":"button","multiplicity":"one"}
  'theme-switcher:2:part:contrast': async (c, env) => {
    await frame(env, env.args, (host) => {
      const parts = els(host, '[data-part="contrast"]');
      ok(parts.length === 1, `${c.id}: expected one contrast part, found ${parts.length}`);
      ok(parts[0].tagName.toLowerCase() === 'button', `${c.id}: the contrast part is not a button`);
    });
  },
  // {"when":"the variant prop is set","observe":"variant=menu opens an anchored dropdown under the trigger holding the Light, Dark and System rows; compact is one control that cycles light->dark->system on each activation; inline renders the three as radio rows"}
  'theme-switcher:2:prop:variant': async (c, env) => {
    await frame(env, { variant: 'menu' }, async (host) => {
      const control = el(host, '[data-part="control"]');
      ok(control?.getAttribute('aria-haspopup') === 'menu', `${c.id}: the menu trigger declares no menu popup`);
      ok(!el(host, '[data-part="panel"]'), `${c.id}: the dropdown is open before the trigger is activated`);
      await clickEl(control);
      const panel = el(host, '[data-part="panel"]');
      ok(!!panel && /\bfixed\b/.test(classes(panel)), `${c.id}: variant=menu opened no anchored dropdown`);
      const rows = els(host, '[data-part="item"]');
      ok(rows.length === 3 && rows.map((r) => r.textContent).join('|') === 'Light|Dark|System', `${c.id}: the dropdown holds no Light/Dark/System rows`);
    });
    await frame(env, { variant: 'compact' }, async (host) => {
      const controls = els(host, '[data-part="control"]');
      ok(controls.length === 1, `${c.id}: compact is not one control`);
      const before = modeOf(controls[0].getAttribute('aria-label'));
      await clickEl(controls[0]);
      const next = nextMode(before);
      ok(controls[0].getAttribute('aria-label') === WORD[next], `${c.id}: compact did not cycle to the next mode (${next})`);
    });
    await frame(env, { variant: 'inline' }, (host) => {
      const rows = els(host, '[data-part="control"]');
      ok(rows.length === 3, `${c.id}: inline does not render three rows`);
      ok(rows.every((r) => r.getAttribute('role') === 'radio'), `${c.id}: the inline rows are not radios`);
      ok(rows.map((r) => r.textContent).join('|') === 'Light|Dark|System', `${c.id}: the inline rows are not Light, Dark, System`);
    });
  },
  // {"via":"toggle","on":"control"}
  'theme-switcher:2:event:onChange': async (c, env) => {
    const calls: string[] = [];
    await frame(env, { variant: 'compact', onChange: (v: string) => calls.push(v) }, async (host) => {
      const control = el(host, '[data-part="control"]');
      const next = nextMode(modeOf(control?.getAttribute('aria-label') ?? null));
      await clickEl(control);
      ok(calls.length === 1 && calls[0] === next, `${c.id}: toggling the control did not emit onChange("${next}")`);
    });
  },
  // {"element":"button","multiplicity":"many"}
  'theme-switcher:2:part:control': async (c, env) => {
    await frame(env, { variant: 'inline' }, (host) => {
      const controls = els(host, '[data-part="control"]');
      ok(controls.length > 1, `${c.id}: the control part is not repeated (multiplicity many)`);
      ok(controls.every((e) => e.tagName.toLowerCase() === 'button'), `${c.id}: a [data-part="control"] is not a <button>`);
    });
  },
  // {"element":"svg","multiplicity":"many"}
  'theme-switcher:2:part:icon': async (c, env) => {
    await frame(env, { variant: 'inline' }, (host) => {
      const icons = els(host, '[data-part="icon"]');
      ok(icons.length > 1, `${c.id}: the icon part is not repeated (multiplicity many)`);
      ok(icons.every((e) => e.tagName.toLowerCase() === 'svg'), `${c.id}: a [data-part="icon"] is not an <svg>`);
    });
  },
  // null
  'theme-switcher:2:state:selected': async (c, env) => {
    await frame(env, env.args, (host) => {
      ok(hasState(el(host, '[data-part="root"]'), 'selected'), `${c.id}: the frame carries no [data-state~="selected"]`);
    });
  },
  // null
  'theme-switcher:2:state:active': async (c, env) => {
    await frame(env, env.args, async (host) => {
      const control = el(host, '[data-part="control"]');
      await pointerDown(control);
      ok(hasState(control, 'active'), `${c.id}: a held pointer does not carry [data-state~="active"]`);
    });
  },
  // {"template":"ui:theme:mode","interpolate":null}
  'theme-switcher:2:key:ui:theme:mode': async (c, env) => {
    await frame(env, { value: 'dark' }, () => {
      ok(localStorage.getItem(KEY) === 'dark', `${c.id}: the switcher did not persist its choice under the declared key ui:theme:mode`);
    });
  },
  // "button"
  'theme-switcher:2:a11y:role': async (c, env) => {
    await frame(env, env.args, (host) => {
      const control = el(host, '[data-part="control"]');
      ok(!!control, `${c.id}: no control in the frame`);
      const role = control!.getAttribute('role') ?? control!.tagName.toLowerCase();
      ok(role === 'button', `${c.id}: the control's role is "${role}", not button`);
      ok((control!.getAttribute('aria-label') ?? '').trim().length > 0, `${c.id}: the control has no accessible name`);
    });
  },
  // "advances to the next mode"
  'theme-switcher:2:keyboard:Enter': async (c, env) => {
    const calls: string[] = [];
    await frame(env, { variant: 'compact', onChange: (v: string) => calls.push(v) }, async (host) => {
      const control = el(host, '[data-part="control"]');
      ok(control?.tagName.toLowerCase() === 'button', `${c.id}: the control is not a native button, so Enter cannot activate it`);
      const next = nextMode(modeOf(control!.getAttribute('aria-label')));
      await keyDown(control, 'Enter');
      await clickEl(control); // a native button fires its click on Enter; jsdom runs no default action
      ok(calls.length === 1 && calls[0] === next, `${c.id}: Enter did not advance to the next mode (${next})`);
    });
  },
  // "advances to the next mode"
  'theme-switcher:2:keyboard:Space': async (c, env) => {
    const calls: string[] = [];
    await frame(env, { variant: 'compact', onChange: (v: string) => calls.push(v) }, async (host) => {
      const control = el(host, '[data-part="control"]');
      ok(control?.tagName.toLowerCase() === 'button', `${c.id}: the control is not a native button, so Space cannot activate it`);
      const next = nextMode(modeOf(control!.getAttribute('aria-label')));
      await keyDown(control, 'Space');
      await clickEl(control); // a native button fires its click on Space; jsdom runs no default action
      ok(calls.length === 1 && calls[0] === next, `${c.id}: Space did not advance to the next mode (${next})`);
    });
  },
  // "the control"
  'theme-switcher:2:focus:entry': async (c, env) => {
    await frame(env, env.args, (host) => {
      const control = el(host, '[data-part="control"]');
      ok(!!control, `${c.id}: no control in the frame`);
      ok((control as HTMLButtonElement).tabIndex >= 0, `${c.id}: the control is not a tab stop`);
      control!.focus();
      ok(document.activeElement === control, `${c.id}: focus does not land on the control`);
    });
  },
  // "no motion"
  'theme-switcher:2:motion:reducedMotion': async (c, env) => {
    await frame(env, env.args, (host) => {
      const parts = [el(host, '[data-part="root"]'), el(host, '[data-part="control"]')].filter((e): e is HTMLElement => e !== null);
      // "no motion": under prefers-reduced-motion nothing animates, so every motion utility is gated
      // behind `motion-safe:` and none runs unconditionally.
      ok(parts.some((e) => /motion-safe:(?:transition|duration|animate|ease)/.test(classes(e))), `${c.id}: no motion-safe: guard is attached, so motion cannot be reduced`);
      const bare = parts.flatMap((e) => classes(e).split(/\s+/)).filter((t) => !/motion-(?:safe|reduce):/.test(t) && /^(?:animate-|transition-|duration-|ease-)/.test(t));
      ok(bare.length === 0, `${c.id}: unguarded motion utilities run under reduced motion: ${bare.join(', ')}`);
    });
  },
  // {"minW":44,"minH":44}
  'theme-switcher:2:target:min': async (c, env) => {
    await frame(env, env.args, (host) => {
      const control = el(host, '[data-part="control"]');
      ok(!!control, `${c.id}: no control in the frame`);
      // jsdom lays nothing out, so the read is the floor the control attaches: its hit box carries the
      // field-height min-height token, whose declared value is the 44 px touch floor (the width follows
      // the control's own intrinsic content, which the same token floors).
      ok(/min-h-\[var\(--component-field-height\)\]/.test(classes(control!)), `${c.id}: the control attaches no 44px min-height floor`);
      const tokens = readFileSync(join(ROOT, 'tokens.css'), 'utf8');
      const floor = tokens.match(/--component-field-height:\s*(\d+(?:\.\d+)?)px/);
      ok(!!floor && Number(floor[1]) >= 44, `${c.id}: --component-field-height is not the declared 44px floor`);
    });
  },
  // null
  'theme-switcher:3:extra-props:ThemeSwitcher': async (c) => {
    const extra = PROPS_MEMBERS.filter((m) => !ALLOWED_PROPS.includes(m));
    ok(extra.length === 0, `${c.id}: the component declares undeclared prop(s): ${extra.join(', ')}`);
  },
  // null
  'theme-switcher:3:extra-events:ThemeSwitcher': async (c) => {
    const extra = PROPS_MEMBERS.filter((m) => /^on[A-Z]/.test(m)).filter((m) => !ALLOWED_EVENTS.includes(m));
    ok(extra.length === 0, `${c.id}: the component declares undeclared event(s): ${extra.join(', ')}`);
  },
  // null
  'theme-switcher:3:extra-keys:ThemeSwitcher': async (c, env) => {
    const s = snap();
    try {
      try { localStorage.removeItem(KEY); } catch { /* blocked */ }
      const before = new Set(Object.keys(localStorage));
      const { host, unmount } = await env.mount({ variant: 'compact', onChange: () => {} });
      try {
        await clickEl(el(host, '[data-part="control"]'));
        const extra = Object.keys(localStorage).filter((k) => !before.has(k) && !DECLARED_KEYS.includes(k));
        ok(extra.length === 0, `${c.id}: undeclared storage key(s) written: ${extra.join(', ')}`);
      } finally { await unmount(); }
    } finally { restore(s); }
  },
  // {"kind":"glyph","a":"icon"}
  'theme-switcher:geometry:glyph:icon': async (c, env) => {
    await frame(env, env.args, (host) => {
      const icon = el(host, '[data-part="icon"]');
      ok(!!icon, `${c.id}: the icon part is not in the frame`);
      ok(icon!.tagName.toLowerCase() === 'svg', `${c.id}: the declared glyph is not an <svg>`);
      const slot = icon!.parentElement;
      // 3: `icon` is a child of the slot that sizes it -- the slot carries the icon-size token and sizes
      // the glyph it holds. jsdom lays nothing out, so the pair is the relation, never a measured box.
      ok(!!slot && /size-\[var\(--icon-size/.test(classes(slot)), `${c.id}: the glyph's slot declares no icon-size token`);
      ok(!!slot && /\[&>svg\]:size-full/.test(classes(slot)), `${c.id}: the slot does not size the glyph it holds`);
    });
  },
  // {"kind":"containing-block","a":"root"}
  'theme-switcher:geometry:containing-block': async (c, env) => {
    await frame(env, { variant: 'menu' }, async (host) => {
      const root = el(host, '[data-part="root"]');
      ok(!!root, `${c.id}: the root is not in the frame`);
      ok(/\brelative\b/.test(classes(root!)), `${c.id}: the root declares no positioning context`);
      await clickEl(el(host, '[data-part="control"]'));
      const panel = el(host, '[data-part="panel"]');
      ok(!!panel && /\bfixed\b/.test(classes(panel)), `${c.id}: the layer is not a fixed anchored layer`);
      ok(!!panel && !root!.contains(panel), `${c.id}: the layer is not portaled out of the root`);
      ok(!!panel && document.body.contains(panel), `${c.id}: the layer is not portaled to the document body`);
      // 6.4: a positioned root must sit in a container with extent, else the layer lands off-canvas.
      const position = getComputedStyle(root!).position;
      if (position === 'fixed' || position === 'absolute') {
        const box = root!.parentElement?.getBoundingClientRect();
        ok(!!box && box.width * box.height > 0, `${c.id}: the root's containing block has no extent`);
      }
    });
  },
};
