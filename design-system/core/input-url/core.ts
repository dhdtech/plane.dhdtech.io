/** Headless core for the URL input: validates absolute URLs and completes bare hosts. */
import { CONTRACT_VERSION, type Core, type Host } from '../_kit/core';
import { controlAttrs, fieldAttrs, fieldInit, fieldReduce, fieldStates, type FieldAction, type FieldCodec, type FieldProps, type FieldState } from '../_shared/field/core';
import { translatorFor } from '../../messages';

const MESSAGES = { required: 'This field is required', saved: 'Saved!', invalid: 'Enter a valid URL' } as const;
// Validation messages render through the translator; MESSAGES holds the defaults.
const t = translatorFor('input-url');

export interface IUProps extends FieldProps, Host { value?: string | null }
/** An absolute URL: a scheme and a DOTTED host. The dot is what a host carries and what the field's own
 *  completion requires (`hostLike` below), so a bare word the field prefixed to `https://example` is
 *  refused instead of approved. (No `URL` global: core.ts compiles without the DOM lib.)
 *
 * @param text - The candidate URL to validate.
 * @returns True when the text is a valid absolute URL.
 */
export function validateUrl(text: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\/(?:(?:[a-z0-9-]+\.)+[a-z0-9-]+|\[[0-9a-f:]+\])(?::\d+)?(?:[/?#]\S*)?$/i.test(text);
}
/** A scheme-less value the field will complete: a host with a dotted domain, an optional path. */
const hostLike = /^[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[:/?#]\S*)?$/i;

/**
 * What the reader typed, read as an absolute URL: the validator completes a bare domain with `https://`
 * rather than shouting at it, which is the same completion the field's own prefix affix shows.
 *
 * @param text - The typed value to normalise.
 * @returns The absolute URL, or null when the value is not URL-like.
 */
export function normaliseUrl(text: string): string | null {
  if (validateUrl(text)) return text;
  return hostLike.test(text) ? `https://${text}` : null;
}
const url: FieldCodec<string> = {
  parse: (text) => text.trim(),
  format: (value) => value ?? '',
  validate: (value) => (value === '' || normaliseUrl(value) !== null ? null : t('invalid')),
};
// The grey completion affix parts are render-only; the core exposes none.
export const core: Core<IUProps, FieldState<string>, FieldAction<string>> = {
  id: 'input-url', contractVersion: CONTRACT_VERSION, messages: MESSAGES,
  init: (p) => fieldInit(p.value ?? '', url),
  reduce: (s, a, p) => {
    const r = fieldReduce(s, a, p, url, t('required'));
    // Emit the absolute URL to the page while the field keeps the typed text.
    return { ...r, emit: r.emit.map((e) => (e.name === 'onChange' && typeof e.payload === 'string'
      ? { ...e, payload: normaliseUrl(e.payload) ?? e.payload }
      : e)) };
  },
  states: fieldStates, keyboard: {},
  attrs: (s, p, env) => ({ ...fieldAttrs(s, p, env, controlAttrs('input-url')), affix: { 'aria-hidden': 'true' } }),
  persistKeys: () => [],
};
