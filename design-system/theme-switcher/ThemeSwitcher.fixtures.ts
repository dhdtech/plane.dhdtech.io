/**
 * Story data for ThemeSwitcher: argument maps consumed by the generated stories.
 */

/** The event payload the plays read back: `onChange` carries the chosen mode. */
export const calls: Array<string> = [];
/**
 * Record a chosen mode so plays can assert on the callback payload.
 *
 * @param value - The chosen mode.
 */
export const onChange = (value: string): void => {
  calls.push(value);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // `value` is the only prop that sets a mode; resting frames leave storage as-is.
  default: { variant: 'compact', onChange },
  selected: { value: 'dark' },
  // `active` is pointer-held with no prop driver; told entirely by its play.
  active: {},
  // The `variant` axis generated stories skip; each frame is in .more.stories.
  menu: { variant: 'menu', onChange },
  inline: { variant: 'inline', onChange },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
