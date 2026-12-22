/**
 * Story data for Avatar; the generated stories read these exports and nothing else.
 *
 * The component forks on `src`: no src renders the initials derived from `name`,
 * pending renders the skeleton, and failed renders the `fallback`. Each side
 * renders a different frame, so none is a second name for another.
 */

/** A well-formed data URL whose bytes are not an image, so the decode fails with no HTTP round trip. */
const BROKEN_SRC = 'data:image/png;base64,AAAA';

// fallback is omitted from stateArgs (no state carrier); exercised via stressArgs.
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { name: 'Ada Lovelace', status: 'online' },
  'loading': { loading: true, status: null },
  'error': { src: BROKEN_SRC },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
};

/** One fixture per declared presence value (§31's status enum): every value renders, so its badge
 *  mapping is verifiable and a mistyped value can no longer fall through to the neutral circle. */
export const statusArgs: Record<string, Record<string, unknown>> = {
  online: { name: 'Ada Lovelace', status: 'online' },
  active: { name: 'Ada Lovelace', status: 'active' },
  away: { name: 'Ada Lovelace', status: 'away' },
  idle: { name: 'Ada Lovelace', status: 'idle' },
  busy: { name: 'Ada Lovelace', status: 'busy' },
  offline: { name: 'Ada Lovelace', status: 'offline' },
  inactive: { name: 'Ada Lovelace', status: 'inactive' },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** `name` and `fallback` declare stress: long text, emoji, diacritics and RTL all reach the initials. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { name: 'Alexandrina Victoria von Wettin und Sachsen-Coburg-Gotha' },
  'emoji': { name: '🧑🏽‍🚀 Astronaut' },
  'diacritics': { name: 'José Çedilha Öztürk' },
  'rtl': { name: 'محمد عبد الرحمن' },
  'fallback-long-text': { name: 'Ada Lovelace', fallback: 'Sem imagem' },
  'fallback-emoji': { name: 'Ada Lovelace', fallback: '🚀' },
  'fallback-diacritics': { name: 'Ada Lovelace', fallback: 'Ação' },
};

export { BROKEN_SRC };

/** PRIM-05 shape, tooltip and numeric pixel size samples. */
export const shapeArgs: Record<string, Record<string, unknown>> = {
  circle: { name: 'Ada Lovelace', shape: 'circle' },
  square: { name: 'Ada Lovelace', shape: 'square' },
};
export const pixelArgs: Record<string, Record<string, unknown>> = {
  px24: { name: 'Ada Lovelace', size: 24 },
  px32: { name: 'Ada Lovelace', size: 32 },
  px48: { name: 'Ada Lovelace', size: 48 },
  px64: { name: 'Ada Lovelace', size: 64 },
};
export const tooltipArgs: Record<string, Record<string, unknown>> = {
  tooltip: { name: 'Ada Lovelace', shape: 'square', tooltip: true },
};
