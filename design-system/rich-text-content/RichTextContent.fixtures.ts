/** Story data for RichTextContent. */
const SAMPLE = [
  '# Rich content',
  '',
  'Formatting with **bold**, *italic*, `code`, [a safe link](https://example.com) and @[Ana](mention:ana).',
  '',
  '- [ ] Open task',
  '> Quoted line',
].join('\n');

const base = {
  defaultValue: SAMPLE,
  placeholder: 'Start writing…',
  ariaLabel: 'Rich text body',
  showCount: true,
  serializedFormat: 'markdown' as const,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { ...base, readOnly: true },
  empty: { ...base, defaultValue: '', empty: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, defaultValue: Array.from({ length: 20 }, (_, i) => `Paragraph ${i + 1} with enough text to wrap across a narrow viewport.`).join('\n\n') },
  emoji: { ...base, defaultValue: 'Ship :rocket: today' },
  diacritics: { ...base, defaultValue: 'Ação e configuração' },
};
