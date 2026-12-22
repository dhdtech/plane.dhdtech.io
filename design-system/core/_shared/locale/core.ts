/**
 * Numeric and locale core: country table, locale/country resolution, and Intl-derived helpers.
 */
export type Country = 'BR' | 'US' | 'CA' | 'FR' | 'ES' | 'AU';
export const COUNTRIES: readonly Country[] = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
const TABLE: Readonly<Record<Country, { locale: string; currency: string }>> = {
  BR: { locale: 'pt-BR', currency: 'BRL' }, US: { locale: 'en-US', currency: 'USD' },
  CA: { locale: 'en-CA', currency: 'CAD' }, FR: { locale: 'fr-FR', currency: 'EUR' },
  ES: { locale: 'es-ES', currency: 'EUR' }, AU: { locale: 'en-AU', currency: 'AUD' },
};
export const LOCALES: readonly string[] = COUNTRIES.map((c) => TABLE[c].locale);
export const LOCALE_KEY = 'ui:locale';
export const FALLBACK_LOCALE = 'en-US';

/**
 * Return whether a value is one of the supported country codes.
 *
 * @param v - Value to test.
 * @returns True when the value is a supported country code.
 */
export const isCountry = (v: unknown): v is Country => typeof v === 'string' && (COUNTRIES as readonly string[]).includes(v);
/**
 * Return the default locale for a supported country.
 *
 * @param c - The country code.
 * @returns The country's locale tag.
 */
export const localeOf = (c: Country): string => TABLE[c].locale;
/**
 * Return the default currency for a supported country.
 *
 * @param c - The country code.
 * @returns The country's currency code.
 */
export const currencyOf = (c: Country): string => TABLE[c].currency;

/**
 * Canonicalize an optional locale tag.
 *
 * @param tag - The raw locale tag.
 * @returns The canonical tag, or null when invalid or absent.
 */
function canonical(tag: string | null | undefined): string | null {
  if (!tag) return null;
  try { return Intl.getCanonicalLocales(tag)[0] ?? null; } catch { return null; }
}
/**
 * Derive a supported country from a locale tag.
 *
 * @param locale - The locale tag.
 * @returns The matching country code, or null.
 */
export function countryOfLocale(locale: string | null | undefined): Country | null {
  const tag = canonical(locale);
  if (!tag) return null;
  const region = new Intl.Locale(tag).region;
  return isCountry(region) ? region : null;
}
/**
 * Resolve the active locale from prop, storage and browser candidates.
 *
 * @param i - Candidate locale sources.
 * @returns The resolved canonical locale tag.
 */
export function resolveLocale(i: { prop?: string | null | undefined; stored?: string | null | undefined; browser?: string | null | undefined }): string {
  return canonical(i.prop) ?? canonical(i.stored) ?? canonical(i.browser) ?? FALLBACK_LOCALE;
}
/**
 * Resolve the active country from value, prop, storage and browser candidates.
 *
 * @param i - Candidate country sources.
 * @returns The resolved supported country code.
 */
export function resolveCountry(i: { value?: Country | null; prop?: Country | null; stored?: string | null; browser?: string | null }): Country {
  return (isCountry(i.value) ? i.value : null) ?? (isCountry(i.prop) ? i.prop : null)
    ?? countryOfLocale(i.stored) ?? countryOfLocale(i.browser) ?? 'US';
}
/**
 * Return the localized decimal and grouping separators for a locale.
 *
 * @param locale - The locale tag.
 * @returns The decimal and group separator strings.
 */
export function separators(locale: string): { decimal: string; group: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(11111.1);
  return {
    decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
    group: parts.find((p) => p.type === 'group')?.value ?? ',',
  };
}
/**
 * Return the number of fraction digits a currency uses in a locale.
 *
 * @param currency - The currency code.
 * @param locale - The locale tag.
 * @returns The maximum fraction digit count.
 */
