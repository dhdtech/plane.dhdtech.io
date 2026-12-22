/** Story data for EditorBlocks. */
import type { EditorBlockEntry } from '../editor-shell/model';

export const BLOCKS: Array<EditorBlockEntry> = [
  {
    id: 'b1',
    type: 'callout',
    text: 'Callout note with persisted emoji, icon and colour attributes.',
    language: null,
    callout: { emoji: '\u{1F4A1}', icon: 'bulb', color: 'info' },
    embed: null,
  },
  {
    id: 'b2',
    type: 'code',
    text: 'const editor = createEditor();\n// compile rich blocks\nreturn editor;',
    language: 'typescript',
    callout: null,
    embed: null,
  },
  {
    id: 'b3',
    type: 'emoji',
    text: 'suggestions',
    language: null,
    callout: null,
    embed: null,
  },
  { id: 'b4', type: 'quote', text: 'A short quote styled with tokens.', language: null, callout: null, embed: null },
  { id: 'b5', type: 'divider', text: '', language: null, callout: null, embed: null },
  { id: 'b6', type: 'embed', text: 'Work item embed', language: null, callout: null, embed: 'PLANE-4' },
];

const base = {
  blocks: BLOCKS,
  readOnly: false,
  empty: false,
  ariaLabel: 'Editor blocks',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { ...base, readOnly: true },
  empty: { ...base, empty: true, blocks: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, blocks: [{ ...BLOCKS[1]!, text: 'const veryLongIdentifierNameThatNeedsHorizontalScrollingInsideTheCodeBlock = 1234567890; // long comment line that keeps going and going' }] },
  emoji: { ...base, blocks: [{ ...BLOCKS[0]!, callout: { emoji: '\u{1F680}', icon: null, color: 'success' } }] },
  diacritics: { ...base, blocks: [{ ...BLOCKS[3]!, text: 'Ação e configuração concluídas.' }] },
};
