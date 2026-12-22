/** Story data for Panel; the generated stories read these exports only. */
import { createElement } from 'react';

/**
 * A header action handed in as a slot; the panel places it and never inspects it.
 *
 * @param key - React key for the action.
 * @param label - Visible action label.
 * @returns The button element.
 */
const action = (key: string, label: string) =>
  createElement(
    'button',
    {
      key,
      type: 'button',
      className:
        'inline-flex min-h-[var(--component-field-height)] items-center rounded-md px-3 text-caption text-text-body hover:bg-surface-hover',
    },
    label,
  );

/** A whole title: one line, in full, with the full string still on the region's accessible name. */
export const TITLE = 'Website Redesign';

/** The panel's whole action set. The plays read the list, never a count typed beside it. */
export const HEADER_ACTIONS = [action('export', 'Export'), action('refresh', 'Refresh'), action('close', 'Close')];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    title: TITLE,
    // Every action is a menuitem of one overflow; Close is an action, not a footer.
    headerActions: HEADER_ACTIONS,
    children: 'Work items, cycles, and modules for this project.',
  },
  // Declared states carry no prop; the contract state hook rides in args.
  loading: { 'data-state': 'loading' },
  error: { 'data-state': 'error', children: 'The work item could not be loaded.' },
  empty: { 'data-state': 'empty', children: 'No issues match these filters yet.' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  title: { with: { title: TITLE }, without: { title: undefined } },
  headerActions: { with: { headerActions: [action('export', 'Export')] }, without: { headerActions: undefined } },
  footer: { with: { footer: action('close', 'Close') }, without: { footer: undefined } },
  padding: { with: { padding: 'lg' }, without: { padding: 'md' } },
  variant: { with: { variant: 'glass' }, without: { variant: 'bordered' } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    title: 'Revenue by region and by product line, for the trailing twelve months, in the reporting currency',
    children: 'The panel body holds whatever the page places in it.',
  },
  emoji: { title: '📈 Revenue by region', children: 'The panel body holds whatever the page places in it.' },
  diacritics: { title: 'Receita por região — ação', children: 'The panel body holds whatever the page places in it.' },
  rtl: { title: 'الإيرادات حسب المنطقة', children: 'The panel body holds whatever the page places in it.' },
};
