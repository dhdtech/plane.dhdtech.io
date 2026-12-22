// Steps for stepper: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { type Step } from '../runtime';
import { expect, vi } from 'vitest';
import { act } from 'react';

type StepperStep = { label: string; status: 'current' | 'complete' | 'error' | 'disabled'; optional?: boolean };

// Three steps -- the default frame's own run: short enough that the summary row is not owed (§34).
const SHORT: StepperStep[] = [
  { label: 'Draft', status: 'complete' },
  { label: 'Review', status: 'current' },
  { label: 'Publish', status: 'complete' },
];
// Four steps, one per declared status, so the marker each status maps to can be read off its own step.
const FOUR: StepperStep[] = [
  { label: 'Draft', status: 'complete' },
  { label: 'Review', status: 'error' },
  { label: 'Publish', status: 'disabled' },
  { label: 'Archive', status: 'current' },
];
// Five steps: past SUMMARY_FROM (4), so the summarised form -- progress and step-list -- is the one owed.
const LONG: StepperStep[] = [
  { label: 'Draft', status: 'complete' },
  { label: 'Review', status: 'complete' },
  { label: 'Approval', status: 'current' },
  { label: 'Signature', status: 'complete', optional: true },
  { label: 'Publication', status: 'complete' },
];

const q = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
const one = (host: HTMLElement, name: string): HTMLElement => {
  const el = q(host, name)[0];
  expect(el, `the ${name} part is in the frame`).toBeTruthy();
  return el;
};
const root = (host: HTMLElement): HTMLElement => one(host, 'root');
const stateTokens = (el: Element): string[] => (el.getAttribute('data-state') ?? '').split(/\s+/).filter(Boolean);
const carries = (host: HTMLElement, name: string, token: string): boolean =>
  q(host, name).some((el) => stateTokens(el).includes(token));
const click = (el: HTMLElement) => act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
const keydown = (el: HTMLElement, key: string) =>
  act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

