/** Story data for AttachmentUploader. */
import type { UploadFile } from '../editor-shell/model';

export const FILES: Array<UploadFile> = [
  { id: 'img1', name: 'diagram.png', size: 184320, type: 'image/png', state: 'uploaded', progress: 100, error: null, url: 'https://example.com/diagram.png' },
  { id: 'doc1', name: 'spec.pdf', size: 20480, type: 'application/pdf', state: 'error', progress: 0, error: 'Upload failed. Try again.', url: null },
  { id: 'doc2', name: 'report.docx', size: 51200, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', state: 'uploading', progress: 60, error: null, url: null },
];

const base = {
  files: FILES,
  accept: ['image/*', 'application/pdf'],
  maxSize: 5 * 1024 * 1024,
  align: 'left' as const,
  loading: false,
  error: null,
  dropTarget: false,
  disabled: false,
  readOnly: false,
  fullscreen: false,
  pageListeners: false,
  ariaLabel: 'Attachments',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { ...base, loading: true },
  error: { ...base, error: 'Upload is unavailable right now.' },
  'drop-target': { ...base, dropTarget: true },
  disabled: { ...base, disabled: true },
  'read-only': { ...base, readOnly: true },
  fullscreen: { ...base, fullscreen: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    ...base,
    files: [{ ...FILES[0]!, name: 'a-very-long-file-name-with-many-sections-and-details-that-needs-truncation.png' }],
  },
  emoji: { ...base, files: [{ ...FILES[0]!, name: '\u{1F680} launch.png' }] },
  diacritics: { ...base, files: [{ ...FILES[0]!, name: 'Ação-configuração.png' }] },
};

export const apiBase = '/api';
