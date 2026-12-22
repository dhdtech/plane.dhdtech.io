/** Story data for Badge, consumed by the generated stories. */

/**
 * The resting frame is the whole chip: tone, label, count and both interactive affordances. The entry
 * declares the `close` part with its own gestures, so a frame that hides it is a frame whose declared
 * close has no box to aim at -- the close is present here for the same reason it exists at all.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Inbox', tone: 'info', variant: 'subtle', count: 5, selectable: true, dismissible: true },
  // A selectable chip with a real close is nested interactive (axe): no close here.
  'selected': { selectable: true, selected: true, dismissible: false },
  'disabled': { disabled: true },
  // `active` has no prop driver: args are empty, the play sets it.
  'active': {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `count` is the entry's one non-string stressed prop: above the display maximum the badge shows the
 *  `messages` short form and keeps the exact number in its accessible name. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  count: { 'huge-number': 9007199254740991 },
  // Label is never cut, so each kind renders fully: long, emoji, diacritics, RTL.
  label: {
    'long-text': 'Supercalifragilisticexpialidocious',
    emoji: '🚀 Launch',
    diacritics: 'Café Zoë naïve',
    rtl: 'الوسم',
  },
};

/** New PRIM-04 tones and ordered sizes: brand/primary at large size and xs..xl scale. */
export const toneArgs: Record<string, Record<string, unknown>> = {
  brand: { label: 'New', tone: 'brand', variant: 'solid', size: 'lg' },
  primary: { label: 'Active', tone: 'primary', variant: 'solid', size: 'lg' },
};
export const sizeArgs: Record<string, Record<string, unknown>> = {
  xs: { label: 'S', size: 'xs' },
  sm: { label: 'S', size: 'sm' },
  base: { label: 'Base', size: 'base' },
  lg: { label: 'Large', size: 'lg' },
  xl: { label: 'XL', size: 'xl' },
};
