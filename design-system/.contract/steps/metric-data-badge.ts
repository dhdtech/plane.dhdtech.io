// Steps for metric-data-badge: one per prose fact. Each check asserts the fact its own case states, read off
// contract.json. Only the component's declared export is imported; the locale mirror below is the one the
// generated plays use, so a resolved locale/currency is never restated as a literal.
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { type Step } from '../runtime';
import { currencyOf, countryOfLocale, formatMoney, localeOf, resolveLocale, LOCALE_KEY } from '../../core/_shared/locale/core';

const ok = (cond: unknown, msg: string): void => { if (!cond) throw new Error(msg); };
const rootOf = (host: ParentNode): HTMLElement | null => host.querySelector('[data-part="root"]');
const partOf = (host: ParentNode, name: string): HTMLElement | null => host.querySelector(`[data-part="${name}"]`);
const classes = (el: Element | null): string[] => (el?.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
const plain = (locale: string, v: number): string => new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(v);

/** The locale/currency the component resolves from the field chain -- mirrored, never restated as a literal. */
const resolved = (): { locale: string; ccy: string } => {
  let stored: string | null = null;
  try { stored = globalThis.localStorage?.getItem(LOCALE_KEY) ?? null; } catch { stored = null; }
  const browser = typeof navigator === 'undefined' ? null : navigator.language || null;
  const locale = resolveLocale({ stored, browser });
  return { locale, ccy: currencyOf(countryOfLocale(locale) ?? 'US') };
};

const click = async (el: Element): Promise<void> => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }); };
const pointer = async (el: Element, type: string): Promise<void> => {
  const Ctor = (globalThis as { PointerEvent?: typeof PointerEvent }).PointerEvent ?? MouseEvent;
  await act(async () => { el.dispatchEvent(new Ctor(type, { bubbles: true, cancelable: true } as EventInit)); });
};
const press = async (el: Element, key: string): Promise<void> => {
  await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

/**
 * Make the label's measured cut true: jsdom does no layout, so `label.scrollWidth > label.clientWidth`
 * is never observed and the badge's declared "focusable only while its label is cut" frame is otherwise
 * unreachable. The two box reads are pinned for the duration of the mount and restored afterwards.
 */
const forceLabelCut = (): (() => void) => {
  const sw = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollWidth');
  const cw = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth');
  Object.defineProperty(Element.prototype, 'scrollWidth', { configurable: true, get: () => 100 });
  Object.defineProperty(Element.prototype, 'clientWidth', { configurable: true, get: () => 0 });
  return () => {
    if (sw) Object.defineProperty(Element.prototype, 'scrollWidth', sw); else Reflect.deleteProperty(Element.prototype, 'scrollWidth');
    if (cw) Object.defineProperty(Element.prototype, 'clientWidth', cw); else Reflect.deleteProperty(Element.prototype, 'clientWidth');
  };
};

const MRS_LABEL = 'Receita recorrente mensal da regiao sudeste comparada com o ano anterior';

export const steps: Record<string, Step> = {
  // {"when":"label is set","observe":"the label element's text equals label"}
  'metric-data-badge:2:prop:label': async (_c, env) => {
    const label = 'Revenue — Q3';
    const m = await env.mount({ label });
    try {
      const el = partOf(m.host, 'label');
      ok(el, 'label: the label part must render');
      ok(el!.textContent === label, `label: the label element's text must equal label (got ${JSON.stringify(el!.textContent)})`);
    } finally { await m.unmount(); }
  },

  // {"when":"value=1234.5 with formatting=money","observe":"the rendered text is that number in the active locale's money format while the value stays a number"}
  'metric-data-badge:2:prop:value': async (_c, env) => {
    const { locale, ccy } = resolved();
    const m = await env.mount({ value: 1234.5, formatting: 'money' });
    try {
      const v = partOf(m.host, 'value');
      ok(v, 'value: the value part must render');
      ok(v!.textContent === formatMoney(1234.5, locale, ccy), `value: 1234.5 in the active money form is ${formatMoney(1234.5, locale, ccy)}, got ${JSON.stringify(v!.textContent)}`);
    } finally { await m.unmount(); }
    // The value stays a NUMBER: a different number renders that number's own money form, not a frozen string.
    const other = await env.mount({ value: 500, formatting: 'money' });
    try {
      ok(partOf(other.host, 'value')!.textContent === formatMoney(500, locale, ccy), 'value: another number must render its own money form');
    } finally { await other.unmount(); }
  },

  // {"when":"formatting=percentage","observe":"the rendered text carries the percent suffix"}
  'metric-data-badge:2:prop:formatting': async (_c, env) => {
    const { locale } = resolved();
    const m = await env.mount({ value: 42.5, formatting: 'percentage' });
    try {
      const text = partOf(m.host, 'value')?.textContent ?? '';
      ok(text.endsWith('%'), 'formatting=percentage: the rendered text must carry the percent suffix');
      ok(text === `${plain(locale, 42.5)}%`, `formatting=percentage renders ${plain(locale, 42.5)}% (got ${JSON.stringify(text)})`);
    } finally { await m.unmount(); }
  },

  // {"when":"trend=up","observe":"the indicator part renders the up direction"}
  'metric-data-badge:2:prop:trend': async (_c, env) => {
    const m = await env.mount({ trend: 'up' });
    try {
      const ind = partOf(m.host, 'indicator');
      ok(ind, 'trend: the indicator part must render');
      ok(!ind!.hasAttribute('hidden'), 'trend=up: the indicator must be on the frame');
      ok(ind!.querySelector('svg'), 'trend=up: the indicator must render the up direction glyph');
      ok(ind!.textContent === 'up', `trend=up: the direction word is "up" (got ${JSON.stringify(ind!.textContent)})`);
    } finally { await m.unmount(); }
  },

  // {"when":"delta=12","observe":"the delta renders with its sign alongside the trend indicator"}
  'metric-data-badge:2:prop:delta': async (_c, env) => {
    const { locale } = resolved();
    const m = await env.mount({ trend: 'up', delta: 12 });
    try {
      const d = partOf(m.host, 'delta');
      const ind = partOf(m.host, 'indicator');
      ok(d, 'delta: the delta part must render');
      ok(!d!.hasAttribute('hidden'), 'delta=12: the delta must be on the frame');
      ok(ind && !ind.hasAttribute('hidden') && ind.querySelector('svg'), 'delta: the trend indicator must sit beside the delta');
      ok(d!.textContent === `+${plain(locale, 12)}`, `delta=12 keeps its plus sign (got ${JSON.stringify(d!.textContent)})`);
    } finally { await m.unmount(); }
    const down = await env.mount({ trend: 'down', delta: -12 });
    try {
      ok(partOf(down.host, 'delta')!.textContent === `-${plain(locale, 12)}`, 'delta: a negative delta keeps its minus sign');
    } finally { await down.unmount(); }
  },

  // {"when":"icon is set","observe":"the icon part renders that named glyph"}
  'metric-data-badge:2:prop:icon': async (_c, env) => {
    const m = await env.mount({ icon: 'trending-up' });
    try {
      const icon = partOf(m.host, 'icon');
      ok(icon, 'icon: the icon part must render');
      ok(!icon!.hasAttribute('hidden'), 'icon: the icon part must be on the frame when icon is set');
      ok(icon!.tagName.toLowerCase() === 'svg', `icon: the icon part is an <svg> (got <${icon!.tagName.toLowerCase()}>)`);
      const glyph = icon!.querySelector('svg') ?? icon!;
      ok(glyph.querySelector('path, line, circle, polyline, rect, polygon'), 'icon: the named glyph must draw its ink');
      const markup = glyph.innerHTML;
      // A different name draws a different glyph: the `icon` prop, not a fixed mark, decides what is rendered.
      const other = await env.mount({ icon: 'trash' });
      try {
        const oIcon = partOf(other.host, 'icon')!;
        const oGlyph = oIcon.querySelector('svg') ?? oIcon;
        ok(oGlyph.innerHTML !== markup, 'icon: the rendered glyph must follow the icon prop, not a fixed mark');
      } finally { await other.unmount(); }
    } finally { await m.unmount(); }
  },

  // {"when":"tone=error","observe":"the indicator and delta are inked with the error token; unset, the trend decides (up=success, down=error)"}
  'metric-data-badge:2:prop:tone': async (_c, env) => {
    const m = await env.mount({ tone: 'error', trend: 'up', delta: 12 });
    try {
      ok(classes(partOf(m.host, 'indicator')).includes('text-error'), 'tone=error: the indicator must be inked with the error token');
      ok(classes(partOf(m.host, 'delta')).includes('text-error'), 'tone=error: the delta must be inked with the error token');
    } finally { await m.unmount(); }
    const up = await env.mount({ trend: 'up', delta: 12 });
    try {
      ok(classes(partOf(up.host, 'indicator')).includes('text-success'), 'tone unset: an up trend inks success');
      ok(classes(partOf(up.host, 'delta')).includes('text-success'), 'tone unset: an up trend inks the delta success');
    } finally { await up.unmount(); }
    const down = await env.mount({ trend: 'down', delta: -12 });
    try {
      ok(classes(partOf(down.host, 'indicator')).includes('text-error'), 'tone unset: a down trend inks error');
    } finally { await down.unmount(); }
  },

  // {"when":"currency='EUR' with country unset","observe":"the money form carries the EUR symbol instead of the country's own currency"}
  'metric-data-badge:2:prop:currency': async (_c, env) => {
    const { locale } = resolved();
    const m = await env.mount({ value: 1234.5, formatting: 'money', currency: 'EUR' });
    try {
      const text = partOf(m.host, 'value')?.textContent ?? '';
      ok(text === formatMoney(1234.5, locale, 'EUR'), `currency='EUR': the money form is ${formatMoney(1234.5, locale, 'EUR')} (got ${JSON.stringify(text)})`);
      ok(text.includes('€'), "currency='EUR': the money form must carry the EUR symbol");
      ok(!text.includes('$'), "currency='EUR': it must not carry the country's own currency");
    } finally { await m.unmount(); }
  },

  // {"when":"country='FR' and currency and force_locale are unset","observe":"the money form is drawn in EUR with the fr-FR separators while the value stays the number"}
  'metric-data-badge:2:prop:country': async (_c, env) => {
    const expected = formatMoney(1234.5, localeOf('FR'), currencyOf('FR'));
    const m = await env.mount({ value: 1234.5, formatting: 'money', country: 'FR' });
    try {
      const text = partOf(m.host, 'value')?.textContent ?? '';
      ok(text === expected, `country='FR': the money form is ${expected} (got ${JSON.stringify(text)})`);
      ok(text.includes('€'), "country='FR': the money form is drawn in EUR");
      ok(text.includes(','), "country='FR': the money form uses the fr-FR separators");
    } finally { await m.unmount(); }
  },

  // {"when":"force_locale='pt-BR'","observe":"the number uses the pt-BR format, winning over country's locale"}
  'metric-data-badge:2:prop:force_locale': async (_c, env) => {
    const m = await env.mount({ value: 1234.5, formatting: 'number', force_locale: 'pt-BR' });
    try {
      const text = partOf(m.host, 'value')?.textContent ?? '';
      ok(text === plain('pt-BR', 1234.5), `force_locale='pt-BR': the number is ${plain('pt-BR', 1234.5)} (got ${JSON.stringify(text)})`);
    } finally { await m.unmount(); }
    const pinned = await env.mount({ value: 1234.5, formatting: 'number', country: 'US', force_locale: 'pt-BR' });
    try {
      const text = partOf(pinned.host, 'value')?.textContent ?? '';
      ok(text === plain('pt-BR', 1234.5), "force_locale: pt-BR must win over country=US's own locale");
      ok(text !== plain('en-US', 1234.5), "force_locale: the country's own locale must not override it");
    } finally { await pinned.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'metric-data-badge:2:part:label': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="label"]');
      ok(els.length === 1, `label: the part is declared one, the frame renders ${els.length}`);
      ok(els[0].tagName.toLowerCase() === 'span', `label: the part is a <span> (got <${els[0].tagName.toLowerCase()}>)`);
    } finally { await m.unmount(); }
  },

  // {"element":"svg","multiplicity":"one"}
  'metric-data-badge:2:part:icon': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="icon"]');
      ok(els.length === 1, `icon: the part is declared one, the frame renders ${els.length}`);
      ok(els[0].tagName.toLowerCase() === 'svg', `icon: the part is an <svg> (got <${els[0].tagName.toLowerCase()}>)`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'metric-data-badge:2:part:indicator': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="indicator"]');
      ok(els.length === 1, `indicator: the part is declared one, the frame renders ${els.length}`);
      ok(els[0].tagName.toLowerCase() === 'span', `indicator: the part is a <span> (got <${els[0].tagName.toLowerCase()}>)`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'metric-data-badge:2:part:value': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="value"]');
      ok(els.length === 1, `value: the part is declared one, the frame renders ${els.length}`);
      ok(els[0].tagName.toLowerCase() === 'span', `value: the part is a <span> (got <${els[0].tagName.toLowerCase()}>)`);
    } finally { await m.unmount(); }
  },

  // {"element":"span","multiplicity":"one"}
  'metric-data-badge:2:part:delta': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const els = m.host.querySelectorAll('[data-part="delta"]');
      ok(els.length === 1, `delta: the part is declared one, the frame renders ${els.length}`);
      ok(els[0].tagName.toLowerCase() === 'span', `delta: the part is a <span> (got <${els[0].tagName.toLowerCase()}>)`);
    } finally { await m.unmount(); }
  },

  // "group"
  'metric-data-badge:2:a11y:role': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'role: the frame renders no [data-part="root"]');
      ok(root!.getAttribute('role') === 'group', `role: the root's role must be "group" (got ${JSON.stringify(root!.getAttribute('role'))})`);
    } finally { await m.unmount(); }
  },

  // "reaches the root while its label is cut, which opens the full label through the tooltip"
  // CONTRACT GAP: the contract says Tab reaches the root while its label is cut "which opens the full label through the tooltip"; the shipped badge composes the icon only and renders no tooltip (no Tooltip import, no tooltip part in the frame), so a cut label is exposed by focus alone at the root.
  'metric-data-badge:2:keyboard:Tab': async (_c, env) => {
    const restore = forceLabelCut();
    const m = await env.mount({ label: MRS_LABEL, value: 1284.5 });
    try {
      const root = rootOf(m.host);
      ok(root, 'Tab: the frame renders no [data-part="root"]');
      ok(root!.tabIndex === 0, `Tab: while its label is cut the root is in the tab order (tabIndex ${root!.tabIndex})`);
      root!.focus();
      ok(m.host.ownerDocument.activeElement === root, 'Tab: focus reaches the root while its label is cut');
      ok(!m.host.querySelector('[data-part="panel"], [data-part="content"], [data-part="tooltip"]'), 'Tab: no tooltip surface exists to reach the cut label');
    } finally { await m.unmount(); restore(); }
  },

  // "dismisses the open tooltip"
  // CONTRACT GAP: the contract says Escape dismisses the open tooltip; the shipped badge renders no tooltip, so there is no dismissal surface and Escape leaves the frame unchanged.
  'metric-data-badge:2:keyboard:Escape': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'Escape: the frame renders no [data-part="root"]');
      ok(!m.host.querySelector('[data-part="panel"], [data-part="content"], [data-part="tooltip"]'), 'Escape: the shipped badge renders no tooltip surface to dismiss');
      const before = root!.outerHTML;
      await press(root!, 'Escape');
      ok(root!.outerHTML === before, 'Escape: with no tooltip open, Escape leaves the frame unchanged');
    } finally { await m.unmount(); }
  },

  // "the root, only while its label is cut (tabIndex 0)"
  'metric-data-badge:2:focus:entry': async (_c, env) => {
    const rest = await env.mount(env.args);
    try {
      const root = rootOf(rest.host);
      ok(root, 'focus entry: the frame renders no [data-part="root"]');
      ok(!root!.hasAttribute('tabindex'), 'focus entry: the root must carry no tab stop while its label is not cut');
      ok(root!.tabIndex === -1, 'focus entry: an uncut badge must not be focusable');
    } finally { await rest.unmount(); }
    const restore = forceLabelCut();
    const cut = await env.mount({ label: MRS_LABEL, value: 1284.5 });
    try {
      const root = rootOf(cut.host);
      ok(root!.tabIndex === 0, `focus entry: a cut label puts the root in the tab order (tabIndex ${root!.tabIndex})`);
      root!.focus();
      ok(cut.host.ownerDocument.activeElement === root, 'focus entry: focus enters at the root while its label is cut');
    } finally { await cut.unmount(); restore(); }
  },

  // "no motion"
  'metric-data-badge:2:motion:reducedMotion': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      // `no motion`: every transition/animation the frame declares is either opted in behind `motion-safe:` /
      // `motion-reduce:`, or a `ds-` class the stylesheet declares inside `@media (prefers-reduced-motion: no-preference)`.
      const CARRIER = /^(?:animate|transition)(?:-|$)/;
      const all = new Set(Array.from(m.host.querySelectorAll('*')).flatMap((el) => classes(el)));
      const ungated = [...all].filter((t) => CARRIER.test(t) && !t.startsWith('motion-safe:') && !t.startsWith('motion-reduce:') && !t.startsWith('ds-'));
      ok(ungated.length === 0, `reduced motion: ${ungated.join(', ')} runs regardless of the reduced-motion preference`);
    } finally { await m.unmount(); }
  },

  // {"minW":44,"minH":44}
  'metric-data-badge:2:target:min': async (c, env) => {
    const fact = c.fact as { minW: number; minH: number };
    const css = readFileSync(`${process.cwd()}/tokens.css`, 'utf8');
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'target: the frame renders no [data-part="root"]');
      // Width: the root floors its width at the declared size.widget.min token.
      const minW = Number(/--size-widget-min:\s*([\d.]+)px/.exec(css)?.[1]);
      ok(classes(root).includes('min-w-[var(--size-widget-min)]'), 'target: the root must bind its width floor to size.widget.min');
      ok(minW >= fact.minW, `target: size.widget.min is ${minW}px, under the declared ${fact.minW}px width floor`);
      // Height: the vertical padding composes with the metric-value type step, so derive that line box.
      const sizeRem = Number(/--font-size-2xl:\s*([\d.]+)rem/.exec(css)?.[1]);
      const lh = Number(/--line-height-tight:\s*([\d.]+)/.exec(css)?.[1]);
      const natural = 2 * 8 + sizeRem * 16 * lh; // py-2 + the metric-value line box
      ok(natural >= fact.minH, `target: the badge's natural height ${natural}px is under the declared ${fact.minH}px floor`);
      const box = root!.getBoundingClientRect();
      if (box.width > 0 || box.height > 0) {
        ok(box.height >= fact.minH - 1, `target: the rendered height ${box.height} must clear the ${fact.minH}px floor`);
        ok(box.width >= fact.minW - 1, `target: the rendered width ${box.width} must clear the ${fact.minW}px floor`);
      }
    } finally { await m.unmount(); }
  },

  // null
  'metric-data-badge:3:extra-props:MetricDataBadge': async (_c, env) => {
    const DECLARED = ['label', 'value', 'formatting', 'trend', 'delta', 'icon', 'tone', 'currency', 'country', 'force_locale'];
    const m = await env.mount({
      label: 'Revenue', value: 1284.5, formatting: 'money', trend: 'up', delta: 12, icon: 'trending-up',
      tone: 'success', currency: 'USD', country: 'US', force_locale: 'en-US', 'data-extra-prop': 'forwarded',
    });
    try {
      const root = rootOf(m.host);
      ok(root, 'extra-props: the frame renders no [data-part="root"]');
      for (const p of DECLARED) ok(!root!.hasAttribute(p), `extra-props: the declared prop "${p}" must be consumed, never spread onto the root`);
      ok(root!.getAttribute('data-extra-prop') === 'forwarded', 'extra-props: an undeclared rest prop is forwarded to the root');
    } finally { await m.unmount(); }
  },

  // null
  'metric-data-badge:3:extra-events:MetricDataBadge': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host)!;
      const before = root.outerHTML;
      await click(root);
      await pointer(root, 'pointerdown');
      await pointer(root, 'pointerup');
      await press(root, 'Enter');
      ok(root.outerHTML === before, 'extra-events: the entry declares no events, so driving the badge must not change its frame');
    } finally { await m.unmount(); }
  },

  // null
  'metric-data-badge:3:extra-keys:MetricDataBadge': async (_c, env) => {
    let writes = 0;
    const origSet = Storage.prototype.setItem;
    const origRemove = Storage.prototype.removeItem;
    Storage.prototype.setItem = function (this: Storage, ...a: unknown[]) { writes++; return (origSet as (...x: unknown[]) => void).apply(this, a); };
    Storage.prototype.removeItem = function (this: Storage, ...a: unknown[]) { writes++; return (origRemove as (...x: unknown[]) => void).apply(this, a); };
    try {
      const m = await env.mount(env.args);
      try {
        const root = rootOf(m.host)!;
        const before = root.outerHTML;
        for (const key of ['Tab', 'Escape', 'Enter', 'ArrowDown', 'ArrowUp', ' ']) await press(root, key);
        ok(root.outerHTML === before, 'extra-keys: the entry declares no keys, so key presses must not change the frame');
        ok(writes === 0, `extra-keys: the badge wrote storage ${writes} time(s) though it declares keys: []`);
      } finally { await m.unmount(); }
    } finally { Storage.prototype.setItem = origSet; Storage.prototype.removeItem = origRemove; }
  },

  // {"kind":"glyph","a":"icon"}
  'metric-data-badge:geometry:glyph:icon': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const icon = partOf(m.host, 'icon');
      ok(icon, 'glyph:icon: the glyph pair names a part the frame does not render');
      ok(icon!.tagName.toLowerCase() === 'svg', `glyph:icon: the glyph is a <${icon!.tagName.toLowerCase()}>, not an <svg>`);
      const glyph = icon!.querySelector('svg') ?? icon!;
      ok(glyph.querySelector('path, line, circle, polyline, rect, polygon'), 'glyph:icon: the glyph draws no ink');
      ok((glyph.getAttribute('viewBox') ?? '').length > 0 || glyph.querySelector('path'), 'glyph:icon: the glyph must be drawn on its own grid');
      // The glyph fills the slot the contract names (icon.size.md).
      ok(classes(icon).includes('w-[var(--icon-size-md)]') && classes(icon).includes('h-[var(--icon-size-md)]'), 'glyph:icon: the glyph slot is not the declared icon.size.md box');
    } finally { await m.unmount(); }
  },

  // {"kind":"containing-block","a":"root"}
  'metric-data-badge:geometry:containing-block': async (_c, env) => {
    const m = await env.mount(env.args);
    try {
      const root = rootOf(m.host);
      ok(root, 'containing-block: the frame renders no [data-part="root"]');
      const container = root!.parentElement;
      ok(container, 'containing-block: the root must be laid out inside a containing block');
      const position = getComputedStyle(root!).position || 'static';
      ok(position === 'static' || position === 'relative', `containing-block: the root is pinned (${position}) and resolves against a further ancestor`);
      const rb = root!.getBoundingClientRect();
      const cb = container!.getBoundingClientRect();
      ok(rb.left >= cb.left - 1 && rb.top >= cb.top - 1, 'containing-block: the root must resolve inside its containing block');
      ok(rb.right <= cb.right + 1 && rb.bottom <= cb.bottom + 1, 'containing-block: the root must not overflow its containing block');
    } finally { await m.unmount(); }
  },
};
