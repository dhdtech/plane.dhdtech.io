/** Story data for IconButton: state args, optional args, country args and stress args. */
import { createElement } from 'react';
import { Copy } from 'lucide-react';

/**
 * The glyph is a child: the `icon` part is composition, never a declared prop.
 *
 * @param key - The React key for the glyph.
 * @returns The glyph element.
 */
const glyph = (key: string) => createElement(Copy, { key, 'aria-hidden': true });

/** The accessible name. An icon-only control has no visible text to name it (§3). */
export const LABEL = 'Copy';

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: LABEL, children: glyph('copy') },
  loading: { loading: true },
  disabled: { disabled: true },
  // active is the pointer-held state with no prop driver: the play tells it.
  active: {},
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
