/** Story data for LiteEditor. */
import type { Option } from '../types';
import type { UploadFile } from '../editor-shell/model';

const ACCESS: Array<Option> = [
  { value: 'private', label: 'Private', icon: 'lock', disabled: false },
  { value: 'public', label: 'Public', icon: 'globe', disabled: false },
];

const FILES: Array<UploadFile> = [
  { id: 'f1', name: 'spec.pdf', size: 20480, type: 'application/pdf', state: 'uploaded', progress: 100, error: null, url: 'https://example.com/spec.pdf' },
];

const base = {
  defaultValue: 'Looks good to me **ship it**.',
  placeholder: 'Write a comment…',
  ariaLabel: 'Comment editor',
  toolbar: 'lite' as const,
  variant: 'web' as const,
  access: 'private',
  accessOptions: ACCESS,
  showAccess: true,
  showAttachments: true,
  attachments: FILES,
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  'read-only': { ...base, readOnly: true },
  loading: { ...base, loading: true },
  disabled: { ...base, disabled: true },
  ready: { ...base, ready: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, defaultValue: 'A considerably longer comment that has to wrap without overflowing the narrow viewport. '.repeat(4) },
  emoji: { ...base, defaultValue: 'Ship :rocket:' },
  diacritics: { ...base, defaultValue: 'Ação concluída com sucesso' },
};
