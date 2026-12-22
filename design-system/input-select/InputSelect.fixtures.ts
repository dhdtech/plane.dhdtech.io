/** Story data for InputSelect consumed by the generated stories. */
// Story data for InputSelect; generated stories read these exports.
import { http, HttpResponse, delay } from 'msw';
import { fn } from 'storybook/test';
import type { Option } from '../types';

/** Every emission lands here; a play reads the last one, so ordering across stories is safe. */
export const changed = fn();

export const OPTIONS: Option[] = [
  { value: 'ar', label: 'Argentina' },
  { value: 'br', label: 'Brazil' },
  { value: 'ca', label: 'Canada' },
  { value: 'fr', label: 'France' },
  { value: 'de', label: 'Germany' },
  { value: 'jp', label: 'Japan' },
  { value: 'ke', label: 'Kenya' },
  { value: 'pt', label: 'Portugal' },
];

// The fixture API base; an Error story with no handler answers with a 500 from MSW.
export const apiBase = '/api';

/**
 * Search options remotely; the client array is never filtered.
 * @param query - Search query text.
 * @param init - Optional fetch init carrying an abort signal.
 * @returns Promise resolving to matching options.
 */
export const searchOptions = (query: string, init?: { signal?: AbortSignal }): Promise<Array<Option>> =>
  fetch(`${apiBase}/options?q=${encodeURIComponent(query)}`, init?.signal ? { signal: init.signal } : undefined)
    .then((r) => {
      if (!r.ok) throw new Error(`search failed with ${r.status}`);
      return r.json() as Promise<Array<Option>>;
    });

/**
 * Filter options by the query parameter of a request URL.
 * @param url - Request URL containing the q query parameter.
 * @returns Matching options.
 */
const matched = (url: string): Option[] => {
  const query = (new URL(url, 'http://localhost').searchParams.get('q') ?? '').toLowerCase();
  return query === '' ? OPTIONS : OPTIONS.filter((o) => o.label.toLowerCase().includes(query));
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    options: OPTIONS,
    label: 'Country',
    helper: 'The country this tenant bills in.',
    required: true,
    onChange: changed,
  },
  // The panel is the pinned `open` prop, so it is in every frame the stateArgs name.
  open: { open: true },
  closed: { open: false },
  selected: { value: OPTIONS[2] },
  disabled: { disabled: true },
  // invalid is the blur of a required, empty field; no arg reaches it, play does.
  invalid: { search: searchOptions, minSearchLength: 0, open: true },
  error: { error: 'Could not load the list.', search: searchOptions, minSearchLength: 0, open: true },
  // `loading` is the remote call still in flight: the frame's handler never answers.
  loading: { search: searchOptions, minSearchLength: 0, open: true },
  // searching is a typed query in flight; the handler keeps the earlier reply slow.
  searching: { search: searchOptions, open: true },
  empty: { search: searchOptions, minSearchLength: 0, open: true },
  // No search or filter: a multiple picker narrows its array and resolves labels.
  multiple: { multiple: true, label: 'Countries', value: ['br', 'fr', 'pt'], open: true },
};

/** The rows the `multiple` frame starts with, in the order the chips render them. */
export const MULTIPLE_START: readonly string[] = ['br', 'fr', 'pt'];

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    label: 'The country this tenant is billed in — the whole label on one line',
    options: [{ value: 'x', label: 'The longest option label a list may hold without breaking the row' }, ...OPTIONS],
  },
  emoji: { options: [{ value: 'e', label: '✅ Brazil' }, ...OPTIONS] },
  diacritics: { options: [{ value: 'd', label: 'Ação — São Tomé e Príncipe' }, ...OPTIONS] },
  rtl: { options: [{ value: 'r', label: 'المملكة العربية السعودية' }, ...OPTIONS] },
};

// MSW handlers per frame: data, loading, empty and error.
export const handlers: Record<string, unknown[]> = {
  data: [http.get(`${apiBase}/options`, ({ request }) => HttpResponse.json(matched(request.url)))],
  loading: [http.get(`${apiBase}/options`, async () => { await delay('infinite'); return HttpResponse.json([]); })],
  // The earlier query answers LAST: a stale reply must never clobber the newer one.
  searching: [http.get(`${apiBase}/options`, async ({ request }) => {
    const query = new URL(request.url).searchParams.get('q') ?? '';
    await delay(query === 'br' ? 900 : 250);
    return HttpResponse.json(matched(request.url));
  })],
  empty: [http.get(`${apiBase}/options`, () => HttpResponse.json([]))],
  error: [],
};
