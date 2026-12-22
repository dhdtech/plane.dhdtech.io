/**
 * Shared rich-text document model for the editor family.
 *
 * The model is deliberately plain: a markdown-like string is parsed into a lossless
 * block list, rendered only through React (never innerHTML), and converted back to
 * markdown or escaped HTML. Paste input is converted through an inert DOMParser pass
 * with a strict allow-list; unsafe protocols and raw markup stay inert text.
 */

export type RichBlockType =
  | 'paragraph'
  | 'heading'
  | 'bullet'
  | 'ordered'
  | 'task'
  | 'quote'
  | 'code'
  | 'callout'
  | 'divider'
  | 'image'
  | 'table'
  | 'embed';

export interface CalloutConfig {
  emoji: string;
  icon: string | null;
  color: string;
}

export interface TableData {
  columns: Array<string>;
  rows: Array<Array<string>>;
}

export interface RichBlock {
  id: string;
  type: RichBlockType;
  level?: 1 | 2 | 3;
  text: string;
  checked?: boolean;
  language?: string;
  table?: TableData;
  callout?: CalloutConfig;
  src?: string;
  alt?: string;
  embed?: string;
}

export interface LinkValue {
  url: string;
  text: string;
}

export interface MentionOption {
  id: string;
  title: string;
  subtitle: string;
  kind: 'user' | 'entity' | 'work-item';
  avatar: string | null;
  icon: string | null;
}

export interface UploadFile {
  id: string;
  name: string;
  size: number;
  type: string;
  state: 'uploading' | 'uploaded' | 'error' | 'duplicating';
  progress: number;
  error: string | null;
  url: string | null;
}

export interface ToolbarItem {
  id: string;
  label: string;
  group: string;
  shortcut: string | null;
  pressed: boolean;
  disabled: boolean;
}

export interface SlashCommand {
  id: string;
  label: string;
  description: string;
  group: string;
  shortcut: string | null;
  icon: string | null;
}

export interface OutlineHeading {
  id: string;
  text: string;
  level: number;
  active: boolean;
}

export interface EditorBlockEntry {
  id: string;
  type: 'callout' | 'code' | 'emoji' | 'quote' | 'divider' | 'embed';
  text: string;
  language: string | null;
  callout: CalloutConfig | null;
  embed: string | null;
}

export interface CollabPeer {
  id: string;
  name: string;
  color: string;
  cursor: string | null;
}

export const ALL_FEATURES: Array<string> = [
  'headings',
  'marks',
  'lists',
  'tasks',
  'quotes',
  'codeBlocks',
  'links',
  'images',
  'tables',
  'mentions',
  'emoji',
  'callouts',
  'workItemEmbeds',
  'markdownPaste',
];

export const STICKY_PALETTE = [
  'var(--component-sticky-color-1)',
  'var(--component-sticky-color-2)',
  'var(--component-sticky-color-3)',
  'var(--component-sticky-color-4)',
  'var(--component-sticky-color-5)',
  'var(--component-sticky-color-6)',
  'var(--component-sticky-color-7)',
  'var(--component-sticky-color-8)',
];

export const EMOJI: Record<string, string> = {
  smile: '\u{1F600}',
  rocket: '\u{1F680}',
  warning: '⚠️',
  check: '✅',
  tada: '\u{1F389}',
  fire: '\u{1F525}',
  bulb: '\u{1F4A1}',
  note: '\u{1F4DD}',
};

export const CALLOUT_COLORS = ['neutral', 'info', 'success', 'warning', 'error'];

/**
 * Whether a URL is allowed to become an active link or image source.
 *
 * Only absolute http, https, mailto and tel URLs pass; protocol-relative URLs and
 * every other scheme are refused so untrusted content cannot become active.
 *
 * @param raw - Candidate URL.
 * @returns True when the URL is safe to activate.
 */
export function isSafeUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.startsWith('//')) return false;
  if (/[\u0000-\u001F\u007F\s]/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:';
  } catch {
    return false;
  }
}

/**
 * Whether an image source may be rendered: only http(s).
 *
 * @param raw - Candidate image source.
 * @returns True when the source is safe.
 */
