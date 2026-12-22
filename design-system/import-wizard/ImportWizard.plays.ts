/** Plays for ImportWizard covering map, preview, commit and geometry states. */
import { expect, userEvent, waitFor } from 'storybook/test';
import { anchored, motionSettled, revealed } from '../core/_kit/visual';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Find the wizard root.
 *
 * @param c - The play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => c.canvasElement.querySelector('[data-part="root"]') as HTMLElement | null;
/**
 * Read the wizard root state attribute.
 *
 * @param c - The play context.
 * @returns The root data-state value.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * Find one named part.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The part element or null.
 */
const part = (c: Ctx, name: string) => c.canvasElement.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find all elements for one part name.
 *
 * @param c - The play context.
 * @param name - The data-part name.
 * @returns The matching part elements.
 */
const parts = (c: Ctx, name: string) => Array.from(c.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Find the wizard summary part.
 *
 * @param c - The play context.
 * @returns The summary element.
 */
const summaryOf = (c: Ctx) => part(c, 'summary') as HTMLElement;
/**
 * Find the wizard commit control.
 *
 * @param c - The play context.
 * @returns The commit button.
 */
const commitOf = (c: Ctx) => part(c, 'commit') as HTMLButtonElement;
/**
 * Find a button by its trimmed text.
 *
 * @param c - The play context.
 * @param text - The button text.
 * @returns The matching button or undefined.
 */
const byText = (c: Ctx, text: string) =>
  Array.from(c.canvasElement.querySelectorAll('button')).find((b) => (b.textContent ?? '').trim() === text) as HTMLButtonElement | undefined;

/**
 * The map step is clean in the default fixture, so Next asks the validator and lands on the preview.
 *
 * @param c - The play context.
 * @returns Nothing.
 */
const goToPreview = async (c: Ctx) => {
  const next = byText(c, 'Next')!;
  await userEvent.click(next);
  await waitFor(async () => {
    await expect(rootOf(c)!.getAttribute('data-step'), 'the wizard reached the preview').toBe('preview');
  });
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The map step: one row per source column, the unmapped one saying so, and the preview's box reserved. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the root form is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the wizard is a form').toBe('form');
    await expect(revealed(root!).revealed, revealed(root!).why).toBe(true);
    await expect(root!.getAttribute('data-step'), 'the wizard opens on the map step').toBe('map');

    const rows = parts(ctx, 'mapping-row');
    await expect(rows.length, 'one mapping row per source column').toBe(6);
    // A column with no mapping says so -- it is never silently dropped.
    const unmapped = rows.filter((r) => r.querySelector('[data-part="value"]')?.textContent === 'Not mapped');
    await expect(unmapped.length, 'a column with no mapping says so').toBe(1);

    // Measure at rest: the entrance transform would skew the reserved box.
    await motionSettled(ctx);
    const before = commitOf(ctx).getBoundingClientRect().top;
    anchored(part(ctx, 'commit')!.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the commit control height' });

    await goToPreview(ctx);
    // Wide preview uses th[scope=col]; phone form labels each cell of a row.
    const widePreview = ctx.canvasElement.querySelector('table');
    await expect(
      widePreview
        ? ctx.canvasElement.querySelectorAll('table th[scope="col"]').length
        : parts(ctx, 'row')[0]!.querySelectorAll('[data-part="cell-header"]').length,
      'the preview names its columns',
    ).toBe(5);
    await expect(parts(ctx, 'row').length, 'the preview renders the rows it was given').toBe(10);
    await expect(summaryOf(ctx).textContent ?? '', 'the summary counts the WHOLE file, not the previewed slice').toContain('1280 valid, 0 failing');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a clean file can be committed').toBeNull();
    await expect(
      Math.abs(commitOf(ctx).getBoundingClientRect().top - before),
      'the commit bar did not move between steps',
    ).toBeLessThanOrEqual(1);
  },

  /** Draft: nothing has been validated, and the frame says so rather than showing an empty preview. */
  Draft: async (ctx) => {
    await expect(stateOf(ctx), 'the draft state is on the root').toContain('draft');
    await expect(summaryOf(ctx).textContent ?? '', 'an unvalidated file is stated as such').toContain('Not validated');
    await expect(parts(ctx, 'cell').length, 'nothing is previewed before it is validated').toBe(0);
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'and nothing can be committed').toBe('true');
  },

  /** Dirty: a changed mapping is marked, the preview is not re-labelled, and the fix is named as a word. */
  Dirty: async (ctx) => {
    await expect(stateOf(ctx), 'nothing is dirty at rest').not.toContain('dirty');
    const row = parts(ctx, 'mapping-row')[3]!;
    const trigger = row.querySelector('button') as HTMLButtonElement;
    await userEvent.click(trigger);
    const panel = ctx.canvasElement.ownerDocument.getElementById(trigger.getAttribute('aria-controls')!) as HTMLElement;
    await expect(panel.hidden, 'the target picker opens').toBe(false);
    const option = Array.from(panel.querySelectorAll('button')).find((b) => (b.textContent ?? '').includes('Ordered on'))!;
    await userEvent.click(option);
    await waitFor(async () => {
      await expect(stateOf(ctx), 'the changed mapping is dirty').toContain('dirty');
    });
    await expect(summaryOf(ctx).textContent ?? '', 'and it is stated as words, not a tint').toContain('Not validated');
    await expect(row.getAttribute('data-state'), 'the row itself carries the change').toContain('dirty');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a dirty mapping cannot be committed').toBe('true');
  },

  /** Loading: the skeleton holds the preview's height, so the commit bar is already where it will stay. */
  Loading: async (ctx) => {
    await expect(stateOf(ctx), 'the loading state is on the root').toContain('loading');
    const skeleton = part(ctx, 'skeleton');
    await expect(skeleton, 'the skeleton is in the frame').not.toBeNull();
    await expect(skeleton!.hidden, 'and shown').toBe(false);
    anchored(commitOf(ctx).getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the commit control height' });
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'nothing is committed from a skeleton').toBe('true');
  },

  /** Partial: the whole-file failing count is stated BEFORE the control, and the commit stays blocked. */
  Partial: async (ctx) => {
    await goToPreview(ctx);
    await expect(stateOf(ctx), 'the partial state is on the root').toContain('partial');
    await expect(summaryOf(ctx).textContent ?? '', 'the summary names the failing count over the whole file').toContain('120 of 1280 rows will fail');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a partial file cannot be committed without allowPartial').toBe('true');
    // Every failing cell is reported as text, not as a red border.
    const marked = parts(ctx, 'cell').filter((c) => c.getAttribute('aria-invalid') === 'true');
    await expect(marked.length, 'each failing cell is marked').toBe(4);
    await expect(marked[0]!.getAttribute('aria-description'), 'with its own message').toBe('Not a number');
    await expect(parts(ctx, 'error').some((e) => (e.textContent ?? '').includes('Not a number')), 'and the message is rendered as text').toBe(true);
  },

  /** Invalid: a mapping fault, kept apart from a data fault, with the commit blocked until it is corrected. */
  Invalid: async (ctx) => {
    await expect(stateOf(ctx), 'the invalid state is on the root').toContain('invalid');
    const bad = parts(ctx, 'mapping-row').filter((r) => (r.getAttribute('data-state') ?? '').includes('invalid'));
    await expect(bad.length, 'the doubly-bound rows say so').toBe(2);
    await expect(bad[0]!.getAttribute('aria-invalid'), 'and are marked invalid').toBe('true');
    await expect(bad[0]!.getAttribute('aria-description'), 'with the reason as text').toBe('Mapped twice');
    await expect(
      parts(ctx, 'error').some((e) => (e.textContent ?? '').includes('Mapped twice')),
      'and the reason is rendered as visible text, not an attribute alone',
    ).toBe(true);
    await expect(byText(ctx, 'Next')!.disabled, 'a mapping fault blocks the step').toBe(true);
    // A required unmapped target is its own row and states the omission.
    await expect(
      parts(ctx, 'mapping-row').some((r) => r.querySelector('[data-part="value"]')?.textContent === 'Not mapped'),
      'an unbound column says so',
    ).toBe(true);
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'and nothing is committed').toBe('true');
  },

  /** Committed: the wizard states how many rows it wrote, and offers the records it landed. */
  Committed: async (ctx) => {
    await goToPreview(ctx);
    await userEvent.click(commitOf(ctx));
    await waitFor(async () => {
      await expect(stateOf(ctx), 'the committed state is on the root').toContain('committed');
    });
    await expect(rootOf(ctx)!.getAttribute('data-step'), 'the wizard has written the file').toBe('commit');
    const body = part(ctx, 'body')!;
    await expect(body.textContent ?? '', 'the commit states how many rows it will write').toContain('1280 valid, 0 failing');
    await expect(body.querySelector('a')?.getAttribute('href'), 'and links to the landed records').toContain('/api/imports/src-orders/records');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a committed file is not committed twice').toBe('true');
  },

  /** Empty: a file with no data rows is a state of its own, not a zero-row table. */
  Empty: async (ctx) => {
    await goToPreview(ctx);
    await expect(stateOf(ctx), 'the empty state is on the root').toContain('empty');
    const empty = part(ctx, 'empty');
    await expect(empty, 'the empty part is in the frame').not.toBeNull();
    await expect(empty!.hidden, 'and shown').toBe(false);
    await expect(empty!.textContent ?? '', 'stated in words').toContain('No data rows');
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'an empty file cannot be committed').toBe('true');
  },

  /** Error: the validator refused; the failure is announced and the retry is offered. */
  Error: async (ctx) => {
    await goToPreview(ctx);
    await waitFor(async () => {
      await expect(stateOf(ctx), 'the error state is on the root').toContain('error');
    });
    const err = part(ctx, 'error-state')!;
    await expect(err.hidden, 'the error part is shown').toBe(false);
    await expect(err.getAttribute('role'), 'the failure is announced').toBe('alert');
    await expect(err.textContent ?? '', 'the validator message is carried through').toContain('The validator refused the file.');
    const retry = part(ctx, 'retry') as HTMLButtonElement;
    await expect(retry.hidden, 'the retry control is offered').toBe(false);
    anchored(retry.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'and clears the touch floor' });
    await expect(commitOf(ctx).getAttribute('aria-disabled'), 'a refused file is not committed').toBe('true');
  },

  /** Geometry: the reserved preview box is the declared height, and the bar it protects never moves. */
  Geometry: async (ctx) => {
    const list = ctx.canvasElement.querySelector('[data-mapping-list]') as HTMLElement;
    anchored(
      list.getBoundingClientRect().height,
      'component.import.preview.height', 1, { ...ctx, label: 'the reserved preview box' },
    );

    // The commit bar's position is the promise: same before and after step changes.
    const before = commitOf(ctx).getBoundingClientRect().top;
    await goToPreview(ctx);
    const preview = parts(ctx, 'cell')[0]!.closest('table, [data-part="row"]') as HTMLElement;
    await expect(preview, 'the preview replaced the mapping list').not.toBeNull();
    await waitFor(async () => {
      await expect(
        Math.abs(commitOf(ctx).getBoundingClientRect().top - before),
        'the commit bar sits where it sat on the map step',
      ).toBeLessThanOrEqual(1);
    });
    // The body never scrolls: the preview box is the declared scroll exception.
    const body = part(ctx, 'body') as HTMLElement;
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the body does not clip its own content' });
  },
};
