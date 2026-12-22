/** Story data for DescriptionEditor. */
import type { MentionOption, SlashCommand, UploadFile } from '../editor-shell/model';

export const MENTIONS: Array<MentionOption> = [
  { id: 'u1', title: 'Ana Ribeiro', subtitle: 'ana.ribeiro@example.com', kind: 'user', avatar: null, icon: null },
  { id: 'w1', title: 'PLANE-4 Rich text editors', subtitle: 'Work item', kind: 'work-item', avatar: null, icon: null },
];

export const COMMANDS: Array<SlashCommand> = [
  { id: 'heading', label: 'Heading', description: 'Section heading', group: 'Blocks', shortcut: null, icon: null },
  { id: 'callout', label: 'Callout', description: 'Callout card', group: 'Blocks', shortcut: null, icon: null },
  { id: 'code', label: 'Code block', description: 'Fenced code', group: 'Blocks', shortcut: null, icon: null },
];

const FILES: Array<UploadFile> = [
  { id: 'f1', name: 'mockup.png', size: 30720, type: 'image/png', state: 'uploaded', progress: 100, error: null, url: 'https://example.com/mockup.png' },
];

const base = {
  defaultValue: 'Describe the work **clearly** and mention @[Ana](mention:u1).',
  mentionQuery: '' as string | null,
  mentionOptions: MENTIONS,
  commands: COMMANDS,
  slashQuery: null as string | null,
  files: FILES,
  accept: ['image/*', 'application/pdf'],
  maxSize: 5 * 1024 * 1024,
  ready: true,
  dirty: false,
  confirmDiscard: false,
  loading: false,
  error: null,
  readOnly: false,
  placeholder: 'Add a description…',
  ariaLabel: 'Description',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  ready: { ...base, ready: true },
  dirty: { ...base, dirty: true },
  loading: { ...base, loading: true },
  error: { ...base, error: 'Upload failed.' },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  slash: { ...base, mentionQuery: null, slashQuery: '' },
  discard: { ...base, dirty: true, confirmDiscard: true, mentionQuery: null },
  'long-text': { ...base, defaultValue: 'A long description with enough words to wrap on a 320px viewport. '.repeat(8), mentionQuery: null },
  emoji: { ...base, defaultValue: 'Ship :rocket:', mentionQuery: null },
  diacritics: { ...base, defaultValue: 'Ação concluída', mentionQuery: null },
};

export const apiBase = '/api';