export function isSafeImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value || value.startsWith('//')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Escape a string for use in generated HTML.
 *
 * @param text - Plain text.
 * @returns Escaped HTML text.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Count Unicode code points, so an emoji counts as one character.
 *
 * @param text - Content text.
 * @returns Character count.
 */
export function countCharacters(text: string): number {
  return Array.from(text).length;
}

/**
 * Count words in a content string.
 *
 * @param text - Content text.
 * @returns Word count.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/u).length : 0;
}

/**
 * Format a count with the document locale.
 *
 * @param value - Number to format.
 * @param locale - Optional BCP-47 locale.
 * @returns Localized number text.
 */
export function formatCount(value: number, locale?: string): string {
  const lang = locale ?? (typeof document !== 'undefined' ? document.documentElement.lang || 'en-US' : 'en-US');
  try {
    return new Intl.NumberFormat(lang || 'en-US').format(value);
  } catch {
    return String(value);
  }
}

/**
 * Parse a table row into trimmed cells.
 *
 * @param line - Markdown table row.
 * @returns Cell strings.
 */
function tableCells(line: string): Array<string> {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

/**
 * Whether a table line is the header separator row.
 *
 * @param line - Candidate table line.
 * @returns True for a separator row.
 */
function isTableSeparator(line: string): boolean {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
}

/**
 * Whether a line starts a non-paragraph block.
 *
 * @param line - Candidate line.
 * @returns True when the line starts a block construct.
 */
function startsBlock(line: string): boolean {
  return (
    /^```/.test(line) ||
    /^#{1,3}\s+/.test(line) ||
    /^\s*>\s?/.test(line) ||
    /^---+$/.test(line.trim()) ||
    /^\s*[-*]\s+\[[ xX]\]\s+/.test(line) ||
    /^\s*[-*]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    /^!\[[^\]]*\]\([^)]+\)$/.test(line.trim()) ||
    /^\{\{work-item:[^}]+\}\}$/.test(line.trim()) ||
    line.trim().startsWith('|')
  );
}

/**
 * Parse the markdown-like content string into a lossless block list.
 *
 * @param input - Content string.
 * @returns Parsed blocks.
 */
export function parseMarkdown(input: string): Array<RichBlock> {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Array<RichBlock> = [];
  let i = 0;
  const push = (block: Omit<RichBlock, 'id'>) => {
    blocks.push({ id: `b${blocks.length}`, ...block });
  };
  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (/^```/.test(line)) {
      const language = line.slice(3).trim() || 'text';
      const code: Array<string> = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i] ?? '')) {
        code.push(lines[i] ?? '');
        i += 1;
      }
      if (i < lines.length) i += 1;
      push({ type: 'code', text: code.join('\n'), language });
      continue;
    }
    if (/^:::callout\b/i.test(line)) {
      const parts = line.replace(/^:::callout\s*/i, '').split(/\s+/).filter(Boolean);
      const emoji = parts[0] ?? '\u{1F4A1}';
      const color = parts[1] ?? 'neutral';
      const body: Array<string> = [];
      i += 1;
      while (i < lines.length && !/^:::\s*$/.test(lines[i] ?? '')) {
        body.push(lines[i] ?? '');
        i += 1;
      }
      if (i < lines.length) i += 1;
      push({ type: 'callout', text: body.join('\n'), callout: { emoji, icon: null, color } });
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      push({ type: 'heading', level: (heading[1]?.length ?? 1) as 1 | 2 | 3, text: heading[2] ?? '' });
      i += 1;
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: Array<string> = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i] ?? '')) {
        quoteLines.push((lines[i] ?? '').replace(/^\s*>\s?/, ''));
        i += 1;
      }
      push({ type: 'quote', text: quoteLines.join('\n') });
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      push({ type: 'divider', text: '' });
      i += 1;
      continue;
    }
    const task = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (task) {
      push({ type: 'task', text: task[2] ?? '', checked: task[1] === 'x' || task[1] === 'X' });
      i += 1;
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      push({ type: 'bullet', text: line.replace(/^\s*[-*]\s+/, '') });
      i += 1;
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      push({ type: 'ordered', text: line.replace(/^\s*\d+\.\s+/, '') });
      i += 1;
      continue;
    }
    const image = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line.trim());
    if (image) {
      const src = image[2] ?? '';
      if (isSafeImageUrl(src)) push({ type: 'image', text: image[1] ?? '', alt: image[1] ?? '', src });
      else push({ type: 'paragraph', text: image[1] ?? '' });
      i += 1;
      continue;
    }
    const embed = /^\{\{work-item:([^}|]+)(?:\|([^}]+))?\}\}$/.exec(line.trim());
    if (embed) {
      push({ type: 'embed', text: embed[2]?.trim() || embed[1]?.trim() || '', embed: embed[1]?.trim() });
      i += 1;
      continue;
    }
    if (line.trim().startsWith('|')) {
      const tableLines: Array<string> = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        tableLines.push(lines[i] ?? '');
        i += 1;
      }
      if (tableLines.length >= 2 && isTableSeparator(tableLines[1] ?? '')) {
        const columns = tableCells(tableLines[0] ?? '');
        const rows = tableLines.slice(2).map((row) => tableCells(row));
        push({ type: 'table', text: '', table: { columns, rows } });
      } else {
        push({ type: 'paragraph', text: tableLines.join('\n') });
      }
      continue;
    }
    const para: Array<string> = [line];
    i += 1;
    while (i < lines.length && (lines[i] ?? '').trim() && !startsBlock(lines[i] ?? '')) {
      para.push(lines[i] ?? '');
      i += 1;
    }
    push({ type: 'paragraph', text: para.join('\n') });
  }
  return blocks;
}

