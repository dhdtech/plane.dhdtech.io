/**
 * PdfExport: print-style PDF document preview and export trigger.
 * Renders every supported node and mark from structured document data, paginates long
 * documents, renders host-supplied images without fetching, and builds the export request.
 */
import { forwardRef, useId, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react';
import { Button, type ButtonProps } from '../button/Button';
import { translatorFor, type Translate } from '../messages';
import {
  PDF_ICONS,
  buildPdfExportRequest,
  buildPdfExportResult,
  type PdfArtifact,
  type PdfColorMap,
  type PdfExportRequest,
  type PdfExportResult,
  type PdfFont,
  type PdfIconName,
  type PdfInline,
  type PdfListItem,
  type PdfMark,
  type PdfMetadata,
  type PdfNode,
  type PdfOrientation,
  type PdfPageSize,
  type PdfTableNode,
} from './exportRequest';

export interface PdfExportProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  documentId: string;
  title?: string | null;
  nodes?: Array<PdfNode>;
  pageSize?: PdfPageSize;
  orientation?: PdfOrientation;
  metadata?: PdfMetadata | null;
  fonts?: Array<PdfFont> | null;
  colorMap?: PdfColorMap | null;
  locale?: string;
  printDpi?: number | null;
  empty?: boolean;
  exporting?: boolean;
  error?: string | null;
  succeeded?: boolean;
  onExport?: (request: PdfExportRequest) => PdfExportResult | Promise<PdfExportResult> | void;
  onRetry?: () => void;
  onEmptyAction?: () => void;
}

const ROOT =
  'flex w-full min-w-0 flex-col gap-3 rounded-md border-[length:var(--border-width-hairline)] border-border-default ' +
  'bg-surface-card p-4 text-body text-text-body';
const HEADER = 'flex w-full min-w-0 flex-col gap-2';
const TITLE = 'm-0 text-heading font-semibold text-text-heading [overflow-wrap:anywhere]';
const META = 'w-full break-words text-caption text-text-muted';
const PANEL = 'flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-2';
const SWATCH = 'inline-block size-4 shrink-0 rounded-sm border-[length:var(--border-width-hairline)] border-border-default';
const PAGE =
  'mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-3 rounded-sm border-[length:var(--border-width-hairline)] ' +
  'border-border-default p-6 shadow-sm break-after-page';
const PAGE_NUMBER = 'w-full text-end text-caption text-text-muted';
const NOTICE =
  'w-full rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken p-3 text-body break-words';
const EMPTY = 'flex w-full flex-col items-start gap-2';
const TOOLBAR = 'flex w-full flex-wrap items-center gap-2';
const CONTROL = 'min-h-11 min-w-11 px-4';

const PART = {
  trigger: { 'data-part': 'trigger' } as ButtonProps,
  retry: { 'data-part': 'retry' } as ButtonProps,
  emptyAction: { 'data-part': 'empty-action' } as ButtonProps,
};

const TEXT_STYLE_CLASS: Record<string, string> = {
  body: 'text-body',
  caption: 'text-caption text-text-muted',
  heading: 'text-heading font-semibold',
  mono: 'font-mono text-caption',
};

const CALLOUT_ICON: Record<string, PdfIconName> = {
  info: 'callout-info',
  warning: 'callout-warning',
  error: 'callout-error',
  success: 'callout-success',
};

/**
 * Render one PDF icon from the declared PDF icon set.
 * @param props - Icon name and optional ink colour.
 * @returns Inline SVG glyph.
 */
function PdfIcon({ name, color }: { name: PdfIconName; color?: string }) {
  return (
    <svg
      data-part="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="size-4 shrink-0"
      style={color ? { color } : undefined}
    >
      <path d={PDF_ICONS[name]} />
    </svg>
  );
}

/**
 * Render one marked inline run with every supported mark applied.
 * @param run - Inline run.
 * @param key - React key.
 * @param colorMap - Resolved PDF colour map.
 * @param t - Component translator.
 * @returns Rendered span.
 */
