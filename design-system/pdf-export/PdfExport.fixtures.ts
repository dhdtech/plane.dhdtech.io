/** Story data for PdfExport; generated stories read these exports only. */
import type {
  PdfColorMap,
  PdfExportRequest,
  PdfExportResult,
  PdfFont,
  PdfMetadata,
  PdfNode,
} from './exportRequest';

const IMAGE_DATA =
  'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22900%22%20height%3D%22300%22%3E%3Crect%20width%3D%22900%22%20height%3D%22300%22%20fill%3D%22%23e2e8f0%22%2F%3E%3C%2Fsvg%3E';

const FONTS: Array<PdfFont> = [
  { family: 'Inter', weights: [400, 600, 700], italics: true },
  { family: 'JetBrains Mono', weights: [400, 700], italics: false },
];

const COLOR_MAP: PdfColorMap = {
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

const METADATA: PdfMetadata = {
  title: 'Quarterly planning report',
  author: 'Ana Lima',
  subject: 'Portfolio review',
  keywords: ['quarterly', 'planning', 'portfolio'],
  createdAt: '2026-03-04T09:15:00.000Z',
  locale: 'en-US',
};

const NODES: Array<PdfNode> = [
  { type: 'heading', level: 1, content: [{ text: 'Quarterly planning report' }] },
  {
    type: 'paragraph',
    content: [
      { text: 'Bold lead ' , marks: [{ type: 'bold' }] },
      { text: 'with ' , marks: [] },
      { text: 'italic' , marks: [{ type: 'italic' }] },
      { text: ', ' , marks: [] },
      { text: 'underlined' , marks: [{ type: 'underline' }] },
      { text: ', ' , marks: [] },
      { text: 'struck' , marks: [{ type: 'strikethrough' }] },
      { text: ', ' , marks: [] },
      { text: 'code()' , marks: [{ type: 'inline-code' }] },
      { text: ', ' , marks: [] },
      { text: 'safe link' , marks: [{ type: 'link', href: 'https://example.com/plan' }] },
      { text: ', ' , marks: [] },
      { text: 'unsafe link' , marks: [{ type: 'link', href: 'javascript:alert(1)' }] },
      { text: ', ' , marks: [] },
      { text: 'heading style' , marks: [{ type: 'text-style', style: 'heading' }] },
      { text: ', ' , marks: [] },
      { text: 'highlighted' , marks: [{ type: 'highlight' }] },
      { text: ', H' , marks: [] },
      { text: '2' , marks: [{ type: 'subscript' }] },
      { text: 'O and x' , marks: [] },
      { text: '2' , marks: [{ type: 'superscript' }] },
      { text: ', ' , marks: [] },
      { text: 'custom colour' , marks: [{ type: 'color', color: '#0f766e' }] },
    ],
  },
  { type: 'heading', level: 2, content: [{ text: 'Summary' }] },
  {
    type: 'blockquote',
    content: [{ text: 'A short quotation that stays beside its rule and wraps without clipping.' }],
  },
  {
    type: 'code-block',
    language: 'typescript',
    code: 'const request = buildPdfExportRequest({ documentId: "doc-1", nodes });\nexport(request);',
  },
  {
    type: 'list',
    ordered: true,
    items: [
      { content: [{ text: 'First step' }], children: [{ content: [{ text: 'Nested follow-up' }] }] },
      { content: [{ text: 'Second step' }] },
    ],
  },
  {
    type: 'task-list',
    items: [
      { id: 'task-1', text: [{ text: 'Confirm the reviewer' }], checked: true },
      { id: 'task-2', text: [{ text: 'Send the export' }], checked: false },
    ],
  },
  {
    type: 'table',
    header: [[{ text: 'Area' }], [{ text: 'Owner' }], [{ text: 'Status' }]],
    rows: [
      [[{ text: 'Portfolio' }], [{ text: 'Ana Lima' }], [{ text: 'Approved' }]],
      [[{ text: 'Renewals' }], [{ text: 'Bruno Costa' }], [{ text: 'In review' }]],
    ],
  },
  { type: 'divider' },
  {
    type: 'image',
    src: IMAGE_DATA,
    alt: 'Quarterly portfolio chart',
    widthPx: 900,
    heightPx: 300,
    available: true,
  },
  {
    type: 'image',
    src: 'https://example.invalid/chart.png',
    alt: 'Unavailable chart',
    available: false,
  },
  { type: 'callout', tone: 'info', content: [{ text: 'Figures are reported in the document locale.' }] },
  { type: 'callout', tone: 'warning', content: [{ text: 'One regional renewal is still unconfirmed.' }] },
  { type: 'mention', name: 'Ana Lima' },
  { type: 'work-item', id: 'PLANE-13', title: 'Live collaboration coverage', status: 'In progress', assignee: 'Ana Lima' },
];

const base: Record<string, unknown> = {
  documentId: 'doc-1',
  title: 'Quarterly planning report',
  nodes: NODES,
  pageSize: 'a4',
  orientation: 'portrait',
  metadata: METADATA,
  fonts: FONTS,
  colorMap: COLOR_MAP,
  locale: 'en-US',
  printDpi: 300,
  empty: false,
  exporting: false,
  error: null,
  succeeded: false,
};

const LONG_NODES: Array<PdfNode> = Array.from({ length: 48 }, (_, index) => ({
  type: 'paragraph' as const,
  content: [
    {
      text: `Section ${index + 1}. This long document paragraph is written to wrap across lines so pagination can split the document cleanly across pages without clipping or overlapping content.`,
    },
  ],
}));

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  empty: { ...base, empty: true, nodes: [] },
  exporting: { ...base, exporting: true },
  error: { ...base, error: 'Could not export this document to PDF.' },
  succeeded: { ...base, succeeded: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-document': { ...base, nodes: LONG_NODES },
  'long-text': { ...base, title: 'Quarterly planning report across every regional portfolio including auditor remarks and renewal commitments' },
  emoji: { ...base, title: '📄 Quarterly planning report' },
  diacritics: { ...base, title: 'Relatório trimestral — ação e revisão' },
  rtl: { ...base, title: 'التقرير الربع سنوي' },
  landscape: { ...base, orientation: 'landscape', pageSize: 'letter' },
  'pt-br': { ...base, locale: 'pt-BR', metadata: { ...METADATA, locale: 'pt-BR' } },
};

/** Example successful export result used by consumer tests. */
export const sampleSuccess: PdfExportResult = {
  status: 'success',
  artifact: {
    fileName: 'quarterly-planning-report.pdf',
    mimeType: 'application/pdf',
    byteLength: 4096,
    pageCount: 2,
    page: { size: 'a4', orientation: 'portrait', widthMm: 210, heightMm: 297, printDpi: 300 },
  },
  error: null,
};

/** Example request accepted by the export callback. */
export const sampleRequest = (request: PdfExportRequest): PdfExportRequest => request;
