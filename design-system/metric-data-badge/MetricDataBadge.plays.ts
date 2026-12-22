/** MetricDataBadge plays: geometry, locale and token assertions for each declared frame. */
import { expect } from 'storybook/test';
import { anchored, anchorPx, motionSettled, revealed } from '../core/_kit/visual';
import { VALUE } from './MetricDataBadge.fixtures';
import { currencyOf, countryOfLocale, formatMoney, resolveLocale, LOCALE_KEY } from '../core/_shared/locale/core';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/** Queries a data-part element in the story canvas.
 *
 * @param ctx - Story context.
 * @param part - Data-part name.
 * @returns The element or null.
 */
const at = (ctx: Ctx, part: string) => ctx.canvasElement.querySelector(`[data-part="${part}"]`) as HTMLElement | null;
/** Queries a data-part element and asserts it exists.
 *
 * @param ctx - Story context.
 * @param part - Data-part name.
 * @returns The found element.
 */
const need = (ctx: Ctx, part: string): HTMLElement => {
  const el = at(ctx, part);
  expect(el, `the ${part} part is not in the frame`).not.toBeNull();
  return el as HTMLElement;
};

/**
 * The locale/currency the component resolves from the field chain -- mirrored, never restated as a literal.
 * @returns The resolved locale and currency.
 */
const resolved = () => {
  let stored: string | null = null;
  try {
    stored = globalThis.localStorage?.getItem(LOCALE_KEY) ?? null;
  } catch {
    stored = null;
  }
  const browser = typeof navigator === 'undefined' ? null : navigator.language || null;
  const locale = resolveLocale({ stored, browser });
  return { locale, ccy: currencyOf(countryOfLocale(locale) ?? 'US') };
};

/** The resolved colour of a token on a probe, so a token name is never restated as a literal.
 *
 * @param doc - Document owning the probe element.
 * @param token - CSS custom property name without leading dashes.
 * @returns The computed colour value.
 */
