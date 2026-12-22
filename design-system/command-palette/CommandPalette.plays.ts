/** Play assertions for CommandPalette. */
import { expect, userEvent, waitFor } from 'storybook/test';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const doc = (c: Ctx) => c.canvasElement.ownerDocument;
const part = (c: Ctx, name: string) =>
  doc(c).querySelector<HTMLElement>(`[data-ui="command-palette"][data-part="${name}"]`);

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** Default: grouped commands render with combobox/listbox semantics and an active selection. */
  Default: async (c) => {
    const search = part(c, 'search') as HTMLInputElement | null;
    await expect(search, 'the search input renders').not.toBeNull();
    await expect(search!.getAttribute('role'), 'the search input is a combobox').toBe('combobox');
    await expect(search!.getAttribute('aria-controls'), 'the combobox controls the listbox').toBe(part(c, 'list')?.id);
    await expect(part(c, 'list')?.getAttribute('role'), 'the results are a listbox').toBe('listbox');
    await expect(part(c, 'title')?.textContent, 'the context header names the current page').toBe('Website Redesign');
    await expect(part(c, 'shortcut'), 'shortcut badges render').not.toBeNull();
    await expect(doc(c).activeElement, 'focus starts in the search input').toBe(search);
  },

  /** Open: a different context header frame. */
  Open: async (c) => {
    await expect(part(c, 'title')?.textContent, 'the open frame names its context').toBe('Mobile App');
    await expect(part(c, 'list'), 'the open frame renders the listbox').not.toBeNull();
  },

  /** Closed: no body renders while closed. */
  Closed: async (c) => {
    const root = c.canvasElement.querySelector<HTMLElement>('[data-ui="command-palette"][data-part="root"]');
    await expect(root?.getAttribute('data-state'), 'the closed state is carried').toBe('closed');
    await expect(part(c, 'search'), 'no search input renders while closed').toBeNull();
  },

  /** Loading: the busy indication shows, the search input stays in the frame and is announced busy. */
  Loading: async (c) => {
    const search = part(c, 'search');
    await expect(search, 'the search input is retained while loading').not.toBeNull();
    await expect(search!.getAttribute('aria-busy'), 'the search is announced busy').toBe('true');
    await expect(part(c, 'status')?.textContent, 'the status announces loading').toContain('Loading');
  },

  /** Empty: the no-results message is distinct and announced. */
  Empty: async (c) => {
    await expect(part(c, 'empty')?.getAttribute('role'), 'the empty state is announced').toBe('status');
    await expect(part(c, 'empty')?.textContent, 'the empty state renders its message').toBeTruthy();
  },

  /** Error: the failure is announced with a retry control. */
  Error: async (c) => {
    await expect(part(c, 'error')?.getAttribute('role'), 'the error is announced as an alert').toBe('alert');
    await expect(part(c, 'retry'), 'the retry control renders when onRetry is supplied').not.toBeNull();
  },

  /** WithEmpty: the no-results part renders. */
  WithEmpty: async (c) => {
    await expect(part(c, 'empty'), 'the empty part renders').not.toBeNull();
  },

  /** WithoutEmpty: no empty part renders for a populated palette. */
  WithoutEmpty: async (c) => {
    await expect(part(c, 'empty'), 'no empty part renders for populated commands').toBeNull();
  },

  /** WithError: the error part renders the message. */
  WithError: async (c) => {
    await expect(part(c, 'error')?.textContent, 'the error message renders').toContain('Search failed.');
  },

  /** WithoutError: no error part renders without an error. */
  WithoutError: async (c) => {
    await expect(part(c, 'error'), 'no error part renders without an error').toBeNull();
  },

  /** WithRetry: the retry button renders inside the error state. */
  WithRetry: async (c) => {
    await expect(part(c, 'retry'), 'the retry button renders').not.toBeNull();
  },

  /** WithoutRetry: no retry button without onRetry. */
  WithoutRetry: async (c) => {
    await expect(part(c, 'retry'), 'no retry button renders without onRetry').toBeNull();
  },

  /** Geometry: typing filters the visible commands and arrow keys move the active selection. */
  Geometry: async (c) => {
    const search = part(c, 'search') as HTMLInputElement;
    await userEvent.type(search, 'inbox');
    await waitFor(() => expect(doc(c).querySelectorAll('[data-ui="command-palette"][data-part="item"]').length, 'typing narrows the visible commands').toBe(1));
    search.focus();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}');
    await expect(search.getAttribute('aria-activedescendant'), 'the active descendant stays on a visible option').toBeTruthy();
  },
};
