// Steps for sla-indicator: one per prose fact. Replace each `unfilled` with the check the fact states -- an unfilled step FAILS.
import { expect } from 'vitest';
import { createElement, act, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import type { Case, Env, Step } from '../runtime';
import { NOW, RECORD, SPEC, stateArgs } from '../../sla-indicator/SlaIndicator.fixtures';
import { relativeDuration, viewLocale } from '../../core/_shared/date/relative';

const HOUR_MS = 3_600_000;

const inFrame = <T extends HTMLElement>(host: HTMLElement, name: string): T => {
  const el = host.querySelector<T>(`[data-part="${name}"]`);
  if (!el) throw new Error(`no [data-part="${name}"] in the frame`);
  return el;
};
const allParts = (host: HTMLElement, name: string): HTMLElement[] =>
  Array.from(host.querySelectorAll<HTMLElement>(`[data-part="${name}"]`));
/** The class tokens of any element, SVG included -- `className` is an `SVGAnimatedString` on an `<svg>`. */
const tokens = (el: Element): string[] => (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);

/** The marker/deadline/fill offset, read off the `calc(<pct>% - ...)` the component places it with. */
const pctOf = (el: HTMLElement): number => {
  const style = el.getAttribute('style') ?? '';
  const m = /inset-inline-start:\s*calc\((-?[\d.]+)%/.exec(style);
  if (!m) throw new Error(`no inset-inline-start percentage on [data-part="${el.getAttribute('data-part')}"]`);
  return Number(m[1]);
};

/** The lucide glyph name a rendered Icon actually draws (its inner `<svg class="lucide lucide-clock">`). */
const glyphName = (iconEl: Element): string => {
  const inner = iconEl.querySelector('svg');
  return tokens(inner ?? iconEl).find((t) => t.startsWith('lucide-') && t !== 'lucide') ?? '';
};

/** Mount through the env, then unmount in a finally -- every step leaves no host behind. */
const frame = async (env: Env, args: Record<string, unknown>, run: (host: HTMLElement) => void | Promise<void>): Promise<void> => {
  const { host, unmount } = await env.mount(args);
  try { await run(host); } finally { await unmount(); }
};

/** A mount whose props can be re-rendered in place, so a threshold crossing can be exercised. */
const controlled = async (
  env: Env,
  initial: Record<string, unknown>,
  run: (set: (props: Record<string, unknown>) => Promise<void>, host: HTMLElement) => Promise<void>,
): Promise<void> => {
  const X = (env.mod[env.exportName] ?? env.mod.default) as ComponentType<Record<string, unknown>>;
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => { root.render(createElement(X, initial)); });
  try {
    await run(async (props) => { await act(async () => { root.render(createElement(X, props)); }); }, host);
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
};

const words = { atRisk: 'At risk', breached: 'Breached', overdue: 'Overdue', met: 'Met', onHold: 'On hold' } as const;

export const steps: Record<string, Step> = {
  // {"when":"the current time passes spec.dueAt","observe":"the indicator switches from at-risk to breached, moving the marker past the deadline marker and changing both the glyph and the word"}
  'sla-indicator:2:prop:spec': async (_c: Case, env: Env) => {
    let atRiskMarker = 0; let deadline = 0; let atRiskWord = ''; let atRiskGlyph = '';
    await frame(env, stateArgs['at-risk'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state'), 'inside the at-risk window the state is at-risk').toBe('at-risk');
      atRiskMarker = pctOf(inFrame(host, 'marker'));
      deadline = pctOf(inFrame(host, 'deadline'));
      expect(atRiskMarker, 'the marker still sits before the deadline marker').toBeLessThan(deadline);
      atRiskWord = inFrame(host, 'state').textContent ?? '';
      atRiskGlyph = glyphName(inFrame(host, 'icon'));
      expect(atRiskWord, 'the at-risk word').toBe(words.atRisk);
      expect(atRiskGlyph, 'the at-risk glyph').toBe('lucide-triangle-alert');
    });
    await frame(env, stateArgs['breached'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state'), 'past dueAt the state is breached').toBe('breached');
      const marker = pctOf(inFrame(host, 'marker'));
      expect(marker, 'the marker has moved past the deadline marker').toBeGreaterThan(pctOf(inFrame(host, 'deadline')));
      expect(pctOf(inFrame(host, 'deadline')), 'the deadline marker itself has not moved').toBe(deadline);
      const word = inFrame(host, 'state').textContent ?? '';
      const glyph = glyphName(inFrame(host, 'icon'));
      expect(word, 'the word has changed').not.toBe(atRiskWord);
      expect(word, 'to the breached word').toBe(words.breached);
      expect(glyph, 'the glyph has changed').not.toBe(atRiskGlyph);
      expect(glyph, 'to the breached glyph').toBe('lucide-circle-slash');
    });
  },
  // {"when":"now is provided","observe":"the remaining time and the marker are computed against now instead of the clock, so the frame is deterministic"}
  'sla-indicator:2:prop:now': async (_c: Case, env: Env) => {
    let value = ''; let marker = 0;
    await frame(env, { spec: SPEC, now: NOW.current }, (host) => {
      value = inFrame(host, 'value').textContent ?? '';
      marker = pctOf(inFrame(host, 'marker'));
    });
    // A second mount with the same injected `now` is byte-identical: the clock is not consulted.
    await frame(env, { spec: SPEC, now: NOW.current }, (host) => {
      expect(inFrame(host, 'value').textContent, 'the reading is deterministic').toBe(value);
      expect(pctOf(inFrame(host, 'marker')), 'and so is the marker').toBe(marker);
    });
    // A later injected `now` moves both: the reading really is computed against `now`.
    await frame(env, { spec: SPEC, now: NOW.atRisk }, (host) => {
      expect(inFrame(host, 'value').textContent, 'a later now shortens the remaining reading').not.toBe(value);
      expect(pctOf(inFrame(host, 'marker')), 'and moves the marker').not.toBe(marker);
    });
  },
  // {"when":"mode is elapsed","observe":"the value renders time since spec.startedAt instead of time to spec.dueAt"}
  'sla-indicator:2:prop:mode': async (_c: Case, env: Env) => {
    const locale = viewLocale();
    await frame(env, { spec: SPEC, now: NOW.current, mode: 'remaining' }, (host) => {
      expect(inFrame(host, 'value').textContent, 'remaining counts to dueAt').toBe(relativeDuration(locale, 2 * HOUR_MS));
    });
    await frame(env, { spec: SPEC, now: NOW.current, mode: 'elapsed' }, (host) => {
      expect(inFrame(host, 'value').textContent, 'elapsed counts from startedAt').toBe(relativeDuration(locale, 10 * HOUR_MS));
    });
  },
  // {"when":"record is provided","observe":"the link part renders an anchor of at least 44x44 to record.href, named by record.label, and Enter opens it; unset, the part keeps its box and is hidden"}
  'sla-indicator:2:prop:record': async (_c: Case, env: Env) => {
    await frame(env, { ...env.args, record: RECORD }, (host) => {
      const link = inFrame<HTMLAnchorElement>(host, 'link');
      expect(link.tagName, 'the link part is an anchor').toBe('A');
      expect(link.getAttribute('href'), 'pointing at record.href').toBe(RECORD.href);
      expect(tokens(link), 'at least 44 wide').toContain('min-w-[var(--component-field-height)]');
      expect(tokens(link), 'and 44 tall').toContain('min-h-[var(--component-field-height)]');
      expect(link.textContent ?? '', 'named by record.label').toContain(RECORD.label);
      expect(tokens(link), 'and shown').not.toContain('hidden!');
    });
    await frame(env, { ...env.args, record: null }, (host) => {
      const link = inFrame<HTMLAnchorElement>(host, 'link');
      expect(allParts(host, 'link').length, 'the part keeps its node').toBe(1);
      expect(link.hasAttribute('href'), 'an unnamed record has no destination').toBe(false);
      expect(tokens(link), 'and the part is hidden').toContain('hidden!');
    });
  },
  // {"via":"change","on":"root"}
  'sla-indicator:2:event:onThresholdCross': async (_c: Case, env: Env) => {
    const crossed: unknown[] = [];
    await controlled(
      env,
      { spec: SPEC, now: NOW.atRisk, onThresholdCross: (p: unknown) => crossed.push(p) },
      async (set, host) => {
        expect(inFrame(host, 'root').getAttribute('data-state'), 'mounted at-risk').toBe('at-risk');
        expect(crossed, 'mounting crosses no threshold').toEqual([]);
        await set({ spec: SPEC, now: NOW.breached, onThresholdCross: (p: unknown) => crossed.push(p) });
        expect(inFrame(host, 'root').getAttribute('data-state'), 'the root changed state').toBe('breached');
        expect(crossed, 'crossing at-risk -> breached reports the entering state').toEqual([{ state: 'breached' }]);
        await set({ spec: SPEC, now: NOW.overdue, onThresholdCross: (p: unknown) => crossed.push(p) });
        expect(crossed, 'crossing breached -> overdue reports the next entering state').toEqual([{ state: 'breached' }, { state: 'overdue' }]);
      },
    );
  },
  // {"element":"span","multiplicity":"one"}
  'sla-indicator:2:part:label': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'label').length, 'exactly one label part').toBe(1);
      expect(inFrame(host, 'label').tagName).toBe('SPAN');
    });
  },
  // {"element":"time","multiplicity":"one"}
  'sla-indicator:2:part:value': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'value').length, 'exactly one value part').toBe(1);
      expect(inFrame(host, 'value').tagName).toBe('TIME');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'sla-indicator:2:part:axis': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'axis').length, 'exactly one axis part').toBe(1);
      expect(inFrame(host, 'axis').tagName).toBe('DIV');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'sla-indicator:2:part:marker': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'marker').length, 'exactly one marker part').toBe(1);
      expect(inFrame(host, 'marker').tagName).toBe('DIV');
    });
  },
  // {"element":"div","multiplicity":"one"}
  'sla-indicator:2:part:deadline': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'deadline').length, 'exactly one deadline part').toBe(1);
      expect(inFrame(host, 'deadline').tagName).toBe('DIV');
    });
  },
  // {"element":"span","multiplicity":"one"}
  'sla-indicator:2:part:state': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'state').length, 'exactly one state part').toBe(1);
      expect(inFrame(host, 'state').tagName).toBe('SPAN');
    });
  },
  // {"element":"svg","multiplicity":"one"}
  'sla-indicator:2:part:icon': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'icon').length, 'exactly one icon part').toBe(1);
      expect(inFrame(host, 'icon').tagName.toLowerCase()).toBe('svg');
    });
  },
  // {"element":"a","multiplicity":"one"}
  'sla-indicator:2:part:link': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(allParts(host, 'link').length, 'exactly one link part').toBe(1);
      expect(inFrame(host, 'link').tagName).toBe('A');
    });
  },
  // {"element":"div","multiplicity":"many"}
  'sla-indicator:2:part:bound': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      const bounds = allParts(host, 'bound');
      expect(bounds.length, 'more than one bound part').toBeGreaterThan(1);
      for (const b of bounds) expect(b.tagName, 'each bound is a div').toBe('DIV');
    });
  },
  // null
  'sla-indicator:2:state:current': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['current'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state'), 'the resting frame carries current').toBe('current');
      expect(inFrame(host, 'state').hasAttribute('hidden'), 'current has no declared word, so the part hides').toBe(true);
    });
  },
  // null
  'sla-indicator:2:state:at-risk': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['at-risk'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state')).toBe('at-risk');
      expect(inFrame(host, 'state').textContent, 'and the word that names it').toBe(words.atRisk);
    });
  },
  // null
  'sla-indicator:2:state:breached': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['breached'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state')).toBe('breached');
      expect(inFrame(host, 'state').textContent).toBe(words.breached);
    });
  },
  // null
  'sla-indicator:2:state:overdue': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['overdue'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state')).toBe('overdue');
      expect(inFrame(host, 'state').textContent).toBe(words.overdue);
    });
  },
  // null
  'sla-indicator:2:state:resolved': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['resolved'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state')).toBe('resolved');
      expect(inFrame(host, 'state').textContent).toBe(words.met);
    });
  },
  // null
  'sla-indicator:2:state:on-hold': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['on-hold'], (host) => {
      expect(inFrame(host, 'root').getAttribute('data-state')).toBe('on-hold');
      expect(inFrame(host, 'state').textContent).toBe(words.onHold);
    });
  },
  // "timer"
  'sla-indicator:2:a11y:role': async (_c: Case, env: Env) => {
    await frame(env, env.args, (host) => {
      expect(inFrame(host, 'root').getAttribute('role'), 'the frame is a timer').toBe('timer');
    });
  },
  // "opens the record the commitment belongs to"
  'sla-indicator:2:keyboard:Enter': async (_c: Case, env: Env) => {
    await frame(env, { ...env.args, record: RECORD }, async (host) => {
      const link = inFrame<HTMLAnchorElement>(host, 'link');
      expect(link.getAttribute('href'), 'Enter has a record to open').toBe(RECORD.href);
      const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      await act(async () => { link.dispatchEvent(event); });
      expect(event.defaultPrevented, 'Enter is not swallowed -- native activation opens record.href').toBe(false);
    });
  },
  // "moves to the record link"
  'sla-indicator:2:keyboard:Tab': async (_c: Case, env: Env) => {
    await frame(env, { ...env.args, record: RECORD }, async (host) => {
      const link = inFrame<HTMLAnchorElement>(host, 'link');
      expect(link.tabIndex, 'the record link is in the tab order').toBeGreaterThanOrEqual(0);
      await act(async () => { link.focus(); });
      expect(host.ownerDocument.activeElement, 'Tab lands on the record link').toBe(link);
    });
  },
  // "the element that opened the record"
  // CONTRACT GAP: no focus-return: the widget renders no overlay, so it never captures focus and never restores it to an opener
  'sla-indicator:2:focus:return': async (_c: Case, env: Env) => {
    await frame(env, { ...env.args, record: RECORD }, async (host) => {
      const doc = host.ownerDocument;
      expect(host.querySelector('[role="dialog"], [role="menu"], [aria-modal="true"]'), 'no overlay that would capture focus').toBeNull();
      const link = inFrame<HTMLAnchorElement>(host, 'link');
      await act(async () => { link.focus(); });
      expect(doc.activeElement, 'focus reaches the record link').toBe(link);
      await act(async () => { link.blur(); });
      expect(host.contains(doc.activeElement), 'the frame restores focus nowhere -- there is no opener to return to').toBe(false);
    });
  },
  // null
  'sla-indicator:2:motion:at-risk': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['at-risk'], (host) => {
      const marker = inFrame(host, 'marker');
      const deadline = inFrame(host, 'deadline');
      expect(tokens(marker), 'the marker breathes in the at-risk state').toContain('ds-marker-breathe');
      expect(tokens(marker).some((t) => t.startsWith('motion-safe:')), 'and only when motion is allowed').toBe(true);
      expect(tokens(deadline), 'the deadline pulses in the at-risk state').toContain('ds-deadline-pulse');
    });
  },
  // null
  'sla-indicator:2:motion:breached': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['breached'], (host) => {
      const marker = inFrame(host, 'marker');
      const fill = inFrame(host, 'axis').firstElementChild as HTMLElement;
      expect(tokens(marker), 'the marker travels as the state moves through breached').toContain('motion-safe:transition-[inset-inline-start]');
      expect(tokens(fill), 'and the axis fill follows it').toContain('motion-safe:transition-[inset-inline-start,width]');
    });
  },
  // "the value updates without a fade and the axis fill jumps to its new position instead of easing"
  'sla-indicator:2:motion:reducedMotion': async (_c: Case, env: Env) => {
    await frame(env, stateArgs['at-risk'], (host) => {
      const value = inFrame(host, 'value');
      const fill = inFrame(host, 'axis').firstElementChild as HTMLElement;
      const marker = inFrame(host, 'marker');
      for (const [name, el] of [['value', value], ['fill', fill], ['marker', marker]] as [string, HTMLElement][]) {
        expect(tokens(el).some((t) => t.startsWith('motion-safe:transition')), `${name} eases only where motion is allowed`).toBe(true);
        expect(tokens(el), `${name} jumps rather than eases under reduced motion`).toContain('motion-reduce:transition-none');
      }
    });
  },
  // {"minW":44,"minH":44}
  'sla-indicator:2:target:min': async (_c: Case, env: Env) => {
    await frame(env, { ...env.args, record: RECORD }, (host) => {
      const link = inFrame(host, 'link');
      expect(tokens(link), 'the interactive target declares the 44px width floor').toContain('min-w-[var(--component-field-height)]');
      expect(tokens(link), 'and the 44px height floor').toContain('min-h-[var(--component-field-height)]');
    });
  },
  // null
  'sla-indicator:3:extra-props:SlaIndicator': async (_c: Case, env: Env) => {
    // Every declared prop, driven across every declared state; the frame must carry no attribute the
    // declared surface does not own. The SVG geometry names are the glyph nodes' own (icon/Icon.tsx).
    const DECLARED = new Set([
      'id', 'class', 'style', 'role', 'tabindex', 'hidden', 'href', 'datetime', 'target', 'rel', 'title', 'dir', 'lang',
      'data-ui', 'data-part', 'data-state', 'data-variant', 'data-portal-of', 'data-tone', 'data-case',
      'aria-hidden', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-live', 'aria-pressed', 'aria-disabled',
      // The lucide glyph's own SVG geometry and presentation attributes.
      'xmlns', 'width', 'height', 'viewBox', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
      'stroke-dasharray', 'stroke-dashoffset', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'x2', 'y1', 'y2',
      'points', 'd', 'transform', 'focusable',
    ]);
    const offenders: string[] = [];
    const states = [stateArgs.default, stateArgs['at-risk'], stateArgs.breached, stateArgs.overdue, stateArgs.resolved, stateArgs['on-hold']];
    for (const base of states) {
      for (const record of [RECORD, null]) {
        await frame(env, { ...base, record, mode: 'elapsed' }, (host) => {
          const root = inFrame(host, 'root');
          for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
            for (const name of el.getAttributeNames()) {
              if (!DECLARED.has(name)) offenders.push(`${el.tagName.toLowerCase()}[${name}]`);
            }
          }
        });
      }
    }
    expect(offenders, 'no element carries an attribute outside the declared surface').toEqual([]);
  },
  // null
  'sla-indicator:3:extra-events:SlaIndicator': async (_c: Case, env: Env) => {
    // Only the declared `onThresholdCross` may fire. A crossing is driven while a set of invented
    // callbacks is also attached; none of them may be invoked.
    const declared: unknown[] = [];
    const invented: string[] = [];
    const spy = (name: string) => () => { invented.push(name); };
    await controlled(
      env,
      {
        spec: SPEC, now: NOW.atRisk, onThresholdCross: (p: unknown) => declared.push(p),
        onStateChange: spy('onStateChange'), onCross: spy('onCross'), onExpire: spy('onExpire'),
        onTick: spy('onTick'), onBreach: spy('onBreach'), onResolve: spy('onResolve'),
      },
      async (set) => {
        await set({
          spec: SPEC, now: NOW.overdue, onThresholdCross: (p: unknown) => declared.push(p),
          onStateChange: spy('onStateChange'), onCross: spy('onCross'), onExpire: spy('onExpire'),
          onTick: spy('onTick'), onBreach: spy('onBreach'), onResolve: spy('onResolve'),
        });
      },
    );
    expect(declared.length, 'the declared event fired on the crossing').toBeGreaterThan(0);
    expect(invented, 'no callback outside the declared events fired').toEqual([]);
  },
  // null
  'sla-indicator:3:extra-keys:SlaIndicator': async (_c: Case, env: Env) => {
    // The contract declares no storage key (`keys: []`), so a driven run must write nothing to storage.
    const writes: string[] = [];
    await controlled(env, { spec: SPEC, now: NOW.atRisk, onThresholdCross: () => {} }, async (set, host) => {
      const proto = (host.ownerDocument.defaultView as (Window & typeof globalThis) | null)?.Storage?.prototype;
      const orig = proto?.setItem;
      if (proto && orig) {
        proto.setItem = function (this: Storage, key: string, value: string) { writes.push(String(key)); return orig.call(this, key, value); };
      }
      try {
        await set({ spec: SPEC, now: NOW.overdue, onThresholdCross: () => {} });
      } finally {
        if (proto && orig) proto.setItem = orig;
      }
    });
    expect(writes, 'a component that declares no key writes none').toEqual([]);
  },
  // {"kind":"glyph","a":"icon"}
  'sla-indicator:geometry:glyph:icon': async (_c: Case, env: Env) => {
    // The icon slot is the glyph its band draws: an `<svg>` holding the lucide glyph, sized to fill the
    // box it is drawn in, so it never overflows its slot.
    await frame(env, stateArgs['at-risk'], (host) => {
      const icon = inFrame(host, 'icon');
      expect(icon.tagName.toLowerCase(), 'the icon slot is the declared glyph').toBe('svg');
      const glyph = icon.querySelector('svg');
      expect(glyph, 'the icon slot holds a glyph').not.toBeNull();
      expect(glyph!.getAttribute('width'), 'the glyph fills its slot width').toBe('100%');
      expect(glyph!.getAttribute('height'), 'and its slot height').toBe('100%');
      expect(tokens(glyph!), 'and it is a registered glyph, not an empty box').toContain('lucide-triangle-alert');
    });
  },
  // {"kind":"containing-block","a":"root"}
  'sla-indicator:geometry:containing-block': async (_c: Case, env: Env) => {
    // The root is the box its parts are laid in: every part is inside it, and anything positioned out of
    // flow resolves against a positioned ancestor that is itself inside the root -- nothing escapes.
    await frame(env, stateArgs['at-risk'], (host) => {
      const root = inFrame(host, 'root');
      for (const name of ['label', 'value', 'axis', 'marker', 'deadline', 'state', 'icon', 'link']) {
        expect(root.contains(inFrame(host, name)), `the ${name} part is drawn inside the root`).toBe(true);
      }
      for (const bound of allParts(host, 'bound')) {
        expect(root.contains(bound), 'each bound part is drawn inside the root').toBe(true);
      }
      const positioned = (el: Element): boolean =>
        tokens(el).some((t) => t === 'relative' || t === 'absolute' || t === 'fixed' || t === 'sticky');
      const outOfFlow = Array.from(root.querySelectorAll('*')).filter((el) => tokens(el).includes('absolute'));
      expect(outOfFlow.length, 'the axis carries out-of-flow parts').toBeGreaterThan(0);
      for (const el of outOfFlow) {
        let ancestor: Element | null = el.parentElement;
        let held = false;
        while (ancestor && root.contains(ancestor)) {
          if (positioned(ancestor)) { held = true; break; }
          ancestor = ancestor.parentElement;
        }
        expect(held, `${el.getAttribute('data-part') ?? el.tagName} is out of flow with no positioned ancestor inside the root`).toBe(true);
      }
    });
  },
};
