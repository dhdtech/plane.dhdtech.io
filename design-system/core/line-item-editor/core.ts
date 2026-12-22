/** Line item editor core: line arithmetic, editing and save state machine. */
import { CONTRACT_VERSION, hostStates, step, storageKey, type Attrs, type Core, type Env, type Host } from '../_kit/core';
import { currencyDigits, formatNumber, parseLocalizedNumber } from '../_shared/locale/core';

const MESSAGES = { draft: 'Draft', unsaved: 'Unsaved', saved: 'Saved', quantity: 'Quantity', unitPrice: 'Unit price', amount: 'Amount', subtotal: 'Subtotal', tax: 'Tax', total: 'Total', addLine: 'Add line', save: 'Save', empty: 'No lines' } as const;

/** The CurrencyAmount fields the arithmetic reads; baseAmount / rate are the server's and pass through untouched. */
export interface Money { amount: number; currency: string }
/** One contract `items` element. `amount` is output: the core recomputes it as quantity x unitPrice. */
export interface Line { id: string; description: string; quantity: number; unitPrice: Money; amount?: Money }
export type Totals =
  | { ok: true; currency: string; lines: { id: string; amount: number }[]; subtotal: number; tax: number; total: number }
  | { ok: false; reason: 'mixed-currency' | 'empty' };

/**
 * Integer minor units throughout; tax rounds half-up once, on the subtotal. Two currencies are never added.
 * @param lines - Line items to total.
 * @param taxRate - Tax rate applied to the subtotal.
 * @param locale - Locale resolving currency minor digits.
 * @returns Totals or a failure reason.
 */
export function totals(lines: readonly Line[], taxRate: number, locale: string): Totals {
  const first = lines[0];
  if (!first) return { ok: false, reason: 'empty' };
  const currency = first.unitPrice.currency;
  if (lines.some((l) => l.unitPrice.currency !== currency)) return { ok: false, reason: 'mixed-currency' };
  const f = 10 ** currencyDigits(currency, locale);
  const minor = lines.map((l) => ({ id: l.id, m: Math.round(l.quantity * Math.round(l.unitPrice.amount * f)) }));
  const sub = minor.reduce((a, l) => a + l.m, 0);
  const tax = Math.round(sub * taxRate);
  return { ok: true, currency, lines: minor.map((l) => ({ id: l.id, amount: l.m / f })), subtotal: sub / f, tax: tax / f, total: (sub + tax) / f };
}

export type Field = 'quantity' | 'unitPrice';
export interface LIProps extends Host {
  id: string; items: readonly Line[]; taxRate: number | null; mode: 'order' | 'invoice' | 'quote' | 'claim';
  readOnly: boolean; disabled: boolean; locale: string; error: string | null;
}
/** `pending`: the text typed into the focused field, applied on Enter. `saving` from submit until `saved`/`failed`. */
export interface LIState { lines: Line[]; saved: Line[]; focus: { id: string; field: Field } | null; pending: string | null; saving: boolean; committed: boolean }
export type LIAction =
  | { type: 'focus'; id: string; field: Field } | { type: 'type'; text: string } | { type: 'commitField' } | { type: 'step'; by: 1 | -1 }
  | { type: 'edit'; id: string; patch: Partial<Pick<Line, 'description' | 'quantity' | 'unitPrice'>> }
  | { type: 'add'; line: Line } | { type: 'remove'; id: string }
  | { type: 'submit' } | { type: 'saved' } | { type: 'failed' };

const DECLARED = ['draft', 'dirty', 'saving', 'committed', 'invalid', 'empty', 'error', 'loading', 'read-only', 'disabled'] as const;
/** Quantities keep up to 3 decimals (hours, kilograms); unit prices keep the currency's minor digits. */
const QUANTITY_DIGITS = 3;
/**
 * Storage key for this editor's draft.
 * @param p - Editor props carrying the id.
 * @returns Storage key string.
 */
const key = (p: LIProps) => storageKey('ui:line-item-editor:draft:<id>', p.id);
/**
 * Whether the editor is read-only or disabled.
 * @param p - Editor props.
 * @returns True when edits are locked.
 */
const locked = (p: LIProps) => p.readOnly || p.disabled;
/**
 * Whether two line lists are identical field by field.
 * @param a - First line list.
 * @param b - Second line list.
 * @returns True when both lists match.
 */
const same = (a: readonly Line[], b: readonly Line[]) =>
  a.length === b.length && a.every((l, i) => { const o = b[i]; return !!o && o.id === l.id && o.description === l.description && o.quantity === l.quantity && o.unitPrice.amount === l.unitPrice.amount && o.unitPrice.currency === l.unitPrice.currency; });
