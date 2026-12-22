/** Inert markdown renderer for headings, links, lists and code with safe link protocols. */
import { forwardRef, useMemo, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

export interface MarkdownViewProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  source: string;
  variant?: 'prose' | 'compact';
  label?: string | null;
}

const ROOT = 'flex w-full min-w-0 flex-col gap-3 text-text-body';
const HEADING_CLASS: Record<number, string> = {
  1: 'text-heading font-semibold text-text-heading',
  2: 'text-heading font-semibold text-text-heading',
  3: 'text-body font-semibold text-text-heading',
  4: 'text-body font-semibold text-text-heading',
  5: 'text-caption font-semibold text-text-heading',
  6: 'text-caption font-semibold text-text-muted',
};
const PARAGRAPH = 'text-body leading-relaxed text-text-body break-words';
const COMPACT_PARAGRAPH = 'text-caption leading-relaxed text-text-body break-words';
const LIST = 'flex flex-col gap-1 ps-4';
const ITEM = 'flex min-w-0 items-start gap-2 text-body text-text-body';
const MARKER = 'shrink-0 text-text-muted';
const INLINE_CODE =
  'rounded-sm bg-surface-sunken px-1 py-0.5 font-mono text-caption text-text-body [overflow-wrap:anywhere]';
const CODE_BLOCK =
  'w-full overflow-x-auto rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-3 font-mono text-caption text-text-body';
const QUOTE = 'border-s-[length:var(--component-alert-edge-width)] border-border-default ps-3 text-body italic text-text-muted';
const LINK = 'text-text-link underline underline-offset-[0.2em] focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring';
const NOTICE = 'rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-3 py-2 text-caption text-text-muted';
const EMPTY = 'text-caption text-text-muted';

type Block =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; items: Array<ListItemNode> };
interface ListItemNode {
  text: string;
  children: Array<ListNode>;
}
interface ListNode {
  ordered: boolean;
  items: Array<ListItemNode>;
}

/**
 * Accepts only http, https, mailto, tel and relative URLs as active anchors.
 *
 * @param raw - Candidate URL from markdown.
 * @returns A safe URL, or null for any unsafe protocol.
 */
function safeHref(raw: string): string | null {
  const value = raw.trim();
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return null;
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return null;
  if (value.startsWith('/') || value.startsWith('#') || value.startsWith('./') || value.startsWith('../')) return value;
  return null;
}

const INLINE = /(`([^`]+)`)|(\[([^\]]+)\]\(([^)]*)\))/g;

/**
 * Reports whether markdown source contains a link with a disallowed protocol.
 *
 * @param source - Markdown source.
 * @returns True when an unsafe link must be announced as inert.
 */
function hasUnsafeLink(source: string): boolean {
  INLINE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE.exec(source)) !== null) {
    if (match[4] !== undefined && safeHref(match[5] ?? '') === null) return true;
  }
  return false;
}

/**
 * Renders inline markdown (inline code and safe links) as React nodes; unsafe links stay plain text.
 *
 * @param text - Inline source text.
 * @param prefix - Stable key prefix.
 * @returns Rendered inline nodes.
 */
function renderInline(text: string, prefix: string): Array<ReactNode> {
  const nodes: Array<ReactNode> = [];
  const re = new RegExp(INLINE.source, 'g');
  let cursor = 0;
  let index = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const key = `${prefix}-${index++}`;
    if (match[2] !== undefined) {
      nodes.push(
        <code key={key} data-part="code" className={INLINE_CODE}>
          {match[2]}
        </code>,
      );
    } else {
      const label = match[4] ?? '';
      const url = match[5] ?? '';
      const href = safeHref(url);
      if (href) {
        nodes.push(
          <a key={key} data-part="link" href={href} rel="noopener noreferrer" className={LINK}>
            {label}
          </a>,
        );
      } else {
        nodes.push(<span key={key}>{label}</span>);
      }
    }
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

const LIST_LINE = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;

/**
 * Consumes one markdown list starting at a line index, nesting indented lists on their parent item.
 *
 * @param lines - Source lines.
 * @param start - First list line index.
 * @param baseIndent - Indentation of this list.
 * @returns The parsed list node and the next unconsumed line index.
 */
function consumeList(lines: Array<string>, start: number, baseIndent: number): { node: ListNode; next: number } {
  const first = LIST_LINE.exec(lines[start] ?? '');
  const ordered = Boolean(first && /\d+\./.test(first[2] ?? ''));
  const items: Array<ListItemNode> = [];
  let index = start;
  while (index < lines.length) {
    const match = LIST_LINE.exec(lines[index] ?? '');
    if (!match) break;
    const indent = match[1]?.length ?? 0;
    if (indent < baseIndent) break;
    if (indent > baseIndent) {
      if (!items.length) break;
      const nested = consumeList(lines, index, indent);
      items[items.length - 1]!.children.push(nested.node);
      index = nested.next;
      continue;
    }
    if (Boolean(/\d+\./.test(match[2] ?? '')) !== ordered) break;
    items.push({ text: match[3] ?? '', children: [] });
    index += 1;
  }
  return { node: { ordered, items }, next: index };
}

/**
 * Parses markdown source into block nodes without evaluating any markup.
 *
 * @param source - Markdown source.
 * @returns Ordered block nodes.
 */
function parseBlocks(source: string): Array<Block> {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Array<Block> = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    if (!trimmed) {
      index += 1;
      continue;
    }
    if (trimmed.startsWith('```')) {
      const code: Array<string> = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? '').trim().startsWith('```')) {
        code.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ kind: 'code', text: code.join('\n') });
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1]!.length, text: heading[2] ?? '' });
      index += 1;
      continue;
    }
    if (LIST_LINE.test(line)) {
      const indent = (LIST_LINE.exec(line)?.[1] ?? '').length;
      const consumed = consumeList(lines, index, indent);
      blocks.push({ kind: 'list', ordered: consumed.node.ordered, items: consumed.node.items });
      index = consumed.next;
      continue;
    }
    if (trimmed.startsWith('>')) {
      const quoted: Array<string> = [];
      while (index < lines.length && (lines[index] ?? '').trim().startsWith('>')) {
        quoted.push((lines[index] ?? '').trim().replace(/^>\s?/, ''));
        index += 1;
      }
      blocks.push({ kind: 'quote', text: quoted.join(' ') });
      continue;
    }
    const paragraph: Array<string> = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = lines[index] ?? '';
      const nextTrimmed = next.trim();
      if (!nextTrimmed || nextTrimmed.startsWith('```') || /^(#{1,6})\s+/.test(nextTrimmed) || LIST_LINE.test(next) || nextTrimmed.startsWith('>')) {
        break;
      }
      paragraph.push(nextTrimmed);
      index += 1;
    }
    blocks.push({ kind: 'paragraph', text: paragraph.join(' ') });
  }
  return blocks;
}