function renderInlineRun(run: PdfInline, key: number, colorMap: PdfColorMap, t: Translate): ReactNode {
  let node: ReactNode = run.text ?? '';
  const marks: Array<PdfMark> = Array.isArray(run.marks) ? run.marks : [];
  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        node = <strong className="font-bold">{node}</strong>;
        break;
      case 'italic':
        node = <em className="italic">{node}</em>;
        break;
      case 'underline':
        node = <span className="underline">{node}</span>;
        break;
      case 'strikethrough':
        node = <span className="line-through">{node}</span>;
        break;
      case 'inline-code':
        node = (
          <code className="rounded px-1 font-mono text-caption" style={{ backgroundColor: colorMap.codeBackground }}>
            {node}
          </code>
        );
        break;
      case 'highlight':
        node = (
          <mark style={{ backgroundColor: colorMap.highlight, color: colorMap.text }}>{node}</mark>
        );
        break;
      case 'subscript':
        node = <sub>{node}</sub>;
        break;
      case 'superscript':
        node = <sup>{node}</sup>;
        break;
      case 'text-style':
        node = (
          <span className={TEXT_STYLE_CLASS[mark.style ?? 'body'] ?? TEXT_STYLE_CLASS.body}>{node}</span>
        );
        break;
      case 'color':
        if (mark.color) node = <span style={{ color: mark.color }}>{node}</span>;
        break;
      case 'link':
        if (mark.href) {
          node = (
            <a
              href={mark.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: colorMap.link }}
            >
              {node}
            </a>
          );
        } else {
          node = (
            <span className="underline decoration-dotted" data-inert-link="true" title={t('inertLink')}>
              {node}
            </span>
          );
        }
        break;
    }
  }
  return <span key={key}>{node}</span>;
}

/**
 * Render a list of inline runs.
 * @param runs - Inline runs.
 * @param colorMap - Resolved colour map.
 * @param t - Component translator.
 * @returns Rendered runs.
 */
function renderInline(runs: Array<PdfInline> | undefined, colorMap: PdfColorMap, t: Translate): ReactNode {
  return (runs ?? []).map((run, index) => renderInlineRun(run, index, colorMap, t));
}

/**
 * Render nested list items.
 * @param items - List items.
 * @param ordered - Whether this level is ordered.
 * @param colorMap - Resolved colour map.
 * @param t - Component translator.
 * @returns List element.
 */
function renderListItems(
  items: Array<PdfListItem>,
  ordered: boolean,
  colorMap: PdfColorMap,
  t: Translate,
): ReactNode {
  const ListTag = ordered ? 'ol' : 'ul';
  return (
    <ListTag className={`m-0 flex flex-col gap-1 ps-5 ${ordered ? 'list-decimal' : 'list-disc'}`}>
      {(items ?? []).map((item, index) => (
        <li key={index} className="break-words">
          <span>{renderInline(item.content, colorMap, t)}</span>
          {item.children && item.children.length > 0 ? renderListItems(item.children, ordered, colorMap, t) : null}
        </li>
      ))}
    </ListTag>
  );
}

/**
 * Render a table node with header and body rows.
 * @param node - Table node.
 * @param colorMap - Resolved colour map.
 * @param t - Component translator.
 * @returns Table element.
 */
