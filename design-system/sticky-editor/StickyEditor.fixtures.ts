/** Story data for StickyEditor. */
import { STICKY_PALETTE } from '../editor-shell/model';

const base = {
  defaultValue: 'Remember to **ship** the release.',
  color: STICKY_PALETTE[0] ?? 'var(--component-sticky-color-1)',
  editing: true,
  collapsed: false,
  saving: false,
  saved: false,
  error: null,
  readOnly: false,
  autosaveDelay: 600,
  ariaLabel: 'Sticky note',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  editing: { ...base, editing: true },
  collapsed: { ...base, collapsed: true },
  saving: { ...base, saving: true },
  saved: { ...base, saved: true },
  error: { ...base, error: 'Could not save the sticky.' },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, defaultValue: 'A sticky note with a longer text that wraps inside the compact sticky surface. '.repeat(4) },
  emoji: { ...base, defaultValue: 'Ship :rocket:' },
  diacritics: { ...base, defaultValue: 'Ação concluída' },
};

export const apiBase = '/api';
