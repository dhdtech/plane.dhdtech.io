/**
 * PDF export contract: structured document types, safe link and colour normalisation,
 * page geometry, pagination and the export request/result builders.
 * No network calls and no external PDF service are involved.
 */

export type PdfPageSize = 'a4' | 'letter' | 'legal' | 'a3';
export type PdfOrientation = 'portrait' | 'landscape';
export type PdfMarkType =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'inline-code'
  | 'link'
  | 'text-style'
  | 'highlight'
  | 'subscript'
  | 'superscript'
  | 'color';
export type PdfTextStyle = 'body' | 'caption' | 'heading' | 'mono';
export type PdfCalloutTone = 'info' | 'warning' | 'error' | 'success';

export interface PdfMark {
  type: PdfMarkType;
  href?: string | null;
  style?: PdfTextStyle | null;
  color?: string | null;
}

export interface PdfInline {
  text: string;
  marks?: Array<PdfMark>;
}

export interface PdfListItem {
  content: Array<PdfInline>;
  children?: Array<PdfListItem>;
}

export interface PdfTaskItem {
  id: string;
  text: Array<PdfInline>;
  checked: boolean;
}

export interface PdfHeadingNode {
  type: 'heading';
  level: 1 | 2 | 3;
  content: Array<PdfInline>;
}

export interface PdfParagraphNode {
  type: 'paragraph';
  content: Array<PdfInline>;
}

export interface PdfBlockquoteNode {
  type: 'blockquote';
  content: Array<PdfInline>;
}

export interface PdfCodeBlockNode {
  type: 'code-block';
  language?: string | null;
  code: string;
}

export interface PdfListNode {
  type: 'list';
  ordered: boolean;
  items: Array<PdfListItem>;
}

export interface PdfTaskListNode {
  type: 'task-list';
  items: Array<PdfTaskItem>;
}

export interface PdfTableNode {
  type: 'table';
  header: Array<Array<PdfInline>>;
  rows: Array<Array<Array<PdfInline>>>;
}

export interface PdfDividerNode {
  type: 'divider';
}

export interface PdfImageNode {
  type: 'image';
  src: string;
  alt: string;
  widthPx?: number | null;
  heightPx?: number | null;
  available?: boolean | null;
  printDpi?: number | null;
  printWidthMm?: number | null;
  printHeightMm?: number | null;
}

export interface PdfCalloutNode {
  type: 'callout';
  tone: PdfCalloutTone;
  content: Array<PdfInline>;
}

export interface PdfMentionNode {
  type: 'mention';
  name: string;
  id?: string | null;
}

export interface PdfWorkItemNode {
  type: 'work-item';
  id: string;
  title: string;
  status?: string | null;
  assignee?: string | null;
}

export type PdfNode =
  | PdfHeadingNode
  | PdfParagraphNode
  | PdfBlockquoteNode
  | PdfCodeBlockNode
  | PdfListNode
  | PdfTaskListNode
  | PdfTableNode
  | PdfDividerNode
  | PdfImageNode
  | PdfCalloutNode
  | PdfMentionNode
  | PdfWorkItemNode;

export interface PdfMetadata {
  title: string;
  author?: string | null;
  subject?: string | null;
  keywords?: Array<string>;
  createdAt?: string | null;
  locale?: string | null;
}

export interface PdfFont {
  family: string;
  weights: Array<number>;
  italics: boolean;
}

export interface PdfColorMap {
  text: string;
  heading: string;
  muted: string;
  link: string;
  border: string;
  surface: string;
  highlight: string;
  codeBackground: string;
  calloutInfo: string;
  calloutWarning: string;
  calloutError: string;
  calloutSuccess: string;
}

export interface PdfPageSpec {
  size: PdfPageSize;
  orientation: PdfOrientation;
  widthMm: number;
  heightMm: number;
  printDpi: number;
}

