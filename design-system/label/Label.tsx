/** Accessible Label component with required marker and text-case options. */
import { forwardRef, type LabelHTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

/** The case the label's own word is painted in. `preserve` -- the default -- is the caller's text
 *  exactly as written; `uppercase` is a PAINT decision, so the DOM text and the accessible name this
 *  element contributes stay in the caller's casing and only the glyphs change. */
export type LabelTextCase = 'preserve' | 'uppercase';

/** What the `required` marker is drawn as. `word` -- the default -- is the message catalogue's own
 *  word beside the label; `symbol` is the bare `*` the field cluster draws. Both mark, neither names:
 *  the marker is decoration and the control's own `required` stays the source of truth. */
export type LabelMarker = 'word' | 'symbol';

/** The shared label row: the label on one row, its control on the next. `required` only marks it --
 *  the associated control's own `required` prop stays the source of truth. */
export interface LabelProps extends Omit<LabelHTMLAttributes<HTMLLabelElement>, 'children'> {
  required?: boolean;
  for?: string;
  /** Which glyph marks a required row: the catalogue's word (the default), or the field cluster's
   *  `*`. A caller choosing `symbol` is not opting out of `required` -- only of the word. */
  marker?: LabelMarker;
  /** `bare` yields the DOM to the caller: no `truncate` wrapper around the children, no `indicator`
   *  slot, no row frame — the caller's own `className` is the whole look. A caller whose children are
   *  flex items of their own (a header beside an editor, a two-line clamp) adopts the semantics this
   *  way; without it every child is collapsed into one `truncate` span. */
  bare?: boolean;
  /** A paint decision, never a content one: `uppercase` puts `text-transform` on the row, which the
   *  text span and the required marker both inherit. The DOM text, the `title`, and therefore the
   *  control's accessible name keep the caller's own casing -- assistive tech reads "E-mail", and only
   *  the glyphs read "E-MAIL". */
  textCase?: LabelTextCase;
  children?: ReactNode;
}

/** The composed case: the caller (an input) declares this element as its own `label` part, so the
 *  node keeps both hooks and the inner text span must not claim the part a second time. */
type LabelRest = LabelHTMLAttributes<HTMLLabelElement> & { for?: string; 'data-part'?: string };

/** Resolves the label's for attribute from either prop spelling.
 *  @param r - label attribution attributes.
 *  @returns The target control id, when set.
 */
const BOUND = (r: LabelRest): string | undefined => r.for ?? r.htmlFor;

// No w-full: it outranked sr-only; use caption role tokens for weight and tracking.
const ROOT = 'group flex min-w-0 items-center gap-1 text-caption [font-weight:var(--type-caption-weight)] [letter-spacing:var(--type-caption-letter-spacing)] text-text-body ds-suspends';

// uppercase sits on the root so the word and marker inherit; preserve adds no class.
const CASE: Record<LabelTextCase, string | undefined> = { preserve: undefined, uppercase: 'uppercase' };

// Markers keep their existing classes: word uses nowrap, symbol uses font-semibold.
const MARKER: Record<LabelMarker, { glyph: (word: string) => string; className: string }> = {
  word: { glyph: (word) => word, className: 'shrink-0 whitespace-nowrap text-error' },
  symbol: { glyph: () => '*', className: 'shrink-0 font-semibold text-error' },
};

export const Label = forwardRef<HTMLLabelElement, LabelProps>(function Label(
  { required = false, marker = 'word', bare = false, textCase = 'preserve', children, className, ...rest },
  ref,
) {
  const t = translatorFor('label');
  // `for` arrives under its HTML name from a core's attrs; React only binds `htmlFor`.
  const all = rest as LabelRest;
  const bound = BOUND(all);
  const { for: _for, htmlFor: _htmlFor, 'data-part': declared, ...attrs } = all;
  const composed = declared !== undefined;
  return (
    <label
      {...attrs}
      ref={ref}
      htmlFor={bound}
      data-ui="label"
      data-part={declared ?? 'root'}
      data-case={textCase}
      className={(bare ? [CASE[textCase], className] : [ROOT, CASE[textCase], className]).filter(Boolean).join(' ')}
    >
      {bare ? (
        children
      ) : (
        <>
          {/* One line with ellipsis; the required mark sits outside this span. */}
          <span
            {...(composed ? {} : { 'data-part': 'label' })}
            className="min-w-0 truncate"
            title={typeof children === 'string' ? children : undefined}
          >
            {children}
          </span>
          {/* The slot is always present; textContent counts hidden marker words. */}
          {/* The marker is aria-hidden in both forms; the control carries required. */}
          <span
            // A composed label yields the indicator slot to its control.
            {...(composed ? {} : { 'data-part': 'indicator' })}
            data-marker={marker}
            hidden={!required}
            aria-hidden="true"
            // No ds-field-breathe: its opacity pulse fails 4.5:1; keep solid ink.
            className={MARKER[marker].className}
          >
            {required ? MARKER[marker].glyph(t('required')) : null}
          </span>
        </>
      )}
    </label>
  );
});