/**
 * Renders one parsed list node recursively.
 *
 * @param node - List node.
 * @param key - Stable key.
 * @returns The list element.
 */
function renderList(node: ListNode, key: string): ReactNode {
  return (
    <div key={key} data-part="list" role="list" data-ordered={node.ordered ? 'true' : undefined} className={LIST}>
      {node.items.map((item, itemIndex) => (
        <div key={`${key}-${itemIndex}`} data-part="item" role="listitem" className={ITEM}>
          <span aria-hidden="true" className={MARKER}>
            {node.ordered ? `${itemIndex + 1}.` : '•'}
          </span>
          <span className="min-w-0 flex-1 break-words">
            {renderInline(item.text, `${key}-${itemIndex}`)}
            {item.children.map((child, childIndex) => renderList(child, `${key}-${itemIndex}-${childIndex}`))}
          </span>
        </div>
      ))}
    </div>
  );
}

export const MarkdownView = forwardRef<HTMLDivElement, MarkdownViewProps>(function MarkdownView(
  { source, variant = 'prose', label = null, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('markdown-view'), []);
  const blocks = useMemo(() => parseBlocks(source), [source]);
  const unsafe = useMemo(() => hasUnsafeLink(source), [source]);
  const empty = blocks.length === 0;
  const paragraphClass = variant === 'compact' ? COMPACT_PARAGRAPH : PARAGRAPH;

  const renderBlock = (block: Block, index: number): ReactNode => {
    const key = `block-${index}`;
    if (block.kind === 'heading') {
      const level = Math.min(6, Math.max(1, block.level));
      return (
        <div
          key={key}
          role="heading"
          aria-level={level}
          data-part="heading"
          data-level={level}
          className={HEADING_CLASS[level]}
        >
          {renderInline(block.text, key)}
        </div>
      );
    }
    if (block.kind === 'code') {
      return (
        <pre key={key} data-part="block" className={CODE_BLOCK}>
          <code>{block.text}</code>
        </pre>
      );
    }
    if (block.kind === 'quote') {
      return (
        <blockquote key={key} data-part="quote" className={QUOTE}>
          {renderInline(block.text, key)}
        </blockquote>
      );
    }
    if (block.kind === 'list') {
      return renderList({ ordered: block.ordered, items: block.items }, key);
    }
    return (
      <p key={key} data-part="paragraph" className={paragraphClass}>
        {renderInline(block.text, key)}
      </p>
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="markdown-view"
      data-part="root"
      data-variant={variant}
      role="article"
      aria-label={label ?? undefined}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {blocks.map(renderBlock)}
      <div data-part="notice" role="status" hidden={!unsafe} className={NOTICE}>
        {unsafe ? t('unsafeLink') : null}
      </div>
      <div data-part="empty" hidden={!empty} className={EMPTY}>
        {empty ? t('empty') : null}
      </div>
    </div>
  );
});
