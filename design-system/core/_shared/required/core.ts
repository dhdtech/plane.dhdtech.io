/**
 * Required / message core: when a field validates and which message its helper part shows.
 */
export type Tone = 'helper' | 'success' | 'error';
export interface Touch { touched: boolean; submitted: boolean }

/**
 * Reports whether a value is empty for required validation.
 *
 * @param value - The value to check.
 * @returns True when the value counts as empty.
 */
export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.every((v) => isEmpty(v));
  return false;
}
/**
 * Reports whether a field should validate given its touch state.
 *
 * @param t - Touched and submitted flags.
 * @returns True when the field may validate.
 */
export const shouldValidate = (t: Touch): boolean => t.touched || t.submitted;
/**
 * Returns the required error message for an empty, validated field.
 *
 * @param required - Whether the field is required.
 * @param value - The current field value.
 * @param t - Touched and submitted flags.
 * @param message - The message to show when required and empty.
 * @returns The message or null.
 */
export const requiredError = (required: boolean, value: unknown, t: Touch, message: string): string | null =>
  required && shouldValidate(t) && isEmpty(value) ? message : null;
// Under exactOptionalPropertyTypes, optional props arrive as T | null | undefined.
/**
 * Picks the single helper line a field shows, in error, validation, success, helper order.
 *
 * @param i - The field's message props.
 * @returns The tone and text of the first present message, or null.
 */
export function helperLine(i: { error?: string | null | undefined; validation?: string | null | undefined; success?: string | null | undefined; helper?: string | null | undefined }):
  { tone: Tone; text: string } | null {
  if (i.error) return { tone: 'error', text: i.error };
  if (i.validation) return { tone: 'error', text: i.validation };
  if (i.success) return { tone: 'success', text: i.success };
  if (i.helper) return { tone: 'helper', text: i.helper };
  return null;
}
/**
 * Reports whether the field carries an error or validation message.
 *
 * @param i - The field's message props.
 * @returns True when an error or validation message is present.
 */
export const isInvalid = (i: { error?: string | null | undefined; validation?: string | null | undefined }): boolean => Boolean(i.error || i.validation);