export function currencyDigits(currency: string, locale: string): number {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
}
/**
 * Parse a user-entered localized number with a given precision.
 *
 * @param text - The raw input text.
 * @param locale - The locale tag.
 * @param precision - Allowed decimal digits.
 * @returns The parsed number, or null when it cannot be read.
 */
export function parseLocalizedNumber(text: string, locale: string, precision: number): number | null {
  const { decimal, group } = separators(locale);
  const negative = /^[\s  ]*[-−(]/.test(text) || /[-−)][\s  ]*$/.test(text);
  // Rule 3: an undeclared separator used once with <= precision digits is decimal.
  const other = decimal === ',' ? '.' : ',';
  const bare = text.replace(/[^\d.,]/g, '');
  const lone = !bare.includes(decimal) && bare.split(other).length === 2 ? bare.split(other)[1]! : null;
  if (lone !== null && lone.length > 0 && lone.length <= precision) text = text.replace(other, decimal);
  let t = text.split(group).join('');
  if (group === ' ' || group === ' ') t = t.replace(/[\s  ]/g, '');
  t = t.replace(/[^\d.,]/g, '');
  const at = t.lastIndexOf(decimal);
  const intPart = (at < 0 ? t : t.slice(0, at)).replace(/[^\d]/g, '');
  const frac = at < 0 ? '' : t.slice(at + 1).replace(/[^\d]/g, '');
  if (!intPart && !frac) return null;
  const n = Number(`${intPart || '0'}.${frac || '0'}`);
  if (!Number.isFinite(n)) return null;
  const f = 10 ** precision;
  const rounded = Math.round(n * f) / f;
  return negative ? -rounded : rounded;
}
/**
 * Format a number with a fixed decimal precision for a locale.
 *
 * @param v - The number to format.
 * @param locale - The locale tag.
 * @param precision - Fraction digit count.
 * @returns The formatted number string.
 */
export const formatNumber = (v: number, locale: string, precision: number): string =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: precision, maximumFractionDigits: precision }).format(v);
/**
 * Format an amount as currency for a locale.
 *
 * @param v - The amount to format.
 * @param locale - The locale tag.
 * @param currency - The currency code.
 * @param precision - Optional fraction digit override.
 * @returns The formatted money string.
 */
export const formatMoney = (v: number, locale: string, currency: string, precision?: number): string =>
  new Intl.NumberFormat(locale, { style: 'currency', currency,
    ...(precision === undefined ? {} : { minimumFractionDigits: precision, maximumFractionDigits: precision }) }).format(v);
/**
 * Format a numeric percentage for a locale.
 *
 * @param v - The percentage value.
 * @param locale - The locale tag.
 * @param precision - Fraction digit count.
 * @returns The formatted percent string.
 */
export const formatPercent = (v: number, locale: string, precision: number): string =>
  new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: precision, maximumFractionDigits: precision }).format(v / 100);
/**
 * Return the date part order used by a locale.
 *
 * @param locale - The locale tag.
 * @returns The date order code.
 */
export function dateOrder(locale: string): 'dmy' | 'mdy' | 'ymd' {
  const order = new Intl.DateTimeFormat(locale, { timeZone: 'UTC' }).formatToParts(Date.UTC(2001, 10, 22))
    .filter((p) => p.type === 'day' || p.type === 'month' || p.type === 'year').map((p) => p.type[0]).join('');
  return order === 'mdy' || order === 'ymd' ? order : 'dmy';
}
const WEEK_START: Readonly<Record<Country, number>> = { BR: 0, US: 0, CA: 0, FR: 1, ES: 1, AU: 1 };
/**
 * Return the first day of week for a locale (0 = Sunday).
 *
 * @param locale - The locale tag.
 * @returns The zero-based first weekday index.
 */
export function firstDayOfWeek(locale: string): number {
  const loc = new Intl.Locale(canonical(locale) ?? FALLBACK_LOCALE) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  const info = loc.getWeekInfo?.() ?? loc.weekInfo;
  if (info) return info.firstDay % 7;               // Intl: 1 = Monday … 7 = Sunday
  const c = countryOfLocale(locale);
  return c ? WEEK_START[c] : 0;
}
