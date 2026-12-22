/**
 * segmented-control: radio-group semantics (arrows move and select), a thumb that follows the value,
 * and the tab-selector fit rule: a strip never wraps, so a label that does not fit becomes one select.
 */
import { CONTRACT_VERSION, hostStates, step, type Attrs, type Core, type Host } from '../_kit/core';
import { isPhone } from '../_shared/phone-sheet/core';
import { measuredForm, type Measured } from '../tab-selector/core';

export type SegForm = 'strip' | 'select';
export interface Option { value: string; label: string; disabled?: boolean; icon?: string | null }
export interface SCProps extends Host, Measured { options?: readonly Option[]; value?: string | null; disabled?: boolean }
export interface SCState { value: string; focus: number; form: SegForm; active: string | null }
export type SCAction = { type: 'select'; index: number } | { type: 'settled' } | { type: 'measure' };

const MESSAGES = {} as const;
const STATES = ['selected', 'disabled', 'active'] as const;

/**
 * Resolve the rendered form from the measured width.
 *
 * @param p - Measured control props.
 * @returns The strip or select form.
 */
export const segForm = (p: Measured): SegForm => {
  const phone = p.viewportWidth !== undefined && p.breakpointPx !== undefined && isPhone(p.viewportWidth, p.breakpointPx);
  if (phone && (p.widths?.length ?? 0) > 3) return 'select';
  return measuredForm(p) === 'strip' ? 'strip' : 'select';
};
/**
 * Return the option list from the props.
 *
 * @param p - Segmented control props.
 * @returns The declared options or an empty list.
 */
const opts = (p: SCProps) => p.options ?? [];
/**
 * Resolve the currently selected option value.
 *
 * @param s - Current control state.
 * @param p - Segmented control props.
 * @returns The selected value.
 */
const selectedOf = (s: SCState, p: SCProps) => p.value ?? s.value;
/**
 * Return the indexes of enabled options.
 *
 * @param p - Segmented control props.
 * @returns Enabled option indexes.
 */
const enabled = (p: SCProps) => opts(p).flatMap((o, i) => (o.disabled ? [] : [i]));
/**
 * Move the focus by one enabled option.
 *
 * @param s - Current control state.
 * @param p - Segmented control props.
 * @param by - Direction to move, 1 or -1.
 * @returns The select action or null when no option can be selected.
 */
function stepFrom(s: SCState, p: SCProps, by: 1 | -1): SCAction | null {
  if (p.disabled) return null;
  const e = enabled(p);
  if (e.length === 0) return null;
  const at = e.indexOf(s.focus);
  const next = at < 0 ? e[0]! : e[(at + by + e.length) % e.length]!;
  return { type: 'select', index: next };
}

/**
 * One entry per option: its label and the item attributes (radio semantics, roving tabindex).
 *
 * @param s - Current control state.
 * @param p - Segmented control props.
 * @returns The option entries with their attributes.
 */
export function items(s: SCState, p: SCProps): { value: string; label: string; icon: string | null; attrs: Attrs }[] {
  const sel = selectedOf(s, p);
  const hasSel = opts(p).some((o) => o.value === sel && !o.disabled);
  const tab = hasSel ? opts(p).findIndex((o) => o.value === sel) : (enabled(p)[0] ?? -1);
  return opts(p).map((o, i) => ({
    value: o.value, label: o.label, icon: o.icon ?? null,
    attrs: {
      role: 'radio', 'aria-checked': o.value === sel ? 'true' : 'false',
      tabindex: p.disabled || o.disabled || i !== tab ? '-1' : '0',
      'aria-disabled': p.disabled || o.disabled ? 'true' : undefined,
      'data-state': s.active === o.value ? 'active' : o.value === sel ? 'selected' : undefined,
    },
  }));
}

export const core: Core<SCProps, SCState, SCAction> = {
  id: 'segmented-control', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => {
    const value = p.value ?? '';
    const i = opts(p).findIndex((o) => o.value === value);
    return { value, focus: i >= 0 ? i : (enabled(p)[0] ?? 0), form: segForm(p), active: null };
  },
  reduce: (s, a, p) => {
    switch (a.type) {
      case 'select': {
        const o = opts(p)[a.index];
        if (p.disabled || !o || o.disabled) return step(s);
        if (o.value === selectedOf(s, p)) return step({ ...s, focus: a.index });
        return step({ ...s, focus: a.index, value: o.value, active: o.value }, { name: 'onChange', payload: o.value });
      }
      case 'settled': return s.active === null ? step(s) : step({ ...s, active: null });
      case 'measure': { const form = segForm(p); return form === s.form ? step(s) : step({ ...s, form }); }
    }
  },
  states: (s, p) => {
    const out: string[] = [...hostStates(p, STATES)];
    if (opts(p).some((o) => o.value === selectedOf(s, p))) out.push('selected');
    if (p.disabled || opts(p)[s.focus]?.disabled) out.push('disabled');
    if (s.active !== null) out.push('active');
    return [...new Set(out)];
  },
  keyboard: {
    ArrowLeft: (s, p) => stepFrom(s, p, -1),
    ArrowRight: (s, p) => stepFrom(s, p, 1),
    Home: (_s, p) => { const e = enabled(p); return p.disabled || e.length === 0 ? null : { type: 'select', index: e[0]! }; },
    End: (_s, p) => { const e = enabled(p); return p.disabled || e.length === 0 ? null : { type: 'select', index: e.at(-1)! }; },
    Space: (s, p) => (p.disabled || !opts(p)[s.focus] ? null : { type: 'select', index: s.focus }),
  },
  attrs: (s, p) => {
    const sel = selectedOf(s, p);
    const idx = opts(p).findIndex((o) => o.value === sel);
    const out: Record<string, Attrs> = {
      root: { role: s.form === 'strip' ? 'radiogroup' : undefined, 'aria-disabled': p.disabled ? 'true' : undefined, 'data-form': s.form },
    };
    if (s.form === 'strip') out.thumb = { 'aria-hidden': 'true', 'data-index': idx >= 0 ? String(idx) : undefined, hidden: idx >= 0 ? undefined : true };
    else {
      out['narrow-select'] = { 'aria-disabled': p.disabled ? 'true' : undefined };
      // The narrow popup declares listbox and option parts the strip lacks.
      out.list = { role: 'listbox' };
      out['narrow-option'] = { role: 'option' };
    }
    return out;
  },
  persistKeys: () => [],
};
