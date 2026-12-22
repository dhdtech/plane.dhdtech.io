/**
 * Safe rich-document renderer: React elements only, never innerHTML.
 *
 * Every block and inline token is rendered through React's escaping, links and images
 * pass the protocol allow-list first, and disabled features degrade to inert text.
 */
import type { ReactNode } from 'react';
import {
  EMOJI,
  isSafeImageUrl,
  isSafeUrl,
  parseMarkdown,
  type RichBlock,
  type TableData,
} from './model';

const CODE =
  'rounded-[var(--radius-sm)] bg-surface-sunken px-1 py-0.5 font-mono text-[length:var(--font-size-sm)] text-text-body';
const CALLOUT_TONE: Record<string, string> = {
  neutral: 'border-border-default bg-surface-raised',
  info: 'border-info bg-surface-raised',
  success: 'border-success bg-surface-raised',
  warning: 'border-warning bg-surface-raised',
  error: 'border-error bg-surface-raised',
};

type Rule = {
  source: string;
  render: (match: RegExpExecArray, inner: (text: string) => Array<ReactNode>, key: string, features?: Array<string>) => ReactNode;
};

const RULES: Array<Rule> = [
  {
    source: '`([^`]+)`',
    render: (m, _inner, key, features) =>
      !features || features.includes('marks') ? (
        <code key={key} className={CODE}>{m[1]}</code>
      ) : (
        <span key={key}>{m[1]}</span>
      ),
  },
  {
    source: '!\\[([^\\]]*)\\]\\(([^)\\s]+)\\)',
    render: (m, inner, key, features) => {
      const src = m[2] ?? '';
      if (features && !features.includes('images')) return <span key={key}>{inner(m[1] ?? '').length ? m[1] : ''}</span>;
      if (!isSafeImageUrl(src)) return <span key={key}>{m[1] ?? ''}</span>;
      return (
        <img
          key={key}
          src={src}
          alt={m[1] ?? ''}
          loading="lazy"
          className="my-2 max-w-full rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default"
        />
      );
    },
  },
  {
    source: '\\[([^\\]]+)\\]\\(([^)\\s]+)\\)',
    render: (m, inner, key, features) => {
      const url = m[2] ?? '';
      const label = m[1] ?? '';
      if ((features && !features.includes('links')) || !isSafeUrl(url)) return <span key={key}>{inner(label)}</span>;
      return (
        <a
          key={key}
          href={url}
          rel="noopener noreferrer"
          className="text-text-link underline underline-offset-[var(--component-link-underline-offset)] motion-safe:transition-colors motion-safe:duration-fast"
        >
          {inner(label)}
        </a>
      );
    },
  },
  {
    source: '@\\[([^\\]]+)\\]\\(mention:([^)]+)\\)',
    render: (m, inner, key, features) => {
      const label = m[1] ?? '';
      if (features && !features.includes('mentions')) return <span key={key}>@{label}</span>;
      return (
        <span
          key={key}
          className="rounded-[var(--radius-sm)] bg-surface-selected px-1 font-medium text-text-body"
          data-mention={m[2] ?? ''}
        >
          @{inner(label)}
        </span>
      );
    },
  },
  {
    source: '\\{\\{work-item:([^}|]+)(?:\\|([^}]+))?\\}\\}',
    render: (m, inner, key, features) => {
      const id = m[1] ?? '';
      const title = m[2]?.trim() || id;
      if (features && !features.includes('workItemEmbeds')) return <span key={key}>{title}</span>;
      return (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-1.5 py-0.5 font-mono text-[length:var(--font-size-xs)] text-text-body"
        >
          <span className="text-text-muted">{id}</span>
          <span>{inner(title)}</span>
        </span>
      );
    },
  },
  {
    source: ':([a-z0-9_+-]+):',
    render: (m, _inner, key, features) => {
      const glyph = EMOJI[m[1] ?? ''];
      if (!glyph) return <span key={key}>{m[0]}</span>;
      if (features && !features.includes('emoji')) return <span key={key}>{glyph}</span>;
      return <span key={key} role="img" aria-label={m[1]}>{glyph}</span>;
    },
  },
  {
    source: '\\*\\*([^*]+)\\*\\*',
    render: (m, inner, key, features) =>
      features && !features.includes('marks') ? <span key={key}>{inner(m[1] ?? '')}</span> : <strong key={key}>{inner(m[1] ?? '')}</strong>,
  },
  {
    source: '__([^_]+)__',
    render: (m, inner, key, features) =>
      features && !features.includes('marks') ? <span key={key}>{inner(m[1] ?? '')}</span> : <u key={key}>{inner(m[1] ?? '')}</u>,
  },
  {
    source: '~~([^~]+)~~',
    render: (m, inner, key, features) =>
      features && !features.includes('marks') ? <span key={key}>{inner(m[1] ?? '')}</span> : <s key={key}>{inner(m[1] ?? '')}</s>,
  },
  {
    source: '\\*([^*]+)\\*',
    render: (m, inner, key, features) =>
      features && !features.includes('marks') ? <span key={key}>{inner(m[1] ?? '')}</span> : <em key={key}>{inner(m[1] ?? '')}</em>,
  },
];

