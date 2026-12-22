/** Story data for DocumentEditor. */
import type { OutlineHeading } from '../editor-shell/model';

const BODY = [
  '# Release plan',
  '',
  'The **document editor** composes blocks, headings and menus.',
  '',
  '## Scope',
  '',
  '- Side menu with drag handles',
  '- Heading outline',
  '- AI menu states',
].join('\n');

export const HEADINGS: Array<OutlineHeading> = [
  { id: 'h1', text: 'Release plan', level: 1, active: true },
  { id: 'h2', text: 'Scope', level: 2, active: false },
];

const base = {
  title: 'Release plan',
  defaultValue: BODY,
  headings: HEADINGS,
  open: true,
  loading: false,
  error: null,
  readOnly: false,
  ariaLabel: 'Document editor',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { ...base, open: true },
  loading: { ...base, loading: true },
  error: { ...base, error: 'AI request failed.' },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, title: 'A considerably longer document title that needs to wrap or truncate', defaultValue: `${BODY}\n\n${'Long paragraph content. '.repeat(20)}` },
  emoji: { ...base, title: '\u{1F680} Launch plan' },
  diacritics: { ...base, title: 'Ação e configuração' },
};
