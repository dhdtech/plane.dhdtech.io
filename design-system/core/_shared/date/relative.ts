/**
 * A duration as text, and an instant as text, shared by every component
 * that reads a commitment so two cannot spell "2 hr. 30 min" differently.
 */

const HOUR_MS = 3_600_000;

/** The reader's locale, resolved the way the rest of the library resolves it: browser, then en-US. The
 *  guard is on the global itself -- a frame can carry `window` and not `navigator`, and reading a
 *  property off the missing one throws inside render.
 * @returns The resolved locale identifier.
 */
export const viewLocale = (): string =>
  typeof navigator === 'undefined' || !navigator.language ? 'en-US' : navigator.language;

/**
 * The unit's own word without the direction. `formatToParts` puts the number in an `integer` part and the
 * unit in the LITERAL that trails it -- for `style: 'narrow'`, `formatToParts(5, 'hour')` returns
 * `[{type:'literal',value:'in '},{type:'integer',value:'5'},{type:'literal',value:'h'}]`, and the
 * `integer` part's own `unit:'hour'` property is NOT a `type`. A filter on `type === 'integer' ||
 * type === 'unit'` therefore keeps the number and throws the unit away, and the duration reads "5".
 * Everything from the number on is kept here; only the LEADING literal -- the "in "/" ago" this function
 * exists to drop -- goes. Every caller hands in a magnitude, never a sign, so the direction is always
 * the first part. Exported because §51's indicator reads the same unit and must not spell it differently
 * (there are 86 400 000 ms in a day and two implementations of one unit eventually disagree).
 * @param locale - Locale identifier for formatting.
 * @param value - Magnitude to format.
 * @param part - Relative time unit to format.
 * @returns The formatted magnitude with the unit, without direction.
 */
export function unit(locale: string, value: number, part: Intl.RelativeTimeFormatUnit): string {
  const parts = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'narrow' }).formatToParts(value, part);
  const from = parts[0]?.type === 'literal' ? 1 : 0;
  return parts.slice(from).map((p) => p.value).join('').trim();
}

/** Magnitude as the two largest non-zero units, so it holds one line at 320 without being ellipsised.
 * @param locale - Locale identifier for formatting.
 * @param ms - Duration in milliseconds.
 * @returns The formatted duration string.
 */
export function relativeDuration(locale: string, ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const days = Math.floor(total / (24 * HOUR_MS));
  const hours = Math.floor((total % (24 * HOUR_MS)) / HOUR_MS);
  const minutes = Math.floor((total % HOUR_MS) / 60_000);
  const parts: string[] = [];
  if (days > 0) parts.push(unit(locale, days, 'day'));
  if (hours > 0) parts.push(unit(locale, hours, 'hour'));
  if (parts.length < 2 && minutes > 0) parts.push(unit(locale, minutes, 'minute'));
  if (parts.length === 0) parts.push(unit(locale, 0, 'minute'));
  return parts.join(' ');
}

/** One locale-formatted instant -- what the accessible name carries where the countdown cannot.
 * @param locale - Locale identifier for formatting.
 * @param ms - Instant in milliseconds since the epoch.
 * @returns The formatted date and time string.
 */
export const formatInstant = (locale: string, ms: number): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