/**
 * Serialize blocks back to the markdown-like content string.
 *
 * @param blocks - Block list.
 * @returns Markdown text.
 */
export function serializeMarkdown(blocks: Array<RichBlock>): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading':
          return `${'#'.repeat(block.level ?? 1)} ${block.text}`;
        case 'bullet':
          return `- ${block.text}`;
        case 'ordered':
          return `1. ${block.text}`;
        case 'task':
          return `- [${block.checked ? 'x' : ' '}] ${block.text}`;
        case 'quote':
          return block.text.split('\n').map((line) => `> ${line}`).join('\n');
        case 'code':
          return `\`\`\`${block.language ?? 'text'}\n${block.text}\n\`\`\``;
        case 'callout':
          return `:::callout ${block.callout?.emoji ?? '\u{1F4A1}'} ${block.callout?.color ?? 'neutral'}\n${block.text}\n:::`;
        case 'divider':
          return '---';
        case 'image':
          return `![${block.alt ?? ''}](${block.src ?? ''})`;
        case 'table': {
          const table = block.table ?? { columns: [], rows: [] };
          return [
            `| ${table.columns.join(' | ')} |`,
            `| ${table.columns.map(() => '---').join(' | ')} |`,
            ...table.rows.map((row) => `| ${row.join(' | ')} |`),
          ].join('\n');
        }
        case 'embed':
          return `{{work-item:${block.embed ?? ''}|${block.text}}}`;
        default:
          return block.text;
      }
    })
    .join('\n\n');
}

/**
 * Inline markdown to safe escaped HTML fragment.
 *
 * @param text - Inline content.
 * @returns Escaped HTML.
 */
function inlineToHtml(text: string): string {
  const tokens: Array<string> = [];
  const stash = (html: string) => {
    tokens.push(html);
    return `\u0000${tokens.length - 1}\u0000`;
  };
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, (_m, code: string) => stash(`<code>${code}</code>`));
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt: string, rawUrl: string) => {
    const url = rawUrl.replace(/&amp;/g, '&');
    return isSafeImageUrl(url) ? stash(`<img src="${escapeHtml(url)}" alt="${alt}" />`) : alt;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, rawUrl: string) => {
    const url = rawUrl.replace(/&amp;/g, '&');
    return isSafeUrl(url) ? stash(`<a href="${escapeHtml(url)}">${label}</a>`) : label;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, (_m, inner: string) => stash(`<strong>${inner}</strong>`));
  out = out.replace(/__([^_]+)__/g, (_m, inner: string) => stash(`<u>${inner}</u>`));
  out = out.replace(/~~([^~]+)~~/g, (_m, inner: string) => stash(`<s>${inner}</s>`));
  out = out.replace(/\*([^*]+)\*/g, (_m, inner: string) => stash(`<em>${inner}</em>`));
  return out.replace(/\u0000(\d+)\u0000/g, (_m, index: string) => tokens[Number(index)] ?? '');
}

