/**
 * tab-selector: roving tabs with automatic activation and the phone-first fit rule (§6).
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Env, type Host } from '../_kit/core';
import { isPhone } from '../_shared/phone-sheet/core';

export type StripForm = 'strip' | 'wrapped' | 'scroll';
export interface FitInput { widths: readonly number[]; container: number; gap: number; phone: boolean }

/**
 * Counts the rows needed to fit label widths, or Infinity when one cannot fit.
 *
 * @param widths - Whole label widths in pixels.
 * @param container - Available container width.
 * @param gap - Gap between labels.
 * @returns Row count, or Infinity when a label exceeds the container.
 */
function rows(widths: readonly number[], container: number, gap: number): number {
  let r = 1, used = 0;
  for (const w of widths) {
    if (w > container) return Infinity; // a label wider than the frame never fits
    const need = used === 0 ? w : used + gap + w;
    if (need <= container) used = need; else { r++; used = w; }
  }
  return r;
}
/**
 * Picks strip, wrapped or scroll form from fit measurements.
 *
 * @param i - Fit input with label widths and phone flag.
 * @returns Chosen strip form.
 */
export function stripForm(i: FitInput): StripForm {
  const r = rows(i.widths, i.container, i.gap);
  if (r === 1) return 'strip';
  if (i.phone) return 'scroll';
  return r <= 2 ? 'wrapped' : 'scroll';
}

/** Measurements the binding takes through dom.ts; without them the strip is assumed to fit. */
export interface Measured { widths?: readonly number[]; container?: number; gap?: number; viewportWidth?: number; breakpointPx?: number }
/**
 * Derives the strip form from optional measurements, defaulting to strip.
 *
 * @param p - Measured widths, container, gap and viewport.
 * @returns Chosen strip form.
 */
export function measuredForm(p: Measured): StripForm {
  if (p.widths === undefined || p.container === undefined) return 'strip';
  const phone = p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
  return stripForm({ widths: p.widths, container: p.container, gap: p.gap ?? 0, phone });
}

export interface TabItem { value: string; label: string; content?: unknown; disabled?: boolean; indicator?: { tone: 'warning' | 'error'; count: number; tooltip: string } | null }
export interface TSProps extends Host, Measured { items: readonly TabItem[]; value?: string | null }
export interface TSState { value: string; focus: number; form: StripForm }
export type TSAction =
  | { type: 'focus'; index: number } | { type: 'move'; index: number } | { type: 'activate' } | { type: 'select'; value: string }
  | { type: 'measure' };

const MESSAGES = {} as const;
const STATES = ['selected', 'disabled'] as const;

/**
 * Resolves the selected value from props or state.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @returns Selected tab value.
 */
const selectedOf = (s: TSState, p: TSProps) => p.value ?? s.value;
/**
 * Clamps an index into the item count range.
 *
 * @param i - Candidate index.
 * @param n - Item count.
 * @returns Clamped index.
 */
const clamp = (i: number, n: number) => (n === 0 ? 0 : Math.min(Math.max(i, 0), n - 1));
/**
 * Wraps an index around the item count.
 *
 * @param i - Candidate index.
 * @param n - Item count.
 * @returns Wrapped index.
 */
const wrap = (i: number, n: number) => (n === 0 ? 0 : (i + n) % n);
/**
 * Builds the tab element id for a value.
 *
 * @param env - Environment with base id.
 * @param v - Tab value.
 * @returns Tab element id.
 */
const tabId = (env: Env, v: string) => `${env.baseId}-tab-${v}`;
/**
 * Builds the panel element id for a value.
 *
 * @param env - Environment with base id.
 * @param v - Tab value.
 * @returns Panel element id.
 */
const panelId = (env: Env, v: string) => `${env.baseId}-panel-${v}`;

/**
 * Handles choosing an index, emitting onChange when the selection changes.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param index - Item index to choose.
 * @returns Next state step.
 */
function choose(s: TSState, p: TSProps, index: number) {
  const it = p.items[index];
  if (!it || it.disabled) return step({ ...s, focus: index });
  if (it.value === selectedOf(s, p)) return step({ ...s, focus: index });
  return step({ ...s, focus: index, value: it.value }, { name: 'onChange', payload: it.value });
}

/**
 * Builds per-item render data: label, content, trigger and panel attributes.
 *
 * @param s - Current state.
 * @param p - Component props.
 * @param env - Environment with base id.
 * @returns One entry per item.
 */
export function tabs(s: TSState, p: TSProps, env: Env): { value: string; label: string; content: unknown; trigger: Attrs; panel: Attrs }[] {
  const sel = selectedOf(s, p);
  return p.items.map((it, i) => ({
    value: it.value, label: it.label, content: it.content,
    trigger: {
      role: 'tab', id: tabId(env, it.value), 'aria-controls': panelId(env, it.value),
      'aria-selected': it.value === sel ? 'true' : 'false', tabindex: it.value === sel ? '0' : '-1',
      'aria-disabled': it.disabled ? 'true' : undefined, 'data-focused': i === s.focus ? '' : undefined,
    },
    panel: { role: 'tabpanel', id: panelId(env, it.value), 'aria-labelledby': tabId(env, it.value), tabindex: '0', hidden: it.value === sel ? undefined : true },
  }));
}
export const core: Core<TSProps, TSState, TSAction> = {
  id: 'tab-selector', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => {
    const first = p.items.find((it) => !it.disabled);
    const value = p.value ?? first?.value ?? '';
    return { value, focus: Math.max(0, p.items.findIndex((it) => it.value === value)), form: measuredForm(p) };
  },
  reduce: (s, a, p) => {
    switch (a.type) {
      case 'focus': return step({ ...s, focus: clamp(a.index, p.items.length) });
      case 'move': return choose(s, p, clamp(a.index, p.items.length));
      case 'activate': return choose(s, p, s.focus);
      case 'select': { const i = p.items.findIndex((it) => it.value === a.value); return i < 0 ? step(s) : choose(s, p, i); }
      case 'measure': { const form = measuredForm(p); return form === s.form ? step(s) : step({ ...s, form }); }
    }
  },
  states: (s, p) => {
    const out: string[] = [...hostStates(p, STATES)];
    if (p.items.some((it) => it.value === selectedOf(s, p))) out.push('selected');
    if (p.items[s.focus]?.disabled) out.push('disabled');
    return [...new Set(out)];
  },
  keyboard: {
    ArrowLeft: (s, p) => (p.items.length ? { type: 'move', index: wrap(s.focus - 1, p.items.length) } : null),
    ArrowRight: (s, p) => (p.items.length ? { type: 'move', index: wrap(s.focus + 1, p.items.length) } : null),
    Home: (_s, p) => (p.items.length ? { type: 'focus', index: 0 } : null),
    End: (_s, p) => (p.items.length ? { type: 'focus', index: p.items.length - 1 } : null),
    Enter: (s, p) => (p.items[s.focus] ? { type: 'activate' } : null),
    Space: (s, p) => (p.items[s.focus] ? { type: 'activate' } : null),
  },
  attrs: (s, p, env) => {
    const sel = selectedOf(s, p);
    const out: Record<string, Attrs> = {
      root: { 'data-form': s.form, role: 'tablist', 'aria-orientation': 'horizontal' },
      // No animated indicator when wrapped or scrolled.
      indicator: { 'aria-hidden': 'true', hidden: s.form === 'strip' ? undefined : true },
    };
    if (p.items.some((it) => it.value === sel)) out.panel = { role: 'tabpanel', id: panelId(env, sel), 'aria-labelledby': tabId(env, sel) };
    return out;
  },
  persistKeys: () => [],
};