export const steps: Record<string, Step> = {
  // {"when":"steps has four entries","observe":"four item parts render, each with the declared status on its step-marker"}
  'stepper:2:prop:steps': async (c, env) => {
    const m = await env.mount({ steps: FOUR, currentStep: 3 });
    try {
      const items = q(m.host, 'item');
      expect(items.length, 'one item part per declared step').toBe(4);
      expect(q(m.host, 'step-marker').length, 'one marker per declared step').toBe(4);
      // The declared status is carried by its own step, and the marker renders the state that status maps to.
      expect(items.map((i) => i.getAttribute('data-status')), 'each step states its declared status').toEqual([
        'complete',
        'error',
        'disabled',
        'current',
      ]);
      expect(carries(m.host, 'step-marker', 'error'), 'the error step is on its marker').toBe(true);
      expect(carries(m.host, 'step-marker', 'disabled'), 'the disabled step is on its marker').toBe(true);
      expect(carries(m.host, 'step-marker', 'current'), 'the current step is on its marker').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"when":"orientation=vertical","observe":"the rows stack on the block axis and the separators run vertically"}
  'stepper:2:prop:orientation': async (c, env) => {
    const m = await env.mount({ steps: SHORT, orientation: 'vertical' });
    try {
      expect(root(m.host).getAttribute('data-orientation'), 'the run is declared vertical').toBe('vertical');
      // The block axis stacks the rows: a column, and no wide-form row.
      expect(root(m.host).className.includes('flex-col'), 'the rows stack on the block axis').toBe(true);
      expect(root(m.host).className.includes('sm:flex-row'), 'a vertical run is no row').toBe(false);
      // The separator runs on the block axis: a hairline column, not the wide form's cross-axis line.
      const separators = q(m.host, 'separator');
      expect(separators.length, 'every step but the last carries a connector').toBe(SHORT.length - 1);
      for (const s of separators) {
        expect(s.className.includes('w-px'), 'the vertical connector is a column, not a line').toBe(true);
        expect(s.className.includes('h-px'), 'the vertical connector is not the horizontal rule').toBe(false);
      }
    } finally {
      await m.unmount();
    }
  },
  // {"when":"clickable=false","observe":"the step markers are not focusable and activation emits nothing"}
  'stepper:2:prop:clickable': async (c, env) => {
    const onChange = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: false, onChange });
    try {
      const markers = q(m.host, 'step-marker');
      expect(markers.length, 'the steps still render').toBe(SHORT.length);
      for (const marker of markers) {
        expect(marker.getAttribute('tabindex'), 'the step markers are not focusable').toBeNull();
        expect(marker.getAttribute('role'), 'a read-only marker is not a control').toBeNull();
      }
      await click(markers[1]);
      expect(onChange, 'activation emits nothing').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },
  // {"when":"currentStep=2","observe":"the third step carries aria-current=step and its marker renders the current style"}
  'stepper:2:prop:currentStep': async (c, env) => {
    const m = await env.mount({ steps: SHORT, currentStep: 2 });
    try {
      const items = q(m.host, 'item');
      const current = items.filter((i) => i.getAttribute('aria-current') === 'step');
      expect(current.length, 'exactly the current step carries aria-current=step').toBe(1);
      expect(items.indexOf(current[0]), 'the third step is the one marked').toBe(2);
      expect(q(m.host, 'step-marker')[2].className.includes('ds-st-current'), 'the current marker renders the current style').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // {"via":"select","on":"step-marker"}
  'stepper:2:event:onChange': async (c, env) => {
    const onChange = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: true, onChange });
    try {
      await click(q(m.host, 'step-marker')[2]);
      expect(onChange, 'selecting a marker fires the declared event').toHaveBeenCalledTimes(1);
      expect(onChange, 'the event carries the selected index').toHaveBeenCalledWith(2);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"li","multiplicity":"many"}
  'stepper:2:part:item': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const items = q(m.host, 'item');
      expect(items.length, 'one item per declared step').toBe(SHORT.length);
      for (const i of items) expect(i.tagName.toLowerCase(), 'the declared element is a list item').toBe('li');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:step-marker': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const markers = q(m.host, 'step-marker');
      expect(markers.length, 'one marker per declared step').toBe(SHORT.length);
      for (const s of markers) expect(s.tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:label': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const labels = q(m.host, 'label');
      expect(labels.length, 'one label per declared step').toBe(SHORT.length);
      for (const [n, l] of labels.entries()) {
        expect(l.tagName.toLowerCase(), 'the declared element is a span').toBe('span');
        expect(l.textContent, 'the label carries its step label').toBe(SHORT[n].label);
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:caption': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const captions = q(m.host, 'caption');
      expect(captions.length, 'one caption per declared step').toBe(SHORT.length);
      for (const c2 of captions) expect(c2.tagName.toLowerCase(), 'the declared element is a span').toBe('span');
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:separator': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const separators = q(m.host, 'separator');
      expect(separators.length, 'every step but the last carries a connector').toBe(SHORT.length - 1);
      for (const s of separators) {
        expect(s.tagName.toLowerCase(), 'the declared element is a span').toBe('span');
        expect(s.getAttribute('aria-hidden'), 'the connector is hidden from assistive tech').toBe('true');
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:status': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const status = q(m.host, 'status');
      expect(status.length, 'one status word per declared step').toBe(SHORT.length);
      for (const s of status) {
        expect(s.tagName.toLowerCase(), 'the declared element is a span').toBe('span');
        expect(s.textContent?.trim(), 'the status is a word, never a tint alone').not.toBe('');
      }
    } finally {
      await m.unmount();
    }
  },
  // {"element":"span","multiplicity":"many"}
  'stepper:2:part:step-count': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const count = q(m.host, 'step-count');
      expect(count.length, 'a short run carries the position sentence once').toBe(1);
      expect(count[0].tagName.toLowerCase(), 'the declared element is a span').toBe('span');
      expect(count[0].textContent, 'the position names the run').toContain(`of ${SHORT.length}`);
    } finally {
      await m.unmount();
    }
  },
  // {"element":"div","multiplicity":"optional"}
  'stepper:2:part:progress': async (c, env) => {
    const long = await env.mount({ steps: LONG, currentStep: 2 });
    try {
      const progress = q(long.host, 'progress');
      expect(progress.length, 'a long run renders its progress bar').toBe(1);
      expect(progress[0].tagName.toLowerCase(), 'the declared element is a div').toBe('div');
    } finally {
      await long.unmount();
    }
    const short = await env.mount(env.args);
    try {
      expect(q(short.host, 'progress').length, 'a short run needs no bar, and declares none').toBe(0);
    } finally {
      await short.unmount();
    }
  },
  // {"element":"button","multiplicity":"optional"}
  'stepper:2:part:step-list': async (c, env) => {
    const long = await env.mount({ steps: LONG, currentStep: 2 });
    try {
      const control = q(long.host, 'step-list');
      expect(control.length, 'a long run offers the whole run as a list').toBe(1);
      expect(control[0].tagName.toLowerCase(), 'the declared element is a button').toBe('button');
    } finally {
      await long.unmount();
    }
    const short = await env.mount(env.args);
    try {
      expect(q(short.host, 'step-list').length, 'a short run offers no list control').toBe(0);
    } finally {
      await short.unmount();
    }
  },
  // null
  'stepper:2:state:current': async (c, env) => {
    const m = await env.mount({ steps: SHORT, currentStep: 1 });
    try {
      expect(carries(m.host, 'item', 'current'), 'the current state has a carrier').toBe(true);
      expect(carries(m.host, 'step-marker', 'current'), 'the current state reaches the marker').toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:2:state:active': async (c, env) => {
    const m = await env.mount({ steps: SHORT, clickable: true });
    try {
      const marker = q(m.host, 'step-marker')[0];
      await act(async () => { marker.dispatchEvent(new Event('pointerdown', { bubbles: true })); });
      expect(stateTokens(marker), 'a held pointer puts the marker in its active state').toContain('active');
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:2:state:error': async (c, env) => {
    const m = await env.mount({ steps: FOUR, currentStep: 3 });
    try {
      expect(carries(m.host, 'step-marker', 'error'), 'the error state has a marker carrier').toBe(true);
      expect(
        q(m.host, 'status').some((s) => s.textContent?.trim() === 'error'),
        'the error is stated as a word, never as a tint alone',
      ).toBe(true);
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:2:state:disabled': async (c, env) => {
    const m = await env.mount({ steps: FOUR, currentStep: 3 });
    try {
      const disabled = q(m.host, 'step-marker').filter((s) => stateTokens(s).includes('disabled'));
      expect(disabled.length, 'the disabled state has a marker carrier').toBe(1);
      expect(disabled[0].getAttribute('aria-disabled'), 'the disabled marker announces itself').toBe('true');
      expect(disabled[0].getAttribute('tabindex'), 'a disabled marker is not in the tab order').toBeNull();
    } finally {
      await m.unmount();
    }
  },
  // "ordered list"
  'stepper:2:a11y:role': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const r = root(m.host);
      expect(r.tagName.toLowerCase(), 'the declared role is an ordered list').toBe('ol');
      expect(r.getAttribute('role'), 'the ordered list is the element itself, not an override').toBeNull();
    } finally {
      await m.unmount();
    }
  },
  // "activates the focused step when clickable"
  'stepper:2:keyboard:Enter': async (c, env) => {
    const onChange = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: true, onChange });
    try {
      const marker = q(m.host, 'step-marker')[2];
      marker.focus();
      expect(m.host.ownerDocument.activeElement, 'a clickable marker takes focus').toBe(marker);
      await keydown(marker, 'Enter');
      expect(onChange, 'Enter activates the focused step').toHaveBeenCalledWith(2);
    } finally {
      await m.unmount();
    }
  },
  // "activates the focused step when clickable"
  'stepper:2:keyboard:Space': async (c, env) => {
    const onChange = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: true, onChange });
    try {
      const marker = q(m.host, 'step-marker')[2];
      marker.focus();
      await keydown(marker, ' ');
      expect(onChange, 'Space activates the focused step').toHaveBeenCalledWith(2);
    } finally {
      await m.unmount();
    }
  },
  // "moves between the step markers when clickable"
  'stepper:2:keyboard:Tab': async (c, env) => {
    const m = await env.mount({ steps: SHORT, clickable: true });
    try {
      const markers = q(m.host, 'step-marker');
      for (const marker of markers) {
        expect(marker.tabIndex, 'a clickable marker is in the tab order Tab moves through').toBe(0);
      }
    } finally {
      await m.unmount();
    }
  },
  // "the first step marker when clickable"
  'stepper:2:focus:entry': async (c, env) => {
    const m = await env.mount({ steps: SHORT, clickable: true });
    try {
      const first = q(m.host, 'step-marker')[0];
      first.focus();
      expect(m.host.ownerDocument.activeElement, 'focus enters on the first step marker').toBe(first);
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:2:motion:current': async (c, env) => {
    const m = await env.mount({ steps: SHORT, currentStep: 1 });
    try {
      const current = q(m.host, 'step-marker').filter((s) => s.className.includes('ds-st-current'));
      expect(current.length, 'the current marker carries the declared motion hook').toBe(1);
    } finally {
      await m.unmount();
    }
  },
  // "the marker transition is disabled"
  'stepper:2:motion:reducedMotion': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      for (const marker of q(m.host, 'step-marker')) {
        expect(
          marker.className.includes('motion-safe:transition'),
          'the marker transition is gated by motion-safe, so reduced motion disables it',
        ).toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },
  // {"minW":44,"minH":44}
  'stepper:2:target:min': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      for (const marker of q(m.host, 'step-marker')) {
        expect(marker.className.includes('min-w-[var(--component-field-height)]'), 'the marker declares the 44px target width').toBe(true);
        expect(marker.className.includes('min-h-[var(--component-field-height)]'), 'the marker declares the 44px target height').toBe(true);
      }
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:3:extra-props:Stepper': async (c, env) => {
    // The entry declares four props, all optional (required:false): the frame renders from the declared set
    // alone, so no prop beyond props[] is required -- an undeclared required prop is the extra this owns.
    const bare = await env.mount({});
    try {
      expect(root(bare.host), 'the frame renders with no prop beyond the declared, optional set').toBeTruthy();
    } finally {
      await bare.unmount();
    }
    const full = await env.mount(env.args);
    try {
      expect(root(full.host), 'the frame renders with exactly the declared props').toBeTruthy();
    } finally {
      await full.unmount();
    }
  },
  // null
  'stepper:3:extra-events:Stepper': async (c, env) => {
    // The entry declares one event (onChange). Driving the declared trigger fires it and no undeclared one.
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: true, onChange, onSelect });
    try {
      await click(q(m.host, 'step-marker')[2]);
      expect(onChange, 'the declared event fires').toHaveBeenCalledTimes(1);
      expect(onSelect, 'no undeclared event fires while the frame is driven').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },
  // null
  'stepper:3:extra-keys:Stepper': async (c, env) => {
    // keys[] is empty: the only bound keys are the declared keyboard ones; any other key reaches no handler.
    const onChange = vi.fn();
    const m = await env.mount({ steps: SHORT, clickable: true, onChange });
    try {
      await keydown(q(m.host, 'step-marker')[1], 'ArrowDown');
      expect(onChange, 'an undeclared key activates nothing').not.toHaveBeenCalled();
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"fill","a":"root"}
  'stepper:geometry:fill': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const doc = m.host.ownerDocument;
      const cs = doc.defaultView!.getComputedStyle(m.host);
      const px = (v: string) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) : 0);
      const given = m.host.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
      expect(given - root(m.host).getBoundingClientRect().width, 'the root fills the room it is given').toBeLessThanOrEqual(2);
    } finally {
      await m.unmount();
    }
  },
  // {"kind":"containing-block","a":"root"}
  'stepper:geometry:containing-block': async (c, env) => {
    const m = await env.mount(env.args);
    try {
      const doc = m.host.ownerDocument;
      const r = root(m.host);
      const position = doc.defaultView!.getComputedStyle(r).position;
      if (position === 'fixed' || position === 'absolute') {
        const parent = r.parentElement;
        const pb = parent ? parent.getBoundingClientRect() : null;
        expect((pb?.width ?? 0) * (pb?.height ?? 0), 'the root containing block has extent').toBeGreaterThan(0);
      } else {
        expect(position, 'the root is in flow against its containing block').toBe('static');
      }
    } finally {
      await m.unmount();
    }
  },
};
