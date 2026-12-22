/** Story data for MarkdownView; the generated stories read these exports only. */
import type { MarkdownViewProps } from './MarkdownView';

export const SOURCE = [
  '# Release notes',
  '',
  'This release improves **tables** and lists. Read the [guide](https://example.com/guide) for details.',
  '',
  '- First item',
  '  - Nested item with `inline code`',
  '- Second item',
  '',
  '1. Ordered step one',
  '2. Ordered step two',
  '',
  '```ts',
  'const rows = 3;',
  'console.log(rows);',
  '```',
  '',
  '> A quoted note that stays inert.',
  '',
  'Raw markup like <script>alert("x")</script> renders as text. An unsafe [link](javascript:alert(1)) stays plain text.',
].join('\n');

const base: Record<string, unknown> = {
  source: SOURCE,
  variant: 'prose',
  label: 'Release notes',
} satisfies Partial<MarkdownViewProps>;

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    source: `${'# Heading\n\n'}${'A very long line without spaces: '}${'x'.repeat(120)}`,
  },
};
