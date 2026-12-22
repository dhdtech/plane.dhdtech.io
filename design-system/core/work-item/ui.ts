/** Shared styling and safe-value helpers for the work-item domain components. */

export const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

export const TOUCH = `inline-flex min-h-[var(--component-field-height)] min-w-[var(--component-field-height)] items-center justify-center gap-2 rounded-sm ${FOCUS}`;

export const SURFACE =
  'rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised text-text-body';

/** Join defined class names. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Join state tokens, omitting empty values. */
export function joinStates(...states: Array<string | false | null | undefined>): string | undefined {
  const active = states.filter((s): s is string => Boolean(s));
  return active.length ? active.join(' ') : undefined;
}

/** Allow only the safe link protocols. */
export function safeHref(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return null;
}

/** True when the string is an absolute safe URL. */
export function isSafeUrl(url: string | null | undefined): boolean {
  return safeHref(url) !== null;
}

/** Format a byte count in the active locale. */
export function formatBytes(bytes: number, locale?: string): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)} ${units[unit]}`;
}

/** Format an ISO timestamp in the active locale. */
export function formatDateTime(iso: string | null | undefined, locale?: string): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return iso;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
}

/** Lower-case tokens for an enum-ish value. */
export function asText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : String(value);
}
