/** Story data for GlobalModals. */
const noop = () => undefined;

const base = {
  modal: 'none',
  version: '1.2.0',
  timezone: 'UTC',
  now: '2026-03-02T10:00:00Z',
  currentEmail: 'ada@example.com',
  emailError: null,
  imageSrc: 'https://example.com/avatar.png',
  uploadError: null,
  allowedTypes: ['image/png', 'image/jpeg', 'image/webp'],
  maxSizeBytes: 2048000,
  assistantMessages: [
    { id: 'm1', role: 'assistant', text: 'How can I help with Northwind App?' },
  ],
  changelog: {
    version: '1.2.0',
    title: 'Design system release',
    body: 'New screen components are available.',
    publishedAt: '2026-03-01',
    entries: ['Added billing plans UI', 'Added stickies board'],
    footer: 'Thanks for using Plane.',
  },
  loading: false,
  error: false,
  disabled: false,
  onModalChange: noop,
  onEmailSubmit: noop,
  onUpload: noop,
  onAssistantSend: noop,
  onAssistantClose: noop,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  loading: { loading: true },
  error: { error: true },
  disabled: { disabled: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