const tokenColor = (doc: Document, token: string): string => {
  const probe = doc.createElement('span');
  probe.style.color = `var(--${token})`;
  doc.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: a named group whose number is the locale's money form of a NUMBER prop. */
  Default: async (ctx) => {
    const root = need(ctx, 'root');
    const label = need(ctx, 'label');
    const value = need(ctx, 'value');
    const indicator = need(ctx, 'indicator');
    const delta = need(ctx, 'delta');

    await expect(root.getAttribute('role'), 'the badge is a named group').toBe('group');
    await expect(root.getAttribute('aria-label'), 'the label names the group').toBe(String(ctx.args?.label ?? ''));
    await expect(label.textContent, 'the label renders its text').toBe(String(ctx.args?.label ?? ''));
    // Wait for the entrance animation to settle before sampling revealed.
    await motionSettled(ctx);
    await expect(revealed(root).revealed, revealed(root).why).toBe(true);

    // The value prop stays a number; rendering formats it in the active locale.
    const { locale, ccy } = resolved();
    await expect(ctx.args?.value, 'the value prop is still a number').toBe(VALUE);
    await expect(value.textContent, 'the value renders the money form of that number').toBe(formatMoney(VALUE, locale, ccy));

    // Direction is never colour alone: glyph plus accessible-name word.
    await expect(indicator.querySelector('svg'), 'the indicator draws its direction glyph').not.toBeNull();
    await expect(indicator.textContent, 'the direction word is in the indicator').toBe('up');

    // `delta` keeps its sign beside the indicator.
    await expect(delta.textContent, 'the delta carries its sign').toBe(`+${formatMoney(12, locale, ccy)}`);
  },

  /** The badge never truncates its number, and stays inside its declared box. */
  Geometry: async (ctx) => {
    const doc = ctx.canvasElement.ownerDocument;
    const root = need(ctx, 'root');
    const icon = need(ctx, 'icon');
    const label = need(ctx, 'label');
    const value = need(ctx, 'value');
    const indicator = need(ctx, 'indicator');
    const box = (el: HTMLElement) => el.getBoundingClientRect();
    const css = (el: HTMLElement) => doc.defaultView!.getComputedStyle(el);

    anchored(box(icon).width, 'icon.size.md', 1, { ...ctx, label: 'the icon size' });
    anchored(box(icon).height, 'icon.size.md', 1, { ...ctx, label: 'the icon size' });

    // text: whole -- value never wraps or ellipsises, so it is not clipped.
    await expect(css(value).whiteSpace, 'the value never wraps').toBe('nowrap');
    await expect(css(value).textOverflow, 'the value never ellipsises').not.toBe('ellipsis');
    anchored(value.scrollWidth, value.clientWidth, 1, { ...ctx, label: 'a whole value is never clipped by its own box' });

    // text: single -- the label is the part that gives way, and it says so.
    await expect(css(label).textOverflow, 'the label is the part that gives way').toBe('ellipsis');

    // The value uses its narrow type-size token at the narrow breakpoint.
    const rootPx = parseFloat(getComputedStyle(doc.documentElement).fontSize) || 16;
    const narrow = doc.defaultView!.innerWidth < 640;
    const want = parseFloat(css(value).getPropertyValue(narrow ? '--type-metric-value-size-narrow' : '--type-metric-value-size')) * rootPx;
    await expect(Math.abs(parseFloat(css(value).fontSize) - want), 'the value is drawn at its declared size step').toBeLessThanOrEqual(1);

    // Label weight and tracking come from the caption role tokens.
    const capWeight = parseFloat(css(label).getPropertyValue('--type-caption-weight'));
    await expect(Math.round(parseFloat(css(label).fontWeight)), 'the label carries the caption role weight').toBe(Math.round(capWeight));

    // The icon and the indicator sit on the value's line, centred on its box.
    const vb = box(value);
    anchored(box(icon).top + box(icon).height / 2, vb.top + vb.height / 2, 2, { ...ctx, label: 'the icon centre' });
    anchored(box(indicator).top + box(indicator).height / 2, vb.top + vb.height / 2, 2, { ...ctx, label: 'the indicator centre' });

    // sizing: the badge stays between its min and max size tokens.
    const min = anchorPx(ctx, 'size.widget.min');
    const max = anchorPx(ctx, 'size.widget.max');
    await expect(min > 0 && max > 0, 'the declared size tokens resolve').toBe(true);
    anchored(box(root).width, min - 1, box(root).width - (min - 1), { ...ctx, label: 'the badge never runs under its floor' });
    anchored(box(root).width, max + 1, max + 1 - box(root).width, { ...ctx, label: 'the badge never runs past its cap' });
  },

  /** A falling metric inks the error token, and the trend word is the glyph's own counterpart. */
  Down: async (ctx) => {
    const indicator = need(ctx, 'indicator');
    const delta = need(ctx, 'delta');
    await expect(indicator.querySelector('svg'), 'the indicator draws its direction glyph').not.toBeNull();
    await expect(indicator.textContent, 'the direction word is in the indicator').toBe('down');
    await expect(delta.textContent!.startsWith('-'), 'a falling delta keeps its minus').toBe(true);
    await expect(getComputedStyle(delta).color, 'a falling delta inks the error token').toBe(
      tokenColor(ctx.canvasElement.ownerDocument, 'color-error'),
    );
  },

  /** A `tone` of success turns a falling metric good: the ink follows the tone, the glyph follows the trend. */
  GoodDecrease: async (ctx) => {
    const indicator = need(ctx, 'indicator');
    const delta = need(ctx, 'delta');
    await expect(indicator.querySelector('svg'), 'the indicator still draws the down glyph').not.toBeNull();
    await expect(indicator.textContent, 'the direction word is still the trend, not the tone').toBe('down');
    await expect(getComputedStyle(delta).color, 'the tone, not the trend, decides the ink').toBe(
      tokenColor(ctx.canvasElement.ownerDocument, 'color-success'),
    );
  },

  /** With no icon, trend or delta the empty parts hide and the value stays at its full size. */
  Plain: async (ctx) => {
    await expect(need(ctx, 'icon').hasAttribute('hidden'), 'the icon slot hides').toBe(true);
    await expect(need(ctx, 'indicator').hasAttribute('hidden'), 'the indicator hides').toBe(true);
    await expect(need(ctx, 'delta').hasAttribute('hidden'), 'the delta hides').toBe(true);
    const value = need(ctx, 'value');
    const doc = ctx.canvasElement.ownerDocument;
    const rootPx = parseFloat(getComputedStyle(doc.documentElement).fontSize) || 16;
    const narrow = doc.defaultView!.innerWidth < 640;
    const want = parseFloat(getComputedStyle(value).getPropertyValue(narrow ? '--type-metric-value-size-narrow' : '--type-metric-value-size')) * rootPx;
    await expect(Math.abs(parseFloat(getComputedStyle(value).fontSize) - want), 'the value is at its declared size').toBeLessThanOrEqual(1);
  },

  /** `formatting: percentage` appends the percent suffix to the locale's own number. */
  PercentageDown: async (ctx) => {
    const value = need(ctx, 'value');
    const delta = need(ctx, 'delta');
    const { locale } = resolved();
    const shape = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
    await expect(value.textContent, 'the value carries the percent suffix').toBe(`${shape.format(42.5)}%`);
    await expect(delta.textContent, 'a falling percentage keeps its minus').toBe(`-${shape.format(3.2)}%`);
  },

  /** `formatting: number` is the plain locale number, no symbol and no suffix. */
  PlainNumber: async (ctx) => {
    const { locale } = resolved();
    await expect(need(ctx, 'value').textContent, 'the value is the plain locale number').toBe(
      new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(9876543.21),
    );
  },

  /** The declared huge-number stress: nothing is sliced and the row never spills its own box. */
  HugeNumber: async (ctx) => {
    const root = need(ctx, 'root');
    const value = need(ctx, 'value');
    const delta = need(ctx, 'delta');
    const label = need(ctx, 'label');
    anchored(value.scrollWidth, value.clientWidth, 1, { ...ctx, label: 'a whole value is never clipped by its own box' });
    anchored(delta.scrollWidth, delta.clientWidth, 1, { ...ctx, label: 'a whole delta is never clipped by its own box' });
    anchored(root.scrollWidth, root.clientWidth, 1, { ...ctx, label: 'the row never spills its own box' });
    const rb = root.getBoundingClientRect();
    for (const [name, el] of [['icon', need(ctx, 'icon')], ['label', label], ['value', value], ['delta', delta]] as const) {
      anchored(el.getBoundingClientRect().right, rb.right + 1, rb.right + 1 - el.getBoundingClientRect().right, { ...ctx, label: `the ${name} part stays inside the row` });
    }
  },

  /** A cut label makes the badge focusable, so the full text is reachable without a pointer. */
  LongLabel: async (ctx) => {
    const root = need(ctx, 'root');
    const label = need(ctx, 'label');
    if (label.scrollWidth > label.clientWidth + 0.5) {
      await expect(root.tabIndex, 'a cut label makes the badge focusable').toBe(0);
    }
  },

  /** A named country pins the money form to its own currency and locale. */
  Brl: async (ctx) => {
    await expect(need(ctx, 'value').textContent, 'BR renders the real in pt-BR').toBe(formatMoney(VALUE, 'pt-BR', 'BRL'));
  },
};