/**
 * Tokenize inline markdown into React nodes.
 *
 * @param text - Inline text.
 * @param features - Enabled feature list; undefined means all features.
 * @param prefix - Key prefix.
 * @returns Rendered inline nodes.
 */
function renderInline(text: string, features: Array<string> | undefined, prefix: string): Array<ReactNode> {
  const out: Array<ReactNode> = [];
  let cursor = 0;
  let seq = 0;
  while (cursor < text.length) {
    const slice = text.slice(cursor);
    let best: { rule: Rule; match: RegExpExecArray; index: number } | null = null;
    for (const rule of RULES) {
      const match = new RegExp(rule.source).exec(slice);
      if (!match) continue;
      if (!best || match.index < best.index || (match.index === best.index && match[0].length > best.match[0].length)) {
        best = { rule, match, index: match.index };
      }
    }
    if (!best) {
      out.push(text.slice(cursor));
      break;
    }
    if (best.index > 0) out.push(slice.slice(0, best.index));
    const key = `${prefix}-${seq}`;
    seq += 1;
    const inner = (value: string) => renderInline(value, features, `${key}-i`);
    out.push(best.rule.render(best.match, inner, key, features));
    cursor += best.index + best.match[0].length;
  }
  return out;
}

/**
 * Render a table block with semantic table markup.
 *
 * @param table - Table data.
 * @param features - Enabled feature list.
 * @returns Table element.
 */
