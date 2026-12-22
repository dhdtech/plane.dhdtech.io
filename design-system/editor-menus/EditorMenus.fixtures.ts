/** Story data for EditorMenus. */
import type { SlashCommand } from '../editor-shell/model';

export const COMMANDS: Array<SlashCommand> = [
  { id: 'heading1', label: 'Heading 1', description: 'Large section heading', group: 'Text', shortcut: '#', icon: 'H1' },
  { id: 'heading2', label: 'Heading 2', description: 'Medium section heading', group: 'Text', shortcut: '##', icon: 'H2' },
  { id: 'quote', label: 'Quote', description: 'Captioned quote block', group: 'Blocks', shortcut: null, icon: '"' },
  { id: 'callout', label: 'Callout', description: 'Highlighted callout card', group: 'Blocks', shortcut: null, icon: '\u{1F4A1}' },
  { id: 'image', label: 'Image', description: 'Embed an image', group: 'Media', shortcut: null, icon: '▣' },
  { id: 'table', label: 'Table', description: 'Insert a table', group: 'Media', shortcut: null, icon: '▦' },
  { id: 'generate', label: 'Generate summary', description: 'Ask AI to summarise this document', group: 'AI', shortcut: null, icon: '✦' },
];

const base = {
  kind: 'slash' as const,
  open: true,
  loading: false,
  error: null,
  empty: false,
  query: '',
  commands: COMMANDS,
  activeIndex: 0,
  placement: 'below' as const,
  ariaLabel: 'Slash commands',
  triggerLabel: 'Insert command',
  placeholder: 'Filter commands…',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  open: { ...base, open: true },
  loading: { ...base, loading: true },
  error: { ...base, error: 'Could not load AI commands.' },
  empty: { ...base, empty: true, commands: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  ai: { ...base, kind: 'ai', triggerLabel: 'Ask AI' },
  block: {
    ...base,
    kind: 'block',
    commands: [
      { id: 'delete', label: 'Delete', description: 'Delete block', group: 'Block', shortcut: null, icon: null },
      { id: 'duplicate', label: 'Duplicate', description: 'Duplicate block', group: 'Block', shortcut: null, icon: null },
      { id: 'options', label: 'Options', description: 'More options', group: 'Block', shortcut: null, icon: null },
    ],
  },
  bubble: { ...base, kind: 'bubble', commands: COMMANDS.slice(0, 3) },
  floating: { ...base, kind: 'floating', placement: 'above' },
};