function renderTable(node: PdfTableNode, colorMap: PdfColorMap, t: Translate): ReactNode {
  return (
    <div className="w-full min-w-0 overflow-x-auto">
      <table className="w-full table-fixed border-collapse text-caption" style={{ borderColor: colorMap.border }}>
        <thead>
          <tr>
            {node.header.map((cell, index) => (
              <th
                key={index}
                scope="col"
                className="border p-2 text-start align-top font-semibold [overflow-wrap:anywhere]"
                style={{ borderColor: colorMap.border, color: colorMap.heading }}
              >
                {renderInline(cell, colorMap, t)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {node.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className="border p-2 align-top [overflow-wrap:anywhere]"
                  style={{ borderColor: colorMap.border }}
                >
                  {renderInline(cell, colorMap, t)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Render one document node according to its type.
 * @param node - Document node.
 * @param key - React key.
 * @param colorMap - Resolved colour map.
 * @param monoFamily - Declared monospace family.
 * @param t - Component translator.
 * @returns Rendered node.
 */
function renderNode(
  node: PdfNode,
  key: number,
  colorMap: PdfColorMap,
  monoFamily: string,
  t: Translate,
): ReactNode {
  switch (node.type) {
    case 'heading': {
      const Heading = node.level === 1 ? 'h2' : node.level === 2 ? 'h3' : 'h4';
      const cls = node.level === 1 ? 'text-2xl' : node.level === 2 ? 'text-xl' : 'text-lg';
      return (
        <Heading
          key={key}
          data-node-type="heading"
          className={`m-0 ${cls} font-semibold [overflow-wrap:anywhere]`}
          style={{ color: colorMap.heading }}
        >
          {renderInline(node.content, colorMap, t)}
        </Heading>
      );
    }
    case 'paragraph':
      return (
        <p key={key} data-node-type="paragraph" className="m-0 break-words">
          {renderInline(node.content, colorMap, t)}
        </p>
      );
    case 'blockquote':
      return (
        <blockquote
          key={key}
          data-node-type="blockquote"
          className="m-0 border-s-4 ps-3 italic [overflow-wrap:anywhere]"
          style={{ borderColor: colorMap.border }}
        >
          {renderInline(node.content, colorMap, t)}
        </blockquote>
      );
    case 'code-block':
      return (
        <pre
          key={key}
          data-node-type="code-block"
          data-language={node.language ?? undefined}
          className="m-0 w-full overflow-x-auto whitespace-pre-wrap break-words rounded border p-3 text-caption"
          style={{
            backgroundColor: colorMap.codeBackground,
            borderColor: colorMap.border,
            fontFamily: monoFamily,
          }}
        >
          <code>{node.code}</code>
        </pre>
      );
    case 'list':
      return (
        <div key={key} data-node-type="list">
          {renderListItems(node.items, node.ordered, colorMap, t)}
        </div>
      );
    case 'task-list':
      return (
        <ul key={key} data-node-type="task-list" className="m-0 flex list-none flex-col gap-1 p-0">
          {node.items.map((item, index) => (
            <li key={item.id || index} className="flex items-start gap-2 break-words">
              <PdfIcon name={item.checked ? 'task-checked' : 'task-unchecked'} color={colorMap.text} />
              <span className="sr-only">{t(item.checked ? 'taskDone' : 'taskOpen')}</span>
              <span>{renderInline(item.text, colorMap, t)}</span>
            </li>
          ))}
        </ul>
      );
    case 'table':
      return <div key={key} data-node-type="table">{renderTable(node, colorMap, t)}</div>;
    case 'divider':
      return (
        <hr
          key={key}
          data-node-type="divider"
          className="m-0 w-full border-0 border-t-[length:var(--border-width-hairline)]"
          style={{ borderColor: colorMap.border }}
        />
      );
    case 'image':
      if (node.available && node.src) {
        return (
          <figure key={key} data-node-type="image" className="m-0 flex flex-col gap-1">
            <img
              data-part="image"
              src={node.src}
              alt={node.alt}
              data-print-dpi={node.printDpi ?? 300}
              className="max-w-full rounded-sm"
              style={{ width: node.printWidthMm ? `${node.printWidthMm}mm` : undefined }}
            />
            {node.alt ? <figcaption className="text-caption text-text-muted">{node.alt}</figcaption> : null}
          </figure>
        );
      }
      return (
        <div
          key={key}
          data-node-type="image"
          data-part="image-fallback"
          role="img"
          aria-label={node.alt ? t('imageUnavailable', { alt: node.alt }) : t('imageUnavailableNoAlt')}
          className="flex w-full items-center gap-2 rounded border p-3 text-caption"
          style={{ borderColor: colorMap.border, backgroundColor: colorMap.codeBackground }}
        >
          <PdfIcon name="image-missing" color={colorMap.muted} />
          <span>{node.alt ? t('imageUnavailable', { alt: node.alt }) : t('imageUnavailableNoAlt')}</span>
        </div>
      );
    case 'callout': {
      const tone = node.tone in CALLOUT_ICON ? node.tone : 'info';
      const toneColor =
        tone === 'warning'
          ? colorMap.calloutWarning
          : tone === 'error'
            ? colorMap.calloutError
            : tone === 'success'
              ? colorMap.calloutSuccess
              : colorMap.calloutInfo;
      return (
        <aside
          key={key}
          data-node-type="callout"
          data-tone={tone}
          role="note"
          className="flex w-full items-start gap-2 rounded border border-s-4 p-3"
          style={{ borderColor: colorMap.border, borderInlineStartColor: toneColor }}
        >
          <PdfIcon name={CALLOUT_ICON[tone] ?? 'callout-info'} color={toneColor} />
          <span className="min-w-0 break-words">{renderInline(node.content, colorMap, t)}</span>
        </aside>
      );
    }
    case 'mention':
      return (
        <span
          key={key}
          data-node-type="mention"
          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption"
          style={{ borderColor: colorMap.border }}
          aria-label={t('mentionLabel', { name: node.name })}
        >
          <PdfIcon name="mention" color={colorMap.link} />
          <span>@{node.name}</span>
        </span>
      );
    case 'work-item':
      return (
        <div
          key={key}
          data-node-type="work-item"
          role="group"
          aria-label={t('workItemLabel', { id: node.id })}
          className="flex w-full items-start gap-2 rounded border p-3"
          style={{ borderColor: colorMap.border, backgroundColor: colorMap.codeBackground }}
        >
          <PdfIcon name="work-item" color={colorMap.muted} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-caption text-text-muted">{node.id}</span>
            <span className="break-words font-semibold">{node.title}</span>
            {node.status || node.assignee ? (
              <span className="break-words text-caption text-text-muted">
                {[node.status, node.assignee].filter(Boolean).join(' · ')}
              </span>
            ) : null}
          </div>
        </div>
      );
  }
}

/**
 * Format an ISO timestamp for the document locale, falling back to raw text.
 * @param value - ISO timestamp.
 * @param locale - BCP 47 locale.
 * @returns Localized date or original text.
 */
function formatDate(value: string, locale: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
  } catch {
    return value;
  }
}

/**
 * Format a number with Intl for the document locale, falling back to the raw digits.
 * @param value - Number to format.
 * @param locale - BCP 47 locale.
 * @returns Localized number string.
 */
function formatNumber(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return String(value);
  }
}

export const PdfExport = forwardRef<HTMLDivElement, PdfExportProps>(function PdfExport(
  {
    documentId,
    title = null,
    nodes = [],
    pageSize = 'a4',
    orientation = 'portrait',
    metadata = null,
    fonts = null,
    colorMap = null,
    locale = 'en-US',
    printDpi = null,
    empty = false,
    exporting = false,
    error = null,
    succeeded = false,
    onExport,
    onRetry,
    onEmptyAction,
    className,
    'aria-label': ariaLabel,
    ...rest
  },
  ref,
) {
  const t = translatorFor('pdf-export');
  const emptyHeadingId = useId();
  const [localExporting, setLocalExporting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSucceeded, setLocalSucceeded] = useState(false);
  const [artifact, setArtifact] = useState<PdfArtifact | null>(null);

  const nodeList = Array.isArray(nodes) ? nodes : [];
  const request = useMemo(
    () =>
      buildPdfExportRequest({
        documentId,
        title,
        nodes: nodeList,
        pageSize,
        orientation,
        metadata,
        fonts,
        colorMap,
        locale,
        printDpi,
      }),
    [documentId, title, nodeList, pageSize, orientation, metadata, fonts, colorMap, locale, printDpi],
  );
  const isEmpty = empty === true || nodeList.length === 0;
  const busy = exporting || localExporting;
  const errorText = error ?? localError;
  const done = succeeded || localSucceeded;
  const state = [
    isEmpty ? 'empty' : '',
    busy ? 'exporting' : '',
    errorText ? 'error' : '',
    done ? 'succeeded' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const regionLabel = ariaLabel ?? (title || request.title || documentId);
  const primaryFont = request.fonts[0]?.family ?? 'sans-serif';
  const monoFont =
    request.fonts.find((font) => /mono|code/i.test(font.family))?.family ??
    request.fonts[1]?.family ??
    primaryFont;

  const fail = (message: string) => {
    setLocalExporting(false);
    setLocalSucceeded(false);
    setArtifact(null);
    setLocalError(message);
  };

  const applyResult = (result: PdfExportResult) => {
    if (result && result.status === 'success' && result.artifact) {
      setLocalError(null);
      setArtifact(result.artifact);
      setLocalSucceeded(true);
      setLocalExporting(false);
      return;
    }
    const code = result?.error?.code;
    const message =
      code === 'unsupported'
        ? t('unsupportedError')
        : code === 'empty'
          ? t('emptyBody')
          : t('exportError');
    fail(message);
  };

  const runExport = () => {
    const next = buildPdfExportRequest({
      documentId,
      title,
      nodes: nodeList,
      pageSize,
      orientation,
      metadata,
      fonts,
      colorMap,
      locale,
      printDpi,
    });
    if (next.unsupported.length > 0) {
      fail(t('unsupportedError'));
      return;
    }
    if (next.content.length === 0) {
      setLocalExporting(false);
      setLocalSucceeded(false);
      setArtifact(null);
      setLocalError(null);
      return;
    }
    if (onExport) {
      let outcome: PdfExportResult | Promise<PdfExportResult> | void;
      try {
        outcome = onExport(next);
      } catch {
        fail(t('exportError'));
        return;
      }
      if (outcome && typeof (outcome as { status?: unknown }).status === 'string') {
        applyResult(outcome as PdfExportResult);
        return;
      }
      if (outcome && typeof (outcome as Promise<PdfExportResult>).then === 'function') {
        setLocalError(null);
        setLocalExporting(true);
        setLocalSucceeded(false);
        Promise.resolve(outcome as Promise<PdfExportResult>)
          .then((result) => applyResult(result))
          .catch(() => fail(t('exportError')));
        return;
      }
    }
    applyResult(buildPdfExportResult(next));
  };

  const handleRetry = () => {
    onRetry?.();
    runExport();
  };

  const handleEmptyAction = () => {
    onEmptyAction?.();
  };

  const pageCountText = formatNumber(request.pageCount || 1, request.locale);
  const metaText = `${request.page.size.toUpperCase()} · ${
    request.page.orientation === 'landscape' ? t('orientationLandscape') : t('orientationPortrait')
  } · ${t('dpiLabel', { dpi: formatNumber(request.page.printDpi, request.locale) })} · ${t('pageIndicator', {
    page: pageCountText,
    pages: pageCountText,
  })}`;
  const metadataLines: Array<string> = [];
  if (request.metadata.author) metadataLines.push(t('metadataAuthor', { value: request.metadata.author }));
  if (request.metadata.subject) metadataLines.push(t('metadataSubject', { value: request.metadata.subject }));
  const keywords = request.metadata.keywords ?? [];
  if (keywords.length > 0) {
    metadataLines.push(t('metadataKeywords', { value: keywords.join(', ') }));
  }
  if (request.metadata.createdAt) {
    metadataLines.push(t('metadataCreated', { value: formatDate(request.metadata.createdAt, request.locale) }));
  }
  const statusText = busy
    ? t('exporting')
    : artifact
      ? t('exportedFile', { file: artifact.fileName })
      : done
        ? t('exported')
        : '';

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={regionLabel}
      data-ui="pdf-export"
      data-part="root"
      data-state={state}
      data-page-size={request.page.size}
      data-orientation={request.page.orientation}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      <div data-part="header" className={HEADER}>
        <h2 data-part="title" className={TITLE}>
          {request.title}
        </h2>
        <span data-part="meta" className={META}>
          {metaText}
        </span>
        <div data-part="metadata" className={META}>
          {metadataLines.length > 0 ? metadataLines.join(' · ') : t('metadataNone')}
        </div>
        <div data-part="fonts" className={META}>
          {t('fontsLabel')}{' '}
          {request.fonts
            .map(
              (font) =>
                `${font.family} (${font.weights.join(', ')}${font.italics ? ` ${t('fontItalic')}` : ''})`,
            )
            .join(' · ')}
        </div>
        <div data-part="color-map" className={PANEL}>
          {Object.entries(request.colorMap).map(([role, color]) => (
            <span
              key={role}
              data-part="swatch"
              title={role}
              aria-label={role}
              role="img"
              className={SWATCH}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div
        data-part="status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        hidden={statusText === ''}
        className="w-full break-words text-caption text-text-muted"
      >
        {statusText}
      </div>

      <div data-part="error" role="alert" hidden={!errorText} className={NOTICE}>
        {errorText}
      </div>

      <div
        data-part="empty"
        role="group"
        aria-labelledby={emptyHeadingId}
        hidden={!isEmpty}
        className={EMPTY}
      >
        <h3 id={emptyHeadingId} data-part="empty-heading" className="m-0 text-body font-semibold text-text-heading">
          {t('emptyHeading')}
        </h3>
        <p data-part="empty-body" className="m-0 break-words text-body text-text-muted">
          {t('emptyBody')}
        </p>
        <Button
          {...PART.emptyAction}
          variant="primary"
          hidden={!isEmpty}
          className={CONTROL}
          onActivate={handleEmptyAction}
        >
          {t('emptyAction')}
        </Button>
      </div>

      <div data-part="content" hidden={isEmpty} className="flex w-full min-w-0 flex-col gap-4">
        {isEmpty
          ? null
          : request.pages.map((pageNodes, pageIndex) => (
              <section
                key={pageIndex}
                data-part="page"
                className={PAGE}
                style={{
                  minHeight: `${Math.round((request.page.heightMm / request.page.widthMm) * 600)}px`,
                  backgroundColor: request.colorMap.surface,
                  color: request.colorMap.text,
                  fontFamily: primaryFont,
                }}
              >
                {pageNodes.map((node, nodeIndex) =>
                  renderNode(node, nodeIndex, request.colorMap, monoFont, t),
                )}
                <span data-part="page-number" className={PAGE_NUMBER}>
                  {t('pageIndicator', {
                    page: formatNumber(pageIndex + 1, request.locale),
                    pages: formatNumber(request.pageCount, request.locale),
                  })}
                </span>
              </section>
            ))}
      </div>

      <div data-part="toolbar" className={TOOLBAR}>
        <Button
          {...PART.trigger}
          variant="primary"
          disabled={isEmpty || busy}
          className={CONTROL}
          onActivate={runExport}
        >
          {busy ? t('exportingButton') : t('exportTrigger')}
        </Button>
        <Button
          {...PART.retry}
          variant="outline"
          hidden={!errorText}
          className={CONTROL}
          onActivate={handleRetry}
        >
          {t('retry')}
        </Button>
        {artifact ? (
          <span className="break-words text-caption text-text-muted">
            {t('artifactMeta', {
              file: artifact.fileName,
              pages: formatNumber(artifact.pageCount, request.locale),
            })}
          </span>
        ) : null}
      </div>
    </div>
  );
});

export type {
  PdfArtifact,
  PdfCalloutNode,
  PdfCodeBlockNode,
  PdfColorMap,
  PdfDividerNode,
  PdfExportError,
  PdfExportInput,
  PdfExportRequest,
  PdfExportResult,
  PdfFont,
  PdfHeadingNode,
  PdfIconName,
  PdfImageNode,
  PdfInline,
  PdfListItem,
  PdfListNode,
  PdfMark,
  PdfMarkType,
  PdfMentionNode,
  PdfMetadata,
  PdfNode,
  PdfOrientation,
  PdfPageSize,
  PdfPageSpec,
  PdfParagraphNode,
  PdfTableNode,
  PdfTaskItem,
  PdfTaskListNode,
  PdfTextStyle,
  PdfWorkItemNode,
} from './exportRequest';
