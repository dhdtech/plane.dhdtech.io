/**
 * Story data for Menu; the generated stories read these exports only.
 */
import type { MenuItem } from '../types';

/**
 * Every field of the contract's MenuItem, so no demo row renders `undefined`.
 *
 * @param id - Item id.
 * @param label - Visible label.
 * @param extra - Fields overriding the defaults.
 * @returns The complete menu item.
 */
const row = (id: string, label: string, extra: Partial<MenuItem> = {}): MenuItem => ({
  id,
  label,
  icon: null,
  href: null,
  shortcut: null,
  disabled: false,
  separator: false,
  submenu: [],
  ...extra,
});

const moveSubmenu: Array<MenuItem> = [
  row('move-project', 'To a project', { icon: 'arrow-right' }),
  row('move-archive', 'To the archive', { icon: 'download' }),
];

/** A separator and a disabled row are part of every frame: both are declared states of the panel. */
const demo: Array<MenuItem> = [
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
  row('duplicate', 'Duplicate', { icon: 'copy', shortcut: '⌘D' }),
  { ...row('separator-1', '', { separator: true }) },
  row('move', 'Move to…', { icon: 'arrow-right', submenu: moveSubmenu }),
  row('archive', 'Archive', { icon: 'download', disabled: true }),
  row('delete', 'Delete', { icon: 'trash-2', shortcut: '⌘⌫' }),
];

/** The open frame leads with the row that carries a submenu, so the nested affordance is in it (§13). */
const demoNested: Array<MenuItem> = [
  row('move', 'Move to…', { icon: 'arrow-right', submenu: moveSubmenu }),
  { ...row('separator-1', '', { separator: true }) },
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
  row('duplicate', 'Duplicate', { icon: 'copy', shortcut: '⌘D' }),
];

/** First row disabled: the active index skips it, and a pointer rollover on it is the disabled state. */
const demoDisabled: Array<MenuItem> = [
  row('archive', 'Archive', { icon: 'download', disabled: true }),
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
  row('delete', 'Delete', { icon: 'trash-2', shortcut: '⌘⌫' }),
];

/** Checked rows: the core renders role=menuitemcheckbox and the root carries the selected state. */
const demoSelected: Array<MenuItem> = [
  { ...row('sort-name', 'Sort by name', { icon: 'arrow-up-down' }), checked: true } as MenuItem,
  { ...row('sort-date', 'Sort by date', { icon: 'arrow-up-down' }), checked: false } as MenuItem,
  { ...row('separator-1', '', { separator: true }) },
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
];

/** A long menu, where the rollover highlight is what the active state is for. */
const demoLong: Array<MenuItem> = [
  row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' }),
  row('duplicate', 'Duplicate', { icon: 'copy', shortcut: '⌘D' }),
  row('move', 'Move to…', { icon: 'arrow-right', submenu: moveSubmenu }),
  row('share', 'Share', { icon: 'user' }),
  row('download', 'Download', { icon: 'download' }),
  row('upload', 'Upload a new version', { icon: 'upload' }),
  { ...row('separator-1', '', { separator: true }) },
  row('archive', 'Archive', { icon: 'download', disabled: true }),
  row('delete', 'Delete', { icon: 'trash-2', shortcut: '⌘⌫' }),
  row('history', 'Version history', { icon: 'clock', shortcut: '⌘Y' }),
];

/**
 * The resting frame is the OPEN one: the Default frame is what the L4 probe acts on (its items, its back
 * control and its trigger are all declared with gestures), so the panel, the rows and the trigger are in it.
 */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { items: demo, open: true },
  'open': { items: demoNested, open: true },
  'closed': { items: demo, open: false },
  'disabled': { items: demoDisabled, open: true },
  'selected': { items: demoSelected, open: true },
  'active': { items: demoLong, open: true },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** One entry per declared stress kind for `items`: empty, one, many, long-text, emoji, diacritics, rtl. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  items: {
    empty: [],
    one: [row('rename', 'Rename', { icon: 'edit', shortcut: '⌘R' })],
    many: demoLong,
    'long-text': [
      row('move', 'Move to another folder', { icon: 'arrow-right' }),
      row('delete', 'Delete everything in this record', { icon: 'trash-2', shortcut: '⌘⌫' }),
    ],
    emoji: [row('celebrate', '🎉 Celebrate', { shortcut: '⌘E' }), row('archive', '📦 Archive')],
    diacritics: [
      row('acoes', 'Ações em lote', { icon: 'edit' }),
      row('config', 'Configurações avançadas', { icon: 'settings' }),
    ],
    rtl: [
      row('rename-ar', 'إعادة التسمية', { icon: 'edit' }),
      row('delete-ar', 'حذف', { icon: 'trash-2', shortcut: '⌘⌫' }),
    ],
  },
};
