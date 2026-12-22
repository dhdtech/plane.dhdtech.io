/** Story data for AttachmentsWidget. */
export const ATTACHMENTS = [
  { id: 'a1', name: 'wireframe.png', type: 'image/png', size: 184320, uploadedAt: '2026-03-01T10:00:00.000Z', url: 'https://example.com/wireframe.png' },
  { id: 'a2', name: 'spec.pdf', type: 'application/pdf', size: 524288, uploadedAt: '2026-03-02T10:00:00.000Z', url: 'https://example.com/spec.pdf' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { attachments: ATTACHMENTS, allowedTypes: ['image/png', 'image/jpeg', 'application/pdf'], maxSize: 10485760 },
  loading: { loading: true },
  error: { error: 'Upload failed. Retry.' },
  empty: { attachments: [] },
  'drop-target': { dropTarget: true },
  rejected: { rejected: 'Unsupported file type or size: notes.txt' },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