/**
 * Whether the lines contain a negative quantity or an invalid total.
 * @param lines - Line items to check.
 * @param p - Editor props.
 * @returns True when the lines are invalid.
 */
export const invalid = (lines: readonly Line[], p: LIProps): boolean =>
  lines.some((l) => l.quantity < 0) || (lines.length > 0 && !totalsOf(lines, p).ok);
/**
 * Totals for the lines using the editor's tax rate.
 * @param lines - Line items to total.
 * @param p - Editor props.
 * @returns Totals or a failure reason.
 */
const totalsOf = (lines: readonly Line[], p: LIProps) => totals(lines, p.taxRate ?? 0, p.locale);
/**
 * The lines with every row's amount recomputed — the onLinesChange payload.
 * @param lines - Line items to price.
 * @param p - Editor props.
 * @returns Lines with recomputed amounts.
 */
export function priced(lines: readonly Line[], p: LIProps): Line[] {
  const f = (l: Line) => 10 ** currencyDigits(l.unitPrice.currency, p.locale);
  return lines.map((l) => ({ ...l, amount: { ...l.unitPrice, amount: Math.round(l.quantity * Math.round(l.unitPrice.amount * f(l))) / f(l) } }));
}
/**
 * Applies new lines and emits the priced lines to the host.
 * @param s - Editor state.
 * @param p - Editor props.
 * @param lines - Updated line items.
 * @returns Next step with priced lines emitted.
 */
function change(s: LIState, p: LIProps, lines: Line[]) {
  return step({ ...s, lines, pending: null, committed: false }, { name: 'onLinesChange', payload: priced(lines, p) });
}
/**
 * Patches one unlocked line when the editor is editable.
 * @param s - Editor state.
 * @param p - Editor props.
 * @param id - Line id to patch.
 * @param patch - Fields to apply.
 * @returns Next step with the patched line.
 */