/**
 * Serialize blocks to safe HTML: only allow-listed semantic tags and safe URLs.
 *
 * @param blocks - Block list.
 * @returns Safe HTML string.
 */
export function serializeHtml(blocks: Array<RichBlock>): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading': {
          const level = block.level ?? 1;
          return `<h${level}>${inlineToHtml(block.text)}</h${level}>`;
        }
        case 'bullet':
          return `<ul><li>${inlineToHtml(block.text)}</li></ul>`;
        case 'ordered':
          return `<ol><li>${inlineToHtml(block.text)}</li></ol>`;
        case 'task':
          return `<ul><li><input type="checkbox" disabled${block.checked ? ' checked' : ''} /> ${inlineToHtml(block.text)}</li></ul>`;
        case 'quote':
          return `<blockquote>${inlineToHtml(block.text)}</blockquote>`;
        case 'code':
          return `<pre><code data-language="${escapeHtml(block.language ?? 'text')}">${escapeHtml(block.text)}</code></pre>`;
        case 'callout':
          return `<aside data-color="${escapeHtml(block.callout?.color ?? 'neutral')}">${escapeHtml(block.callout?.emoji ?? '')} ${inlineToHtml(block.text)}</aside>`;
        case 'divider':
          return '<hr />';
        case 'image':
          return isSafeImageUrl(block.src ?? '') ? `<figure><img src="${escapeHtml(block.src ?? '')}" alt="${escapeHtml(block.alt ?? '')}" /></figure>` : `<p>${escapeHtml(block.alt ?? '')}</p>`;
        case 'table': {
          const table = block.table ?? { columns: [], rows: [] };
          const head = `<thead><tr>${table.columns.map((c) => `<th>${inlineToHtml(c)}</th>`).join('')}</tr></thead>`;
          const body = `<tbody>${table.rows.map((row) => `<tr>${row.map((cell) => `<td>${inlineToHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>`;
          return `<table>${head}${body}</table>`;
        }
        case 'embed':
          return `<div data-embed="${escapeHtml(block.embed ?? '')}">${escapeHtml(block.text)}</div>`;
        default:
          return `<p>${inlineToHtml(block.text)}</p>`;
      }
    })
    .join('');
}

/**
 * Convert a markdown-like string to safe HTML.
 *
 * @param text - Content text.
 * @returns Safe HTML.
 */
export function toSafeHtml(text: string): string {
  return serializeHtml(parseMarkdown(text));
}

/** Tags whose content is never imported from pasted HTML. */
const DROPPED_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'link', 'meta', 'svg', 'math', 'template']);

/**
 * Convert one inline DOM node into markdown, refusing unsafe links and raw active content.
 *
 * @param node - DOM node.
 * @returns Markdown fragment.
 */
function inlineFromDom(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? '';
  if (node.nodeType !== 1) return '';
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (DROPPED_TAGS.has(tag)) return tag === 'input' ? '' : Array.from(el.childNodes).map(inlineFromDom).join('');
  const inner = Array.from(el.childNodes).map(inlineFromDom).join('');
  switch (tag) {
    case 'strong':
    case 'b':
      return `**${inner}**`;
    case 'em':
    case 'i':
      return `*${inner}*`;
    case 'u':
      return `__${inner}__`;
    case 's':
    case 'strike':
    case 'del':
      return `~~${inner}~~`;
    case 'code':
      return `\`${inner.replace(/`/g, '')}\``;
    case 'br':
      return '\n';
    case 'a': {
      const href = el.getAttribute('href') ?? '';
      return isSafeUrl(href) ? `[${inner || href}](${href.trim()})` : inner;
    }
    case 'img': {
      const src = el.getAttribute('src') ?? '';
      const alt = el.getAttribute('alt') ?? '';
      return isSafeImageUrl(src) ? `![${alt}](${src.trim()})` : alt;
    }
    default:
      return inner;
  }
}