export interface PdfExportInput {
  documentId: string;
  title?: string | null;
  nodes: Array<PdfNode>;
  pageSize?: PdfPageSize;
  orientation?: PdfOrientation;
  metadata?: PdfMetadata | null;
  fonts?: Array<PdfFont> | null;
  colorMap?: PdfColorMap | null;
  locale?: string | null;
  printDpi?: number | null;
}

export interface PdfExportRequest {
  format: 'pdf';
  documentId: string;
  title: string;
  page: PdfPageSpec;
  metadata: PdfMetadata;
  fonts: Array<PdfFont>;
  colorMap: PdfColorMap;
  locale: string;
  content: Array<PdfNode>;
  pages: Array<Array<PdfNode>>;
  pageCount: number;
  links: Array<string>;
  icons: Array<string>;
  unsupported: Array<string>;
}

export interface PdfArtifact {
  fileName: string;
  mimeType: 'application/pdf';
  byteLength: number;
  pageCount: number;
  page: PdfPageSpec;
}

export interface PdfExportError {
  code: 'empty' | 'unsupported' | 'export-failed';
  message: string;
}

export interface PdfExportResult {
  status: 'success' | 'error';
  artifact: PdfArtifact | null;
  error: PdfExportError | null;
}

export const DEFAULT_PRINT_DPI = 300;

export const DEFAULT_FONTS: Array<PdfFont> = [
  { family: 'Inter', weights: [400, 500, 700], italics: true },
  { family: 'JetBrains Mono', weights: [400, 700], italics: false },
];

export const DEFAULT_COLOR_MAP: PdfColorMap = {
  text: 'var(--color-text-body)',
  heading: 'var(--color-text-heading)',
  muted: 'var(--color-text-muted)',
  link: 'var(--color-text-link)',
  border: 'var(--color-border-default)',
  surface: 'var(--color-surface-raised)',
  highlight: 'var(--color-surface-selected)',
  codeBackground: 'var(--color-surface-sunken)',
  calloutInfo: 'var(--color-info)',
  calloutWarning: 'var(--color-warning)',
  calloutError: 'var(--color-error)',
  calloutSuccess: 'var(--color-success)',
};

/** The PDF icon set; every glyph is a 24x24 stroke path rendered from this map. */
export const PDF_ICONS = {
  'task-checked': 'M20 6 9 17l-5-5',
  'task-unchecked': 'M5 5h14v14H5z',
  'callout-info': 'M12 8v4m0 4h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
  'callout-warning': 'M12 9v4m0 4h.01M10.3 3.9 2.4 17.5a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  'callout-error': 'M15 9l-6 6m0-6 6 6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
  'callout-success': 'M20 6 9 17l-5-5',
  mention: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1',
  'work-item': 'M4 4h16v16H4zM8 12h8M8 8h8',
  'image-missing': 'M3 3l18 18M10.5 10.5a2 2 0 0 0 3 2.5M21 15l-5-5L5 21M3 5v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2Z',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  pdf: 'M6 2h9l5 5v15H6zM15 2v5h5',
} as const;

export type PdfIconName = keyof typeof PDF_ICONS;

const PAGE_MM: Record<PdfPageSize, { width: number; height: number }> = {
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
  legal: { width: 215.9, height: 355.6 },
  a3: { width: 297, height: 420 },
};

const NODE_TYPES: ReadonlySet<string> = new Set([
  'heading',
  'paragraph',
  'blockquote',
  'code-block',
  'list',
  'task-list',
  'table',
  'divider',
  'image',
  'callout',
  'mention',
  'work-item',
]);

const MARK_TYPES: ReadonlySet<string> = new Set([
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'inline-code',
  'link',
  'text-style',
  'highlight',
  'subscript',
  'superscript',
  'color',
]);

const TEXT_STYLES: ReadonlySet<string> = new Set(['body', 'caption', 'heading', 'mono']);
const CALLOUT_TONES: ReadonlySet<string> = new Set(['info', 'warning', 'error', 'success']);

