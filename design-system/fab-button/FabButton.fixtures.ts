/**
 * Story data for FabButton, consumed by the generated stories.
 */
import { createElement } from 'react';
import { Plus } from 'lucide-react';
import type { MenuItem } from '../types';

/**
 * Render the decorative glyph icon element.
 *
 * @param key - Element key.
 * @returns Plus icon element.
 */
const glyph = (key: string) => createElement(Plus, { key, 'aria-hidden': true });

/** The extended label: one line, in full -- never wrapped, broken mid-word or ellipsised (§4). */
export const LABEL = 'New work item';

/**
 * Build one menu item fixture.
 *
 * @param id - Item id.
 * @param label - Item label.
 * @returns The menu item.
 */
const action = (id: string, label: string): MenuItem => ({ id, label, disabled: false, separator: false, submenu: [] });

/** The phone form is ONE FAB whose secondaries live behind it, never a fan of fixed buttons (§4). */
export const ACTIONS: Array<MenuItem> = [action('template', 'From template'), action('duplicate', 'Duplicate'), action('import', 'Import work items')];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { label: LABEL, shape: 'extended', actions: ACTIONS, children: glyph('plus') },
  // active is the pointer-held state, told entirely by its play, no prop driver.
  active: {},
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // Declared effects with no story yet: shape, iconOnly and position against extended.
  shape: { with: { shape: 'default' }, without: { shape: 'extended' } },
  iconOnly: { with: { iconOnly: true }, without: { iconOnly: false } },
  position: { with: { position: 'bottom-right' }, without: { position: 'static' } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

/**
 * The non-string prop that declares stress: `actions` is an ARRAY, so a string cannot stand in for it.
 * Each kind is a complete value for the prop, keyed by the kind the contract declares.
 */
export const stressArgs: Record<string, Record<string, unknown>> = {
  actions: {
    empty: [],
    one: [action('template', 'From template')],
    many: [action('a', 'From template'), action('b', 'Duplicate'), action('c', 'Import'), action('d', 'Archive'), action('e', 'Share')],
    'long-text': [action('long', 'Create a record from a saved template and open it straight away')],
    emoji: [action('emoji', '✅ Import')],
    diacritics: [action('diacritics', 'Criar a partir de ação')],
    rtl: [action('rtl', 'إنشاء سجل')],
  },
};