/**
 * Convert a DOM element whose tag is a block into markdown lines.
 *
 * @param el - Block element.
 * @returns Markdown lines.
 */
function blockFromDom(el: Element): Array<string> {
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.children);
  const text = Array.from(el.childNodes).map(inlineFromDom).join('').trim();
  if (tag === 'h1' || tag === 'h2' || tag === 'h3') return [`${'#'.repeat(Number(tag[1]))} ${text}`];
  if (tag === 'p' || tag === 'div') return text ? [text] : [];
  if (tag === 'blockquote') {
    return text.split('\n').map((line) => `> ${line}`);
  }
  if (tag === 'pre') {
    const code = el.textContent ?? '';
    const lang = el.getAttribute('data-language') ?? 'text';
    return ['```' + lang, ...code.split('\n'), '```'];
  }
  if (tag === 'hr') return ['---'];
  if (tag === 'ul' || tag === 'ol') {
    return children.map((child, index) => {
      const item = child;
      const input = item.querySelector('input[type="checkbox"]');
      const inline = Array.from(item.childNodes)
        .filter((node) => !(node.nodeType === 1 && (node as Element).tagName.toLowerCase() === 'input'))
        .map(inlineFromDom)
        .join('')
        .trim();
      if (input) return `- [${(input as HTMLInputElement).checked ? 'x' : ' '}] ${inline}`;
      return tag === 'ol' ? `${index + 1}. ${inline}` : `- ${inline}`;
    });
  }
  if (tag === 'table') {
    const rows = Array.from(el.querySelectorAll('tr')).map((row) =>
      Array.from(row.querySelectorAll('th,td')).map((cell) => (cell.textContent ?? '').trim()),
    );
    if (!rows.length) return [];
    const [head, ...body] = rows;
    const cols = head ?? [];
    return [`| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`, ...body.map((row) => `| ${row.join(' | ')} |`)];
  }
  if (tag === 'img') {
    const src = el.getAttribute('src') ?? '';
    const alt = el.getAttribute('alt') ?? '';
    return isSafeImageUrl(src) ? [`![${alt}](${src})`] : [alt];
  }
  return text ? [text] : [];
}

/**
 * Convert pasted HTML into safe markdown by walking an inert parsed document.
 * Unsafe tags and protocols are dropped or reduced to plain text.
 *
 * @param html - Pasted HTML string.
 * @returns Safe markdown text.
 */
export function htmlToMarkdown(html: string): string {
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]*>/g, '');
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const lines: Array<string> = [];
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      const text = (node.textContent ?? '').trim();
      if (text) lines.push(text);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (DROPPED_TAGS.has(tag) && tag !== 'input') return;
    if (['h1', 'h2', 'h3', 'p', 'div', 'blockquote', 'pre', 'hr', 'ul', 'ol', 'table', 'img'].includes(tag)) {
      const block = blockFromDom(el);
      if (block.length) lines.push(...block, '');
      return;
    }
    for (const child of Array.from(el.childNodes)) walk(child);
  };
  walk(doc.body);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Choose the safe markdown text for a paste event.
 *
 * @param html - HTML clipboard payload, if any.
 * @param plain - Plain-text clipboard payload.
 * @returns Safe markdown to insert, or empty when there is nothing to insert.
 */
export function pasteToMarkdown(html: string, plain: string): string {
  if (html.trim()) {
    const converted = htmlToMarkdown(html);
    if (converted) return converted;
  }
  return plain;
}

/**
 * Read the selection offset range within a contenteditable root.
 *
 * @param root - Editable element.
 * @returns Start and end character offsets, or null when selection is outside.
 */