/**
 * Allow only safe link protocols for active anchors; everything else becomes inert text.
 * @param href - Candidate link target.
 * @returns The trimmed href when safe, otherwise null.
 */
export function safeHref(href: string | null | undefined): string | null {
  if (typeof href !== 'string') return null;
  const value = href.trim();
  if (!value || /[\u0000-\u001F\u007F\s]/.test(value)) return null;
  if (value.startsWith('//')) return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:' || url.protocol === 'tel:') {
      return value;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validate a host-supplied colour/token value so it cannot escape an inline style declaration.
 * @param value - Candidate colour.
 * @returns The value when it matches the allowlist, otherwise null.
 */
export function safeColor(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120) return null;
  if (!/^[#a-zA-Z0-9(),.%\s/-]+$/.test(trimmed)) return null;
  if (!/^(#|rgb\(|rgba\(|hsl\(|hsla\(|var\(--|color-mix\()/.test(trimmed)) return null;
  return trimmed;
}

/**
 * Host-supplied images must already be local data or object URLs; the library never fetches.
 * @param src - Image source.
 * @returns True when rendering the source cannot issue a network request.
 */
export function isHostSuppliedImageSrc(src: string | null | undefined): boolean {
  if (typeof src !== 'string') return false;
  return /^(data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);|blob:)/i.test(src.trim());
}

/**
 * Resolve page dimensions in millimetres for a size and orientation.
 * @param size - Page size token.
 * @param orientation - Page orientation.
 * @returns Width and height in millimetres.
 */
export function pageDimensions(size: PdfPageSize, orientation: PdfOrientation): { widthMm: number; heightMm: number } {
  const base = PAGE_MM[size] ?? PAGE_MM.a4;
  return orientation === 'landscape'
    ? { widthMm: base.height, heightMm: base.width }
    : { widthMm: base.width, heightMm: base.height };
}

const normalizeColorMap = (overrides: PdfColorMap | null | undefined): PdfColorMap => {
  const out: PdfColorMap = { ...DEFAULT_COLOR_MAP };
  if (!overrides) return out;
  for (const key of Object.keys(DEFAULT_COLOR_MAP) as Array<keyof PdfColorMap>) {
    const value = safeColor(overrides[key]);
    if (value) out[key] = value;
  }
  return out;
};

const normalizeFonts = (fonts: Array<PdfFont> | null | undefined): Array<PdfFont> => {
  const list = Array.isArray(fonts) ? fonts : [];
  const clean: Array<PdfFont> = [];
  for (const font of list) {
    if (!font || typeof font.family !== 'string') continue;
    const family = font.family.replace(/[^a-zA-Z0-9 _-]/g, '').trim();
    if (!family) continue;
    const weights = (Array.isArray(font.weights) ? font.weights : [400])
      .map((weight) => Number(weight))
      .filter((weight) => Number.isFinite(weight) && weight >= 100 && weight <= 900);
    clean.push({ family, weights: weights.length ? [...new Set(weights)].sort((a, b) => a - b) : [400], italics: Boolean(font.italics) });
  }
  return clean.length ? clean : DEFAULT_FONTS.map((font) => ({ ...font, weights: [...font.weights] }));
};

/**
 * Normalise inline runs, sanitising links and colour marks.
 * @param inline - Inline runs.
 * @param links - Accumulator of safe link hrefs.
 * @param unsupported - Accumulator of unsupported feature codes.
 * @returns Normalised inline runs.
 */
function normalizeInline(
  inline: Array<PdfInline> | undefined,
  links: Set<string>,
  unsupported: Set<string>,
): Array<PdfInline> {
  if (!Array.isArray(inline)) return [];
  return inline.map((run) => {
    const marks: Array<PdfMark> = [];
    for (const mark of run?.marks ?? []) {
      if (!mark || !MARK_TYPES.has(mark.type)) {
        unsupported.add(`mark:${String(mark?.type ?? 'unknown')}`);
        continue;
      }
      if (mark.type === 'link') {
        const href = safeHref(mark.href);
        if (href) links.add(href);
        marks.push({ type: 'link', href });
        continue;
      }
      if (mark.type === 'text-style') {
        const style = mark.style && TEXT_STYLES.has(mark.style) ? mark.style : 'body';
        marks.push({ type: 'text-style', style });
        continue;
      }
      if (mark.type === 'color') {
        marks.push({ type: 'color', color: safeColor(mark.color) });
        continue;
      }
      marks.push({ type: mark.type });
    }
    return { text: typeof run?.text === 'string' ? run.text : '', marks };
  });
}

const normalizeListItems = (
  items: Array<PdfListItem> | undefined,
  links: Set<string>,
  unsupported: Set<string>,
): Array<PdfListItem> =>
  (Array.isArray(items) ? items : []).map((item) => ({
    content: normalizeInline(item?.content, links, unsupported),
    children: normalizeListItems(item?.children, links, unsupported),
  }));

/**
 * Normalise and validate document nodes for export.
 * @param nodes - Document nodes.
 * @param dpi - Print DPI.
 * @param links - Safe link accumulator.
 * @param icons - Used icon accumulator.
 * @param unsupported - Unsupported feature accumulator.
 * @returns Normalised nodes.
 */
function normalizeNodes(
  nodes: Array<PdfNode>,
  dpi: number,
  links: Set<string>,
  icons: Set<string>,
  unsupported: Set<string>,
): Array<PdfNode> {
  const out: Array<PdfNode> = [];
  for (const node of nodes ?? []) {
    if (!node || typeof node !== 'object' || !NODE_TYPES.has((node as { type?: string }).type ?? '')) {
      unsupported.add(`node:${String((node as { type?: string } | null)?.type ?? 'unknown')}`);
      continue;
    }
    switch (node.type) {
      case 'heading': {
        const level = node.level === 1 || node.level === 2 ? node.level : 3;
        out.push({ type: 'heading', level, content: normalizeInline(node.content, links, unsupported) });
        break;
      }
      case 'paragraph':
        out.push({ type: 'paragraph', content: normalizeInline(node.content, links, unsupported) });
        break;
      case 'blockquote':
        out.push({ type: 'blockquote', content: normalizeInline(node.content, links, unsupported) });
        break;
      case 'code-block':
        out.push({ type: 'code-block', language: node.language ?? null, code: typeof node.code === 'string' ? node.code : '' });
        break;
      case 'list':
        out.push({ type: 'list', ordered: Boolean(node.ordered), items: normalizeListItems(node.items, links, unsupported) });
        break;
      case 'task-list': {
        const items = (Array.isArray(node.items) ? node.items : []).map((item) => {
          icons.add(item?.checked ? 'task-checked' : 'task-unchecked');
          return {
            id: String(item?.id ?? ''),
            text: normalizeInline(item?.text, links, unsupported),
            checked: Boolean(item?.checked),
          };
        });
        out.push({ type: 'task-list', items });
        break;
      }
      case 'table': {
        const header = (Array.isArray(node.header) ? node.header : []).map((cell) =>
          normalizeInline(cell, links, unsupported),
        );
        const rows = (Array.isArray(node.rows) ? node.rows : []).map((row) =>
          (Array.isArray(row) ? row : []).map((cell) => normalizeInline(cell, links, unsupported)),
        );
        out.push({ type: 'table', header, rows });
        break;
      }
      case 'divider':
        out.push({ type: 'divider' });
        break;
      case 'image': {
        const available = node.available !== false && isHostSuppliedImageSrc(node.src);
        if (!available) icons.add('image-missing');
        const widthPx = typeof node.widthPx === 'number' && node.widthPx > 0 ? node.widthPx : null;
        const heightPx = typeof node.heightPx === 'number' && node.heightPx > 0 ? node.heightPx : null;
        out.push({
          type: 'image',
          src: available ? node.src : '',
          alt: typeof node.alt === 'string' ? node.alt : '',
          widthPx,
          heightPx,
          available,
          printDpi: dpi,
          printWidthMm: widthPx != null ? Math.round((widthPx / dpi) * 25.4 * 10) / 10 : null,
          printHeightMm: heightPx != null ? Math.round((heightPx / dpi) * 25.4 * 10) / 10 : null,
        });
        break;
      }
      case 'callout': {
        const tone = node.tone && CALLOUT_TONES.has(node.tone) ? node.tone : 'info';
        icons.add(`callout-${tone}`);
        out.push({ type: 'callout', tone, content: normalizeInline(node.content, links, unsupported) });
        break;
      }
      case 'mention':
        icons.add('mention');
        out.push({ type: 'mention', name: String(node.name ?? ''), id: node.id ?? null });
        break;
      case 'work-item':
        icons.add('work-item');
        out.push({
          type: 'work-item',
          id: String(node.id ?? ''),
          title: String(node.title ?? ''),
          status: node.status ?? null,
          assignee: node.assignee ?? null,
        });
        break;
    }
  }
  // Any active link also records the link glyph in the export icon set.
  if (links.size > 0) icons.add('link');
  return out;
}

const inlineText = (inline: Array<PdfInline> | undefined): string =>
  (inline ?? []).map((run) => run.text ?? '').join('');

/**
 * Estimate how many layout lines a node consumes on a page.
 * @param node - Normalised node.
 * @param charsPerLine - Characters that fit one line at the page width.
 * @returns Estimated line count.
 */
function estimateLines(node: PdfNode, charsPerLine: number): number {
  switch (node.type) {
    case 'heading':
      return 2;
    case 'paragraph':
    case 'blockquote':
      return Math.max(1, Math.ceil(inlineText(node.content).length / charsPerLine)) + 1;
    case 'callout':
      return Math.max(1, Math.ceil(inlineText(node.content).length / charsPerLine)) + 2;
    case 'code-block': {
      const lines = (node.code ?? '').split('\n').length;
      return Math.max(1, Math.ceil(lines * 0.9)) + 1;
    }
    case 'list':
      return node.items.length + 1;
    case 'task-list':
      return node.items.length + 1;
    case 'table':
      return Math.max(1, node.rows.length + 1) + 1;
    case 'divider':
      return 1;
    case 'image':
      return node.available ? 10 : 4;
    case 'mention':
    case 'work-item':
      return 2;
  }
}

/**
 * Split top-level nodes across pages without clipping or overlap.
 * @param nodes - Normalised nodes.
 * @param widthMm - Page width.
 * @param heightMm - Page height.
 * @returns One array of nodes per page.
 */
export function paginatePdfNodes(nodes: Array<PdfNode>, widthMm: number, heightMm: number): Array<Array<PdfNode>> {
  if (nodes.length === 0) return [];
  const usableWidth = Math.max(60, widthMm - 28);
  const usableHeight = Math.max(60, heightMm - 32);
  const charsPerLine = Math.max(24, Math.floor(usableWidth / 2.1));
  const linesPerPage = Math.max(8, Math.floor(usableHeight / 5.5));
  const pages: Array<Array<PdfNode>> = [];
  let current: Array<PdfNode> = [];
  let used = 0;
  for (const node of nodes) {
    const lines = estimateLines(node, charsPerLine);
    if (current.length > 0 && used + lines > linesPerPage) {
      pages.push(current);
      current = [];
      used = 0;
    }
    current.push(node);
    used += lines;
  }
  if (current.length > 0) pages.push(current);
  return pages;
}

/**
 * Build the declared PDF export request from document content and options.
 * @param input - Document content, page options, metadata, fonts and colour map.
 * @returns The normalised export request.
 */
export function buildPdfExportRequest(input: PdfExportInput): PdfExportRequest {
  const unsupported = new Set<string>();
  const links = new Set<string>();
  const icons = new Set<string>();
  const size = input.pageSize && input.pageSize in PAGE_MM ? input.pageSize : 'a4';
  if (input.pageSize && !(input.pageSize in PAGE_MM)) unsupported.add(`page-size:${String(input.pageSize)}`);
  const orientation: PdfOrientation = input.orientation === 'landscape' ? 'landscape' : 'portrait';
  if (input.orientation && input.orientation !== 'portrait' && input.orientation !== 'landscape') {
    unsupported.add(`orientation:${String(input.orientation)}`);
  }
  const dpi =
    typeof input.printDpi === 'number' && Number.isFinite(input.printDpi) && input.printDpi >= 72 && input.printDpi <= 1200
      ? Math.round(input.printDpi)
      : DEFAULT_PRINT_DPI;
  const dims = pageDimensions(size, orientation);
  const page: PdfPageSpec = { size, orientation, widthMm: dims.widthMm, heightMm: dims.heightMm, printDpi: dpi };
  const content = normalizeNodes(Array.isArray(input.nodes) ? input.nodes : [], dpi, links, icons, unsupported);
  const pages = paginatePdfNodes(content, page.widthMm, page.heightMm);
  const locale = typeof input.locale === 'string' && input.locale.trim() ? input.locale.trim() : 'en-US';
  const meta = input.metadata ?? null;
  const metadata: PdfMetadata = {
    title: meta?.title?.trim() || input.title?.trim() || input.documentId || 'Untitled',
    author: meta?.author ?? null,
    subject: meta?.subject ?? null,
    keywords: Array.isArray(meta?.keywords) ? meta!.keywords.map(String) : [],
    createdAt: meta?.createdAt ?? null,
    locale: meta?.locale ?? locale,
  };
  return {
    format: 'pdf',
    documentId: input.documentId,
    title: metadata.title,
    page,
    metadata,
    fonts: normalizeFonts(input.fonts),
    colorMap: normalizeColorMap(input.colorMap),
    locale,
    content,
    pages,
    pageCount: pages.length,
    links: [...links],
    icons: [...icons],
    unsupported: [...unsupported],
  };
}

const sanitizeFileName = (value: string): string => {
  const cleaned = value
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || 'document';
};

/**
 * Resolve the deterministic local export result for a request.
 * @param request - Normalised export request.
 * @returns Success with an artifact descriptor, or an error with no artifact.
 */
export function buildPdfExportResult(request: PdfExportRequest): PdfExportResult {
  if (request.unsupported.length > 0) {
    return {
      status: 'error',
      artifact: null,
      error: { code: 'unsupported', message: 'This document contains content that cannot be exported.' },
    };
  }
  if (request.content.length === 0) {
    return {
      status: 'error',
      artifact: null,
      error: { code: 'empty', message: 'There is no content to export.' },
    };
  }
  const byteLength = Math.max(1024, request.pageCount * 512 + JSON.stringify(request.content).length);
  return {
    status: 'success',
    artifact: {
      fileName: `${sanitizeFileName(request.title || request.documentId)}.pdf`,
      mimeType: 'application/pdf',
      byteLength,
      pageCount: request.pageCount,
      page: request.page,
    },
    error: null,
  };
}

/**
 * Build an error result with no partial artifact.
 * @param code - Error code.
 * @returns A failure result with a safe message.
 */
export function buildPdfExportError(code: PdfExportError['code']): PdfExportResult {
  const messages: Record<PdfExportError['code'], string> = {
    empty: 'There is no content to export.',
    unsupported: 'This document contains content that cannot be exported.',
    'export-failed': 'The PDF export could not be completed.',
  };
  return { status: 'error', artifact: null, error: { code, message: messages[code] } };
}
