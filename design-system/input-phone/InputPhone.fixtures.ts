/** Story data for InputPhone; the generated stories read these exports. */
import type { Country } from '../core/_shared/locale/core';

/** Every E.164 the component emitted, in order -- `""` while the number is incomplete or refuted. */
export const emitted: string[] = [];
/** Every country the selector switched to, in order. */
export const countryChanges: string[] = [];
/** Every blur the control announced. */
export const blurs: number[] = [];
/**
 * Record one emitted value in order.
 *
 * @param value - The emitted E.164 or empty string.
 * @returns Nothing.
 */
const record = (value: string) => { emitted.push(value); };
/**
 * Record one country change in order.
 *
 * @param country - The selected country.
 * @returns Nothing.
 */
const recordCountry = (country: Country) => { countryChanges.push(country); };
/**
 * Record one announced blur in order.
 * @returns Nothing.
 */
const recordBlur = () => { blurs.push(blurs.length); };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: 'Mobile number', value: '', defaultCountry: 'US', onChange: record, onCountryChange: recordCountry, onBlur: recordBlur },
  // open/closed/focused are gesture states; default args and the play tell them.
  open: {},
  closed: {},
  focused: {},
  // Shorter than the country accepts: isPossible() is false, so incomplete.
  incomplete: { value: '+5511912', defaultCountry: 'BR' },
  // Complete length, refuted by isValid(): digits there, number not real.
  invalid: { value: '+11617244802', defaultCountry: 'US' },
  error: { error: 'This number is not reachable' },
  // The success message is whole, in its own status part, in the success role.
  success: { success: 'Saved!' },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

/** One row per country, each holding a number that is valid for that country. */
export const countriesArgs: Record<string, Record<string, unknown>> = {
  BR: { value: '+5511912345678', defaultCountry: 'BR', onChange: record, onCountryChange: recordCountry },
  US: { value: '+14155551234', defaultCountry: 'US', onChange: record, onCountryChange: recordCountry },
  CA: { value: '+15062345678', defaultCountry: 'CA', onChange: record, onCountryChange: recordCountry },
  FR: { value: '+33612345678', defaultCountry: 'FR', onChange: record, onCountryChange: recordCountry },
  ES: { value: '+34612345678', defaultCountry: 'ES', onChange: record, onCountryChange: recordCountry },
  AU: { value: '+61412345678', defaultCountry: 'AU', onChange: record, onCountryChange: recordCountry },
};

// countries is a list, not a string: its kinds carry the list; names are Intl's.
const SIX: Array<Country> = ['BR', 'US', 'CA', 'FR', 'ES', 'AU'];
export const stressArgs: Record<string, Record<string, unknown>> = {
  countries: { empty: [], one: ['FR'], many: SIX, 'long-text': SIX, emoji: SIX, diacritics: SIX, rtl: SIX },
};
