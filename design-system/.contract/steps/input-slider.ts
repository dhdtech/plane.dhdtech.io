// Steps for input-slider: one per prose fact. Each asserts the fact its own case states -- the declared
// value is written into the test, and the case that owns the fact is the one that asserts it. Imports only
// the runner, React's `act` and the declared component module (never an undeclared export of it).
import { expect, vi } from 'vitest';
import { act } from 'react';
import type { Env, Step } from '../runtime';

/** A part by its declared name, or a throw naming what is missing. */
const part = (host: HTMLElement, name: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const parts = (host: HTMLElement, name: string): HTMLElement[] =>
  [...host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)];
const root = (host: HTMLElement): HTMLElement => part(host, 'root');
/** The thumb -- the element that carries `role="slider"` (the contract's `thumb` part). */
const thumb = (host: HTMLElement): HTMLElement => part(host, 'thumb');
const control = (host: HTMLElement): HTMLElement => part(host, 'control');
/** The pointer box -- the wrapper the frame hangs its pointer handlers on (it holds the readout and the control). */
const box = (host: HTMLElement): HTMLElement => control(host).parentElement as HTMLElement;
const stateOf = (host: HTMLElement): string => root(host).getAttribute('data-state') ?? '';

/** One key on the focused thumb, through the DOM -- the frame observes it as the reader would. */
const press = async (el: HTMLElement, key: string): Promise<void> => {
  await act(async () => {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
};
const focus = async (el: HTMLElement): Promise<void> => { await act(async () => { el.focus(); }); };

/** The one number the driven run reports, or the pair it reports -- the case's own `onChange` read. */
const last = (fn: ReturnType<typeof vi.fn>): unknown => fn.mock.calls.at(-1)![0];

/** The last number a single key press emits from a controlled frame pinned at `value`. */
const stepFrom = async (env: Env, value: number, step: number, key: string): Promise<number> => {
  const onChange = vi.fn();
  const m = await env.mount({ min: 0, max: 100, step, value, onChange });
  try {
    const t = thumb(m.host);
    await focus(t);
    await press(t, key);
    expect(onChange).toHaveBeenCalled();
    return last(onChange) as number;
  } finally { await m.unmount(); }
};

export const steps: Record<string, Step> = {
  // {"when":"the thumb is dragged or an arrow key is pressed","observe":"onChange fires with the next number or pair and the thumb position follows it"}
  'input-slider:2:prop:value': async (_c: any, env: Env) => {
    // A lone, uncontrolled thumb: the position FOLLOWS the emitted value.
    const onChange = vi.fn();
    const m = await env.mount({ min: 0, max: 100, step: 10, label: 'Budget', onChange });
    try {
      const t = thumb(m.host);
      await focus(t);
      await press(t, 'ArrowRight');
      expect(onChange).toHaveBeenCalled();
      expect(last(onChange)).toBe(10);
      expect(thumb(m.host).getAttribute('aria-valuenow')).toBe('10');
    } finally { await m.unmount(); }
    // The ranged form emits the next PAIR (the lower end, on the step grid, steps up by `step`).
    const onRange = vi.fn();
    const mr = await env.mount({ min: 0, max: 100, step: 10, value: [20, 80], onChange: onRange });
    try {
      const t0 = parts(mr.host, 'thumb')[0]!;
      await focus(t0);
      await press(t0, 'ArrowRight');
      expect(last(onRange)).toEqual([30, 80]);
    } finally { await mr.unmount(); }
  },
  // {"when":"min=0","observe":"the control's aria-valuemin is 0 and the track's start equals the thumb's lowest position"}
  'input-slider:2:prop:min': async (_c: any, env: Env) => {
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 0 });
    try {
      // The aria-valuemin rides the element that carries `role="slider"` -- the thumb, the seat AT reads.
      expect(thumb(m.host).getAttribute('aria-valuemin')).toBe('0');
      // At its lowest the thumb sits at the track's start (0%), and the fill begins there too.
      expect(thumb(m.host).parentElement?.getAttribute('style')).toContain('left: calc(0% + 0px)');
      expect(part(m.host, 'indicator').getAttribute('style')).toContain('left: 0%');
    } finally { await m.unmount(); }
  },
  // {"when":"max=100","observe":"the control's aria-valuemax is 100 and the track's end equals the thumb's highest position"}
  'input-slider:2:prop:max': async (_c: any, env: Env) => {
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 100 });
    try {
      expect(thumb(m.host).getAttribute('aria-valuemax')).toBe('100');
      // At its highest the thumb sits at the track's end (100%), and the fill reaches there too.
      expect(thumb(m.host).parentElement?.getAttribute('style')).toContain('left: calc(100% + 0px)');
      expect(part(m.host, 'indicator').getAttribute('style')).toContain('right: 0%');
    } finally { await m.unmount(); }
  },
  // {"when":"step=10","observe":"each arrow-key press moves the value by 10"}
  'input-slider:2:prop:step': async (_c: any, env: Env) => {
    const up = await stepFrom(env, 50, 10, 'ArrowRight');
    const down = await stepFrom(env, 50, 10, 'ArrowLeft');
    expect(up - 50).toBe(10);
    expect(50 - down).toBe(10);
  },
  // {"when":"ticks=true","observe":"a tick mark renders at every step position on the track"}
  'input-slider:2:prop:ticks': async (_c: any, env: Env) => {
    const on = await env.mount({ min: 0, max: 100, step: 10, ticks: true });
    try {
      const ticks = parts(on.host, 'tick');
      expect(ticks.length).toBeGreaterThanOrEqual(11);
      // One mark per step position across the span: 0%..100% at each 10% stride.
      const lefts = ticks.map((t) => t.getAttribute('style') ?? '');
      expect(lefts[0]).toContain('left: 0%');
      expect(lefts.at(-1)).toContain('left: 100%');
      expect(lefts.some((s) => s.includes('left: 50%'))).toBe(true);
    } finally { await on.unmount(); }
    const off = await env.mount({ min: 0, max: 100, step: 10, ticks: false });
    try { expect(parts(off.host, 'tick').length).toBe(0); } finally { await off.unmount(); }
  },
  // {"when":"labels=true","observe":"the min and max values render at the track's ends"}
  'input-slider:2:prop:labels': async (_c: any, env: Env) => {
    const on = await env.mount({ min: 0, max: 100, labels: true });
    try {
      const bounds = parts(on.host, 'bound').map((b) => b.textContent?.trim());
      expect(bounds).toEqual(['0', '100']);
    } finally { await on.unmount(); }
    const off = await env.mount({ min: 0, max: 100, labels: false });
    try { expect(parts(off.host, 'bound').length).toBe(0); } finally { await off.unmount(); }
  },
  // {"when":"label is set","observe":"each thumb's accessible name comes from the label element: a lone thumb via aria-labelledby, a range via an aria-label naming each end"}
  'input-slider:2:prop:label': async (_c: any, env: Env) => {
    const one = await env.mount({ label: 'Budget' });
    try {
      const labelEl = part(one.host, 'label');
      const t = thumb(one.host);
      // A lone thumb takes its name from the label element itself.
      expect(t.getAttribute('aria-labelledby')).toBe(labelEl.id);
      expect(labelEl.textContent).toContain('Budget');
    } finally { await one.unmount(); }
    const range = await env.mount({ label: 'Budget', value: [25, 75] });
    try {
      const thumbs = parts(range.host, 'thumb');
      expect(thumbs.length).toBe(2);
      // A range cannot: each end keeps its own aria-label naming the end.
      expect(thumbs[0]!.getAttribute('aria-labelledby')).toBeNull();
      expect(thumbs[0]!.getAttribute('aria-label')).toContain('Lower');
      expect(thumbs[1]!.getAttribute('aria-label')).toContain('Upper');
    } finally { await range.unmount(); }
  },
  // {"when":"helper is set","observe":"the helper part renders its text and the control's aria-describedby points at it"}
  'input-slider:2:prop:helper': async (_c: any, env: Env) => {
    const m = await env.mount({ helper: 'Between 0 and 100' });
    try {
      const h = part(m.host, 'helper');
      expect(h.textContent).toContain('Between 0 and 100');
      expect((control(m.host).getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"error is set","observe":"the control carries aria-invalid=true and the helper part renders the message in the error tone"}
  'input-slider:2:prop:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Pick a budget' });
    try {
      expect(control(m.host).getAttribute('aria-invalid')).toBe('true');
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('Pick a budget');
    } finally { await m.unmount(); }
  },
  // {"when":"success is set","observe":"the status part renders the success message and announces it, and the control's aria-describedby points at it while it shows; where a component declares no status part, the helper part renders it instead"}
  'input-slider:2:prop:success': async (_c: any, env: Env) => {
    // input-slider declares no `status` part (parts: root,label,control,track,thumb,indicator,helper,value,bound,tick),
    // so the helper renders the success line.
    const m = await env.mount({ success: 'Saved!' });
    try {
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('success');
      expect(h.textContent).toContain('Saved!');
      expect(h.querySelector('[role="status"]')).not.toBeNull();
      expect((control(m.host).getAttribute('aria-describedby') ?? '').split(/\s+/)).toContain(h.id);
    } finally { await m.unmount(); }
  },
  // {"when":"disabled=true","observe":"the thumbs are not focusable and no onChange fires"}
  'input-slider:2:prop:disabled': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ disabled: true, min: 0, max: 100, step: 10, value: 50, onChange });
    try {
      const t = thumb(m.host);
      expect(t.hasAttribute('tabindex')).toBe(false);
      await focus(t);
      expect(document.activeElement).not.toBe(t);
      await press(t, 'ArrowRight');
      expect(onChange).not.toHaveBeenCalled();
    } finally { await m.unmount(); }
  },
  // {"when":"required=true and the value is empty","observe":"aria-invalid=true with the required message and the submit handler does not run"}
  'input-slider:2:prop:required': async (_c: any, env: Env) => {
    // A required slider with no finite value IS empty; the value decides, never a touched flag.
    const m = await env.mount({ required: true, value: Number.NaN });
    try {
      expect(thumb(m.host).getAttribute('aria-invalid')).toBe('true');
      expect(control(m.host).getAttribute('aria-invalid')).toBe('true');
      const h = part(m.host, 'helper');
      expect(h.getAttribute('data-tone')).toBe('error');
      expect(h.textContent).toContain('This field is required');
      // The submit guard refuses the form while the slider is invalid, so a submit handler never runs.
      const doc = m.host.ownerDocument;
      const rootEl = root(m.host);
      const holder = rootEl.parentElement as HTMLElement;
      const form = doc.createElement('form');
      let ran = false;
      form.addEventListener('submit', () => { ran = true; });
      holder.insertBefore(form, rootEl);
      form.append(rootEl);
      const submit = new Event('submit', { bubbles: true, cancelable: true });
      await act(async () => { form.dispatchEvent(submit); });
      expect(submit.defaultPrevented).toBe(true);
      expect(ran).toBe(false);
      holder.insertBefore(rootEl, form);
      form.remove();
    } finally { await m.unmount(); }
  },
  // {"via":"change","on":"thumb"}
  'input-slider:2:event:onChange': async (_c: any, env: Env) => {
    const onChange = vi.fn();
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 40, onChange });
    try {
      const t = thumb(m.host);
      await focus(t);
      await press(t, 'ArrowRight');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(last(onChange)).toBe(50);
    } finally { await m.unmount(); }
  },
  // {"element":"label","multiplicity":"one"}
  'input-slider:2:part:label': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'label').length).toBe(1);
      expect(part(m.host, 'label').tagName).toBe('LABEL');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'input-slider:2:part:control': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'control').length).toBe(1);
      expect(part(m.host, 'control').tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'input-slider:2:part:track': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'track').length).toBe(1);
      expect(part(m.host, 'track').tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"span[role=slider]|div[role=slider]","multiplicity":"many"}
  'input-slider:2:part:thumb': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const thumbs = parts(m.host, 'thumb');
      expect(thumbs.length).toBeGreaterThanOrEqual(1);
      expect(thumbs.every((t) => t.matches('span[role=slider], div[role=slider]'))).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"part":"thumb","element":"span[role=slider]|div[role=slider]","attr":"role=slider"}
  'input-slider:2:attr:thumb[role=slider]': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(thumb(m.host).getAttribute('role')).toBe('slider');
    } finally { await m.unmount(); }
  },
  // {"element":"div","multiplicity":"one"}
  'input-slider:2:part:indicator': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'indicator').length).toBe(1);
      expect(part(m.host, 'indicator').tagName).toBe('DIV');
    } finally { await m.unmount(); }
  },
  // {"element":"p","multiplicity":"one"}
  'input-slider:2:part:helper': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'helper').length).toBe(1);
      expect(part(m.host, 'helper').tagName).toBe('P');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"one"}
  'input-slider:2:part:value': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      expect(parts(m.host, 'value').length).toBe(1);
      expect(part(m.host, 'value').tagName).toBe('SPAN');
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'input-slider:2:part:bound': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, labels: true });
    try {
      const bounds = parts(m.host, 'bound');
      expect(bounds.length).toBeGreaterThanOrEqual(1);
      expect(bounds.every((b) => b.tagName === 'SPAN')).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"element":"span","multiplicity":"many"}
  'input-slider:2:part:tick': async (_c: any, env: Env) => {
    const m = await env.mount({ ...env.args, ticks: true });
    try {
      const ticks = parts(m.host, 'tick');
      expect(ticks.length).toBeGreaterThanOrEqual(1);
      expect(ticks.every((t) => t.tagName === 'SPAN')).toBe(true);
    } finally { await m.unmount(); }
  },
  // null -- the `disabled` state is carried while disabled=true.
  'input-slider:2:state:disabled': async (_c: any, env: Env) => {
    const m = await env.mount({ disabled: true, min: 0, max: 100 });
    try { expect(stateOf(m.host)).toContain('disabled'); } finally { await m.unmount(); }
  },
  // null -- the `invalid` state is carried by a required slider with no finite value.
  'input-slider:2:state:invalid': async (_c: any, env: Env) => {
    const m = await env.mount({ required: true, value: Number.NaN });
    try { expect(stateOf(m.host)).toContain('invalid'); } finally { await m.unmount(); }
  },
  // null -- the `error` state is carried while a consumer error is set.
  'input-slider:2:state:error': async (_c: any, env: Env) => {
    const m = await env.mount({ error: 'Pick a budget' });
    try { expect(stateOf(m.host)).toContain('error'); } finally { await m.unmount(); }
  },
  // null -- the `active` state is held while the pointer is down on the control.
  'input-slider:2:state:active': async (_c: any, env: Env) => {
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 50 });
    try {
      expect(stateOf(m.host)).not.toContain('active');
      await act(async () => {
        box(m.host).dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
      });
      expect(stateOf(m.host)).toContain('active');
    } finally { await m.unmount(); }
  },
  // "slider"
  'input-slider:2:a11y:role': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const sliders = m.host.querySelectorAll('[role="slider"]');
      expect(sliders.length).toBeGreaterThanOrEqual(1);
      expect(thumb(m.host).getAttribute('role')).toBe('slider');
    } finally { await m.unmount(); }
  },
  // "decrements the focused thumb by step"
  'input-slider:2:keyboard:ArrowLeft': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'ArrowLeft')).toBe(40);
  },
  // "increments the focused thumb by step"
  'input-slider:2:keyboard:ArrowRight': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'ArrowRight')).toBe(60);
  },
  // "increments the focused thumb by step"
  'input-slider:2:keyboard:ArrowUp': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'ArrowUp')).toBe(60);
  },
  // "decrements the focused thumb by step"
  'input-slider:2:keyboard:ArrowDown': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'ArrowDown')).toBe(40);
  },
  // "sets the focused thumb to min"
  'input-slider:2:keyboard:Home': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'Home')).toBe(0);
  },
  // "sets the focused thumb to max"
  'input-slider:2:keyboard:End': async (_c: any, env: Env) => {
    expect(await stepFrom(env, 50, 10, 'End')).toBe(100);
  },
  // null -- the `active` motion state: while the pointer holds the control, the root carries the declared motion.
  'input-slider:2:motion:active': async (_c: any, env: Env) => {
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 50 });
    try {
      await act(async () => {
        box(m.host).dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
      });
      expect(stateOf(m.host)).toContain('active');
      const cls = root(m.host).className;
      expect(cls).toContain('motion-safe:active:scale-[var(--motion-press-scale)]');
    } finally { await m.unmount(); }
  },
  // "the thumb's transition is disabled" -- under reduced motion the thumb draws no motion: every transform
  // and transition it authors is opt-in behind `motion-safe:`, so the preference leaves none running.
  'input-slider:2:motion:reducedMotion': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const t = thumb(m.host);
      const knob = t.querySelector('[aria-hidden="true"]') as HTMLElement;
      const tokens = [...t.classList, ...knob.classList];
      const MOTION = /^(transition$|transition-|scale-|translate-|rotate-)/;
      const loose = tokens.filter((tok) => !tok.includes(':') && MOTION.test(tok));
      expect(loose).toEqual([]);
      // The transition exists -- it is the gated one, not none at all.
      expect(tokens.some((tok) => tok.startsWith('motion-safe:transition-'))).toBe(true);
    } finally { await m.unmount(); }
  },
  // {"minW":44,"minH":44} -- jsdom has no layout, so the 44px floor is read off the thumb's own box: the
  // token tokens.css sets to 44px (--component-field-height) binds both min-height and min-width.
  'input-slider:2:target:min': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const t = thumb(m.host);
      expect(t.className).toContain('min-h-[var(--component-field-height)]');
      expect(t.className).toContain('min-w-[var(--component-field-height)]');
    } finally { await m.unmount(); }
  },
  // null -- no prop beyond props[] is required: the declared surface renders on defaults alone.
  'input-slider:3:extra-props:InputSlider': async (_c: any, env: Env) => {
    const m = await env.mount({});
    try {
      expect(root(m.host).getAttribute('data-ui')).toBe('input-slider');
      expect(parts(m.host, 'control').length).toBe(1);
      expect(parts(m.host, 'thumb').length).toBe(1);
    } finally { await m.unmount(); }
  },
  // null -- record every callback the component invokes while driven; the set equals events[] (onChange).
  'input-slider:3:extra-events:InputSlider': async (_c: any, env: Env) => {
    const fired: string[] = [];
    const onChange = (): void => { fired.push('onChange'); };
    const m = await env.mount({ min: 0, max: 100, step: 10, value: 50, onChange });
    try {
      const t = thumb(m.host);
      await focus(t);
      await press(t, 'ArrowRight');
      await act(async () => {
        box(m.host).dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
      });
      await act(async () => {
        box(m.host).dispatchEvent(new Event('pointerup', { bubbles: true, cancelable: true }));
      });
      expect([...new Set(fired)]).toEqual(['onChange']);
    } finally { await m.unmount(); }
  },
  // null -- keys[] is empty: a driven run writes no storage key.
  'input-slider:3:extra-keys:InputSlider': async (_c: any, env: Env) => {
    const writes: string[] = [];
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) { writes.push(key); return real.call(this, key, value); };
    try {
      const m = await env.mount({ min: 0, max: 100, step: 10, value: 50 });
      try {
        const t = thumb(m.host);
        await focus(t);
        await press(t, 'ArrowRight');
        await act(async () => {
          box(m.host).dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
        });
      } finally { await m.unmount(); }
      expect(writes).toEqual([]);
    } finally { Storage.prototype.setItem = real; }
  },
  // {"kind":"containing-block","a":"root"} -- the absolutely-positioned decorations resolve against a
  // positioned ancestor INSIDE the root, so nothing escapes to the page.
  'input-slider:geometry:containing-block': async (_c: any, env: Env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      expect(r.ownerDocument.body.contains(r)).toBe(true);
      const value = part(m.host, 'value');
      const box = value.closest('.relative') as HTMLElement | null;
      expect(box).not.toBeNull();
      expect(r.contains(box!)).toBe(true);
      expect(r.contains(value)).toBe(true);
    } finally { await m.unmount(); }
  },
};