function patchLine(s: LIState, p: LIProps, id: string, patch: Partial<Line>) {
  if (locked(p) || s.saving || !s.lines.some((l) => l.id === id)) return step(s);
  return change(s, p, s.lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
}
/**
 * One line's numbers as rendered, in `locale`: quantity to 3 decimals at most, prices in the currency's minor digits.
 * @param l - Line item.
 * @param p - Editor props.
 * @returns Formatted quantity, unit price and amount.
 */
export function lineText(l: Line, p: LIProps): { quantity: string; unitPrice: string; amount: string } {
  const d = currencyDigits(l.unitPrice.currency, p.locale);
  const q = new Intl.NumberFormat(p.locale, { maximumFractionDigits: QUANTITY_DIGITS }).format(l.quantity);
  return { quantity: q, unitPrice: formatNumber(l.unitPrice.amount, p.locale, d), amount: formatNumber(priced([l], p)[0]!.amount!.amount, p.locale, d) };
}
/**
 * The numeric value of one editable line field.
 * @param l - Line item.
 * @param field - Editable field name.
 * @returns Current numeric value.
 */
const valueOf = (l: Line, field: Field) => (field === 'quantity' ? l.quantity : l.unitPrice.amount);
/**
 * A line patch setting one editable field to a numeric value.
 * @param l - Line item.
 * @param field - Editable field name.
 * @param v - New numeric value.
 * @returns Partial line patch.
 */
const withValue = (l: Line, field: Field, v: number): Partial<Line> => (field === 'quantity' ? { quantity: v } : { unitPrice: { ...l.unitPrice, amount: v } });

export const core: Core<LIProps, LIState, LIAction> = {
  id: 'line-item-editor', contractVersion: CONTRACT_VERSION,
  messages: MESSAGES,
  init: (p) => ({ lines: [...p.items], saved: [...p.items], focus: null, pending: null, saving: false, committed: false }),
  reduce(s, a, p) {
    switch (a.type) {
      case 'focus': return step(s.lines.some((l) => l.id === a.id) ? { ...s, focus: { id: a.id, field: a.field }, pending: null } : s);
      case 'type': return step(s.focus && !locked(p) ? { ...s, pending: a.text } : s);
      case 'commitField': {
        const line = s.lines.find((l) => l.id === s.focus?.id);
        if (!s.focus || !line || s.pending === null) return step(s);
        const digits = s.focus.field === 'quantity' ? QUANTITY_DIGITS : currencyDigits(line.unitPrice.currency, p.locale);
        const v = parseLocalizedNumber(s.pending, p.locale, digits);
        return v === null ? step({ ...s, pending: null }) : patchLine(s, p, line.id, withValue(line, s.focus.field, v));
      }
      case 'step': {
        const line = s.lines.find((l) => l.id === s.focus?.id);
        if (!s.focus || !line) return step(s);
        return patchLine(s, p, line.id, withValue(line, s.focus.field, Math.max(0, valueOf(line, s.focus.field) + a.by)));
      }
      case 'edit': return patchLine(s, p, a.id, a.patch);
      case 'add': return locked(p) || s.saving || s.lines.some((l) => l.id === a.line.id) ? step(s) : change(s, p, [...s.lines, a.line]);
      case 'remove': return locked(p) || s.saving || !s.lines.some((l) => l.id === a.id) ? step(s) : change(s, p, s.lines.filter((l) => l.id !== a.id));
      case 'submit': {
        const t = totalsOf(s.lines, p);
        if (locked(p) || s.saving || !t.ok || invalid(s.lines, p)) return step(s);
        return step({ ...s, saving: true }, { name: 'onSubmit', payload: { amount: t.total, currency: t.currency } });
      }
      case 'saved': return step(s.saving ? { ...s, saving: false, saved: [...s.lines], committed: true } : s);
      case 'failed': return step(s.saving ? { ...s, saving: false } : s);
    }
  },
  states(s, p) {
    const out = new Set<string>();
    const dirty = !same(s.lines, s.saved);
    if (!s.committed) out.add('draft');
    if (dirty) out.add('dirty');
    if (s.saving) out.add('saving');
    if (s.committed && !dirty) out.add('committed');
    if (invalid(s.lines, p)) out.add('invalid');
    if (!s.lines.length) out.add('empty');
    if (p.error) out.add('error');
    if (p.readOnly) out.add('read-only');
    if (p.disabled) out.add('disabled');
    for (const h of hostStates(p, DECLARED)) out.add(h);
    return [...out];
  },
  keyboard: {
    Enter: (s) => (s.focus && s.pending !== null ? { type: 'commitField' } : null),
    ArrowUp: (s, p) => (s.focus && !locked(p) ? { type: 'step', by: 1 } : null),
    ArrowDown: (s, p) => (s.focus && !locked(p) ? { type: 'step', by: -1 } : null),
  },
  attrs(s, p, env: Env) {
    const st = core.states(s, p);
    const t = totalsOf(s.lines, p);
    const money = (label: string, v: number | null): Attrs => ({ 'aria-label': env.t(label), 'data-amount': v === null ? undefined : String(v), 'data-currency': t.ok ? t.currency : undefined,
      'data-text': v === null || !t.ok ? undefined : formatNumber(v, p.locale, currencyDigits(t.currency, p.locale)) });
    const badge = s.committed && !st.includes('dirty') ? 'saved' : st.includes('dirty') ? 'unsaved' : 'draft';
    return {
      root: { 'data-state': st.join(' '), 'data-mode': p.mode, 'aria-busy': s.saving || st.includes('loading') ? 'true' : undefined, 'aria-disabled': p.disabled ? 'true' : undefined },
      badge: { 'aria-label': env.t(badge) },
      field: { 'aria-readonly': p.readOnly ? 'true' : undefined, 'aria-disabled': p.disabled ? 'true' : undefined, 'aria-label': s.focus ? env.t(s.focus.field) : undefined, 'aria-invalid': st.includes('invalid') ? 'true' : undefined },
      subtotal: money('subtotal', t.ok ? t.subtotal : null),
      ...(p.taxRate !== null ? { tax: money('tax', t.ok ? t.tax : null) } : {}),
      total: money('total', t.ok ? t.total : null),
      ...(p.readOnly ? {} : { control: { 'aria-label': env.t('addLine'), 'aria-disabled': p.disabled || s.saving ? 'true' : undefined } }),
      ...(s.lines.length ? {} : { empty: { 'aria-label': env.t('empty') } }),
      ...(p.error ? { error: { role: 'alert' } } : {}),
      ...(st.includes('loading') ? { skeleton: { 'aria-hidden': 'true' } } : {}),
    };
  },
  persistKeys: (p) => [key(p)],
  persist: {
    save: (s, p) => ({ [key(p)]: s.lines.map(({ id, description, quantity, unitPrice }) => ({ id, description, quantity, unitPrice })) }),
    restore(s, p, stored) {
      const raw = stored[key(p)];
      if (!Array.isArray(raw)) return s;
      const ok = (x: unknown): x is Line => {
        const l = x as Partial<Line> | null;
        return !!l && typeof l.id === 'string' && typeof l.description === 'string' && typeof l.quantity === 'number' && Number.isFinite(l.quantity)
          && !!l.unitPrice && typeof l.unitPrice.amount === 'number' && Number.isFinite(l.unitPrice.amount) && typeof l.unitPrice.currency === 'string';
      };
      return raw.every(ok) ? { ...s, lines: raw } : s;
    },
  },
};
