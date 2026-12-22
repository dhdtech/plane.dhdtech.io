/** Story data for TransferList read by the generated stories. */
import type { TransferItem } from '../types';

/** The last payload `onChange` carried. Reset on every move so a play asserts the frame it just caused. */
export const moves: string[][] = [];
/**
 * Records the last assigned ids.
 * @param assignedIds - the assigned item ids.
 * @returns Nothing.
 */
export const recordMove = (assignedIds: string[]) => {
  moves.length = 0;
  moves.push(assignedIds);
};

export const AVAILABLE: TransferItem[] = [
  { id: 'a1', label: 'Ana Ribeiro' },
  { id: 'a2', label: 'Bruno Sá — platform' },
  { id: 'a3', label: 'Chloé Dubois' },
  { id: 'a4', label: 'Dmitri Volkov' },
  { id: 'a5', label: 'Elena Fischer' },
];

export const ASSIGNED: TransferItem[] = [
  { id: 'b1', label: 'Farid Haddad' },
  { id: 'b2', label: 'Grace Okonkwo' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Declared effect: five available items and two assigned items.
  default: { available: AVAILABLE, assigned: ASSIGNED, onChange: recordMove },
  // `selected` and `checked` have no prop driver; their plays tell them.
  selected: {},
  checked: {},
  disabled: { disabled: true },
  empty: { available: [], assigned: [] },
  // `phone`: stacked list with per-row toggle and Available/Assigned filter.
  phone: { available: AVAILABLE, assigned: ASSIGNED, phone: true, onChange: recordMove },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