function TableBlock({ table, features }: { table: TableData; features?: Array<string> }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-[length:var(--font-size-sm)] text-text-body">
        <thead>
          <tr>
            {table.columns.map((column, index) => (
              <th
                key={`${column}-${index}`}
                scope="col"
                className="border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-2 py-1 text-left font-semibold"
              >
                {renderInline(column, features, `th-${index}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={`r-${rowIndex}`}>
              {row.map((cell, cellIndex) => (
                <td
                  key={`c-${rowIndex}-${cellIndex}`}
                  className="border-[length:var(--border-width-hairline)] border-border-default px-2 py-1 align-top"
                >
                  {renderInline(cell, features, `td-${rowIndex}-${cellIndex}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface RichDocumentProps {
  /** Content markdown-like string. */
  text?: string;
  /** Pre-parsed blocks; takes precedence over text. */
  blocks?: Array<RichBlock>;
  /** Enabled feature list; omitted means all features. */
  features?: Array<string>;
  /** Class name for the wrapper. */
  className?: string;
}

/**
 * Render rich text safely as semantic HTML elements.
 *
 * @param props - Document props.
 * @returns Rendered document.
 */
export function RichDocument({ text = '', blocks, features, className }: RichDocumentProps) {
  const list = blocks ?? parseMarkdown(text);
  const has = (name: string) => !features || features.includes(name);
  const out: Array<ReactNode> = [];
  let index = 0;
  while (index < list.length) {
    const block = list[index] as RichBlock;
    if ((block.type === 'bullet' || block.type === 'ordered' || block.type === 'task') && has('lists')) {
      const ordered = block.type === 'ordered';
      const items: Array<RichBlock> = [];
      while (index < list.length && (list[index] as RichBlock).type === block.type) {
        items.push(list[index] as RichBlock);
        index += 1;
      }
      out.push(
        <ol
          key={`list-${index}`}
          className={
            ordered
              ? 'ml-5 list-decimal space-y-1 text-text-body'
              : 'ml-5 list-disc space-y-1 text-text-body'
          }
        >
          {items.map((item) => (
            <li key={item.id} className={item.type === 'task' ? 'list-none' : undefined}>
              {item.type === 'task' && has('tasks') ? (
                <label className="inline-flex items-start gap-2">
                  <input type="checkbox" readOnly checked={Boolean(item.checked)} className="mt-1 accent-[var(--color-surface-brand)]" />
                  <span>{renderInline(item.text, features, item.id)}</span>
                </label>
              ) : (
                renderInline(item.text, features, item.id)
              )}
            </li>
          ))}
        </ol>,
      );
      continue;
    }
    index += 1;
    switch (block.type) {
      case 'heading': {
        if (!has('headings')) {
          out.push(<p key={block.id} className="text-text-body">{renderInline(block.text, features, block.id)}</p>);
          break;
        }
        const level = block.level ?? 1;
        const cls =
          level === 1
            ? 'text-[length:var(--font-size-2xl)] font-semibold leading-tight text-text-heading'
            : level === 2
              ? 'text-[length:var(--font-size-xl)] font-semibold leading-tight text-text-heading'
              : 'text-[length:var(--font-size-lg)] font-semibold leading-tight text-text-heading';
        if (level === 1) out.push(<h1 key={block.id} className={cls}>{renderInline(block.text, features, block.id)}</h1>);
        else if (level === 2) out.push(<h2 key={block.id} className={cls}>{renderInline(block.text, features, block.id)}</h2>);
        else out.push(<h3 key={block.id} className={cls}>{renderInline(block.text, features, block.id)}</h3>);
        break;
      }
      case 'quote':
        out.push(
          has('quotes') ? (
            <blockquote
              key={block.id}
              className="border-s-[length:var(--border-width-medium)] border-border-strong ps-3 text-text-muted italic"
            >
              {renderInline(block.text, features, block.id)}
            </blockquote>
          ) : (
            <p key={block.id} className="text-text-body">{renderInline(block.text, features, block.id)}</p>
          ),
        );
        break;
      case 'code':
        out.push(
          has('codeBlocks') ? (
            <pre
              key={block.id}
              className="w-full overflow-x-auto rounded-[var(--radius-md)] bg-surface-sunken p-3 font-mono text-[length:var(--font-size-sm)] text-text-body"
            >
              <code data-language={block.language ?? 'text'}>{block.text}</code>
            </pre>
          ) : (
            <p key={block.id} className="whitespace-pre-wrap text-text-body">{block.text}</p>
          ),
        );
        break;
      case 'callout': {
        const color = block.callout?.color ?? 'neutral';
        out.push(
          has('callouts') ? (
            <aside
              key={block.id}
              className={`flex w-full items-start gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-s-[length:var(--border-width-medium)] p-3 text-text-body ${CALLOUT_TONE[color] ?? CALLOUT_TONE.neutral}`}
              data-color={color}
            >
              <span aria-hidden="true">{block.callout?.emoji ?? '\u{1F4A1}'}</span>
              <span className="min-w-0 flex-1">{renderInline(block.text, features, block.id)}</span>
            </aside>
          ) : (
            <p key={block.id} className="text-text-body">{renderInline(block.text, features, block.id)}</p>
          ),
        );
        break;
      }
      case 'divider':
        out.push(<hr key={block.id} className="w-full border-0 border-t-[length:var(--border-width-hairline)] border-border-default" />);
        break;
      case 'image':
        out.push(
          has('images') && isSafeImageUrl(block.src ?? '') ? (
            <figure key={block.id} className="w-full">
              <img src={block.src} alt={block.alt ?? ''} loading="lazy" className="max-w-full rounded-[var(--radius-md)]" />
              {block.alt ? <figcaption className="mt-1 text-[length:var(--font-size-xs)] text-text-muted">{block.alt}</figcaption> : null}
            </figure>
          ) : (
            <p key={block.id} className="text-text-body">{block.alt ?? ''}</p>
          ),
        );
        break;
      case 'table':
        out.push(
          has('tables') ? (
            <TableBlock key={block.id} table={block.table ?? { columns: [], rows: [] }} features={features} />
          ) : (
            <p key={block.id} className="whitespace-pre-wrap text-text-body">
              {(block.table?.columns ?? []).join(' | ')}
            </p>
          ),
        );
        break;
      case 'embed':
        out.push(
          has('workItemEmbeds') ? (
            <span
              key={block.id}
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 py-1 text-[length:var(--font-size-sm)] text-text-body"
              data-embed={block.embed ?? ''}
            >
              <span className="font-mono text-text-muted">{block.embed}</span>
              <span>{block.text}</span>
            </span>
          ) : (
            <p key={block.id} className="text-text-body">{block.text}</p>
          ),
        );
        break;
      case 'bullet':
      case 'ordered':
      case 'task':
        out.push(<p key={block.id} className="text-text-body">{renderInline(block.text, features, block.id)}</p>);
        break;
      default:
        out.push(
          <p key={block.id} className="whitespace-pre-wrap text-text-body">
            {renderInline(block.text, features, block.id)}
          </p>,
        );
    }
  }
  return <div className={`flex w-full min-w-0 flex-col gap-2 ${className ?? ''}`}>{out}</div>;
}