export function selectionOffsets(root: HTMLElement): { start: number; end: number } | null {
  if (typeof window === 'undefined') return null;
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  try {
    const beforeStart = document.createRange();
    beforeStart.selectNodeContents(root);
    beforeStart.setEnd(range.startContainer, range.startOffset);
    const beforeEnd = document.createRange();
    beforeEnd.selectNodeContents(root);
    beforeEnd.setEnd(range.endContainer, range.endOffset);
    return { start: beforeStart.toString().length, end: beforeEnd.toString().length };
  } catch {
    return null;
  }
}

/**
 * Place the selection offsets inside a contenteditable root.
 *
 * @param root - Editable element.
 * @param start - Start offset.
 * @param end - End offset.
 */
export function setSelectionOffsets(root: HTMLElement, start: number, end: number): void {
  if (typeof window === 'undefined') return;
  const selection = window.getSelection();
  if (!selection) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  let offset = 0;
  let startNode: Node | null = null;
  let startOffset = 0;
  let endNode: Node | null = null;
  let endOffset = 0;
  while (current) {
    const length = (current.textContent ?? '').length;
    if (!startNode && start <= offset + length) {
      startNode = current;
      startOffset = Math.max(0, start - offset);
    }
    if (!endNode && end <= offset + length) {
      endNode = current;
      endOffset = Math.max(0, end - offset);
    }
    offset += length;
    current = walker.nextNode();
  }
  const range = document.createRange();
  if (!startNode || !endNode) {
    range.selectNodeContents(root);
    range.collapse(false);
  } else {
    range.setStart(startNode, startOffset);
    range.setEnd(endNode, endOffset);
  }
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * Wrap or unwrap a selection with inline markdown marks.
 *
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param before - Opening marker.
 * @param after - Closing marker.
 * @returns Updated text and selection.
 */
export function applyInlineMark(
  text: string,
  start: number,
  end: number,
  before: string,
  after: string,
): { text: string; start: number; end: number } {
  const selected = text.slice(start, end);
  const wrapped =
    start >= before.length && text.slice(start - before.length, start) === before && text.slice(end, end + after.length) === after;
  if (wrapped) {
    const next = text.slice(0, start - before.length) + selected + text.slice(end + after.length);
    return { text: next, start: start - before.length, end: end - before.length };
  }
  if (!selected) {
    const next = `${text.slice(0, start)}${before}${after}${text.slice(end)}`;
    return { text: next, start: start + before.length, end: start + before.length };
  }
  const next = `${text.slice(0, start)}${before}${selected}${after}${text.slice(end)}`;
  return { text: next, start: start + before.length, end: end + before.length };
}

/**
 * Toggle a line prefix across every line the selection touches.
 *
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param prefix - Line prefix such as `- ` or `## `.
 * @returns Updated text and selection.
 */
export function applyLinePrefix(
  text: string,
  start: number,
  end: number,
  prefix: string,
): { text: string; start: number; end: number } {
  const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
  const nextBreak = text.indexOf('\n', end);
  const lineEnd = nextBreak === -1 ? text.length : nextBreak;
  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const allPrefixed = lines.every((line) => line.startsWith(prefix) || !line.trim());
  const nextLines = lines.map((line) => {
    if (!line.trim()) return line;
    if (allPrefixed) return line.startsWith(prefix) ? line.slice(prefix.length) : line;
    return line.startsWith(prefix) ? line : prefix + line;
  });
  const nextBlock = nextLines.join('\n');
  const next = text.slice(0, lineStart) + nextBlock + text.slice(lineEnd);
  const delta = nextBlock.length - block.length;
  return { text: next, start: Math.max(lineStart, start + (allPrefixed ? 0 : prefix.length)), end: Math.max(lineStart, end + delta) };
}

/**
 * Insert text at a selection.
 *
 * @param text - Full text.
 * @param start - Selection start.
 * @param end - Selection end.
 * @param insert - Text to insert.
 * @returns Updated text and collapsed caret.
 */
export function insertAtSelection(
  text: string,
  start: number,
  end: number,
  insert: string,
): { text: string; start: number; end: number } {
  const next = `${text.slice(0, start)}${insert}${text.slice(end)}`;
  return { text: next, start: start + insert.length, end: start + insert.length };
}
