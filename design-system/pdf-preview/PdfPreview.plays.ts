/**
 * Play assertions for the PdfPreview stories.
 * Geometry is a band around a declared reference, never a one-sided compare.
 */
import { expect, userEvent, waitFor } from 'storybook/test';
import { delay, http, HttpResponse } from 'msw';
import { anchored, revealed, motionSettled } from '../core/_kit/visual';
import { HANGING_SRC, TITLE, retries } from './PdfPreview.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown>; id?: string; msw?: { use?: (...handlers: unknown[]) => void } };

// The modal is portalled into document.body, so every query runs against the document.
/**
 * Return the document owning the story canvas.
 *
 * @param c - Story play context.
 * @returns Owner document of the canvas element.
 */
const docOf = (c: Ctx) => c.canvasElement.ownerDocument;
/**
 * Find a part by name in the story document.
 *
 * @param c - Story play context.
 * @param name - Part name.
 * @returns The part element or null.
 */
const partOf = (c: Ctx, name: string) => docOf(c).querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Find the preview root part.
 *
 * @param c - Story play context.
 * @returns The root element or null.
 */
const rootOf = (c: Ctx) => partOf(c, 'root');
/**
 * Read the root data-state attribute.
 *
 * @param c - Story play context.
 * @returns State string, or empty when absent.
 */
const stateOf = (c: Ctx) => rootOf(c)?.getAttribute('data-state') ?? '';
/**
 * The frame's OWN indicator. §7's Button declares an `indicator` part of its own and every composed
 * control carries one in its resting frame -- measured on this story, the document holds eight
 * `[data-part="indicator"]` nodes and the first is the close control's. The frame's is the one its
 * `body` holds directly; the composed controls' are nested inside them.
 *
 * @param c - Story play context.
 * @returns The frame indicator element or null.
 */
const indicatorOf = (c: Ctx) => rootOf(c)?.querySelector('[data-part="body"] > [data-part="indicator"]') as HTMLElement | null;
/**
 * The controls a reader can actually reach: the retry lives inside a frame that is usually hidden.
 *
 * @param c - Story play context.
 * @returns Visible control elements.
 */
const controlsOf = (c: Ctx) =>
  Array.from(docOf(c).querySelectorAll<HTMLElement>('[data-part="toolbar-control"], [data-part="close"], [data-part="retry"]')).filter(
    (el) => el.getBoundingClientRect().width > 0,
  );
/**
 * Find the rendered PDF canvas.
 *
 * @param c - Story play context.
 * @returns The canvas element or null.
 */
const canvasOf = (c: Ctx) => docOf(c).querySelector('[data-part="body"] canvas') as HTMLCanvasElement | null;
/** The same focusable set the trap walks: the document's scroll region, then every enabled control. */
const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Emits the story's own args over the addon channel -- the path generated stories use.
 *
 * @param c - Story play context.
 * @param updatedArgs - Args to emit to the story.
 * @returns Nothing.
 */
const emitArgs = (c: Ctx, updatedArgs: Record<string, unknown>) => {
  const channel = (globalThis as unknown as { __STORYBOOK_ADDONS_CHANNEL__?: { emit: (event: string, payload: unknown) => void } })
    .__STORYBOOK_ADDONS_CHANNEL__;
  channel?.emit('updateStoryArgs', { storyId: c.id, updatedArgs });
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The settled frame: a named modal over a page that is really rendered, every control on the target floor. */
  Default: async (ctx) => {
    const root = rootOf(ctx);
    await expect(root, 'the dialog is in the frame').not.toBeNull();
    await expect(root!.getAttribute('role'), 'the root is the declared dialog').toBe('dialog');
    await expect(root!.getAttribute('aria-modal'), 'an open modal announces itself').toBe('true');
    await expect(stateOf(ctx), 'the open state is on the root').toContain('open');
    const labelled = root!.getAttribute('aria-labelledby');
    await expect(labelled, 'the modal is named by its title through aria-labelledby').not.toBeNull();
    await expect(docOf(ctx).getElementById(labelled!)?.textContent, "the modal's accessible name is the title").toBe(TITLE);
    await motionSettled(ctx);
    await expect(revealed(partOf(ctx, 'panel')!).revealed, revealed(partOf(ctx, 'panel')!).why).toBe(true);
    // A real PDF, really rendered: the document puts ink on a canvas of its own.
    await waitFor(
      () => {
        const canvas = canvasOf(ctx);
        expect(canvas, 'the document rendered a page canvas').not.toBeNull();
        expect(revealed(canvas!).revealed, revealed(canvas!).why).toBe(true);
      },
      { interval: 20, timeout: 20000 },
    );
    // The canvas attaches before it draws; wait until the first page is finished.
    await waitFor(() => expect(root!.getAttribute('aria-busy'), 'a settled modal is no longer busy').toBeNull(), {
      interval: 20,
      timeout: 20000,
    });
    await expect(stateOf(ctx), 'the settled frame is neither loading nor in error').not.toContain('loading');
    await expect(indicatorOf(ctx)!.hasAttribute('hidden'), 'the indicator is hidden once the document is up').toBe(true);
    await expect(partOf(ctx, 'error')!.hasAttribute('hidden'), 'the error frame stays hidden on a good document').toBe(true);
    await expect(partOf(ctx, 'retry'), 'the retry control is in every frame').not.toBeNull();
    // The read-outs come from their messages, never from a literal.
    await expect(partOf(ctx, 'page-indicator')!.textContent ?? '', 'the page indicator reads from messages').toMatch(/^Page \d+ of \d+$/);
    await expect(partOf(ctx, 'zoom-level')!.textContent ?? '', 'the zoom read-out reads from messages').toMatch(/^\d+%$/);
    for (const control of controlsOf(ctx)) {
      const box = control.getBoundingClientRect();
      anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'a control clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a control clears the touch floor' });
      await expect((control.getAttribute('aria-label') ?? '').trim(), 'an icon-only control keeps its accessible name').not.toBe('');
    }
    // The Button's disabled opacity token makes an inert control read as inert.
    const prev = docOf(ctx).querySelector<HTMLButtonElement>('[data-part="toolbar-control"][aria-label="Previous page"]')!;
    await expect(prev.disabled, 'the previous-page control is inert at page 1').toBe(true);
    await expect(parseFloat(getComputedStyle(prev).opacity), 'an inert control is visibly dimmed').toBeLessThan(0.99);
  },

  /** Open: focus enters the modal and Tab is trapped inside it. */
  Open: async (ctx) => {
    const panel = partOf(ctx, 'panel')!;
    await waitFor(() => expect(panel.contains(docOf(ctx).activeElement), 'focus enters the modal on open').toBe(true));
    // The scrim is the viewport the panel does not cover; it is the outside dismiss.
    const scrim = partOf(ctx, 'scrim')!;
    await motionSettled(ctx);
    const scrimStyle = getComputedStyle(scrim);
    await expect(scrimStyle.display === 'none' || scrimStyle.visibility === 'hidden', 'the scrim is hidden').toBe(false);
    anchored(scrim.getBoundingClientRect().width, panel.ownerDocument.defaultView!.innerWidth, 2, { ...ctx, label: 'the scrim against the viewport' });
    // focus.entry: the modal's first focusable control is where entry lands.
    const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    await expect(focusables.length, 'the modal has controls to move between').toBeGreaterThan(1);
    await expect(docOf(ctx).activeElement, 'the entry is the modal’s first focusable control').toBe(focusables[0]);
    // Tab at the last control wraps to first; Shift+Tab at first wraps to last.
    focusables[focusables.length - 1].focus();
    await userEvent.tab();
    await expect(docOf(ctx).activeElement, 'Tab is trapped: the last control wraps to the first').toBe(focusables[0]);
    focusables[0].focus();
    await userEvent.tab({ shift: true });
    await expect(docOf(ctx).activeElement, 'Shift+Tab is trapped: the first control wraps to the last').toBe(
      focusables[focusables.length - 1],
    );
    // The zoom path exists at every viewport -- controls are not hidden below sm.
    const zoomIn = docOf(ctx).querySelector<HTMLElement>('[data-part="toolbar-control"][aria-label="Zoom in"]')!;
    await expect(zoomIn.className, 'the zoom controls are not hidden below the sm breakpoint').not.toContain('max-sm:hidden');
    await expect(revealed(zoomIn).revealed, revealed(zoomIn).why).toBe(true);
    const readout = partOf(ctx, 'zoom-level')!;
    const before = readout.textContent;
    await userEvent.click(zoomIn);
    await waitFor(() => expect(readout.textContent, 'the zoom control really zooms the document').not.toBe(before));
  },

  /** Closed: nothing of the modal is on screen, and a controlled preview invents no trigger. */
  Closed: async (ctx) => {
    const root = rootOf(ctx)!;
    await expect(stateOf(ctx), 'the closed state is on the root').toContain('closed');
    await expect(stateOf(ctx), 'a closed modal is not open').not.toContain('open');
    await expect(root.closest('[data-portal-of]')?.hasAttribute('hidden'), 'the closed layer is detached from the page').toBe(true);
    await expect(partOf(ctx, 'trigger'), 'a page that passes `open` opens the preview itself').toBeNull();
    // A closed preview is inert behind its hidden layer: no document and no fetch.
    await expect(partOf(ctx, 'body')!.querySelector('canvas'), 'a closed preview downloads no document').toBeNull();
  },

  /** Loading: the frame a mount really starts on, held there by a request that never answers. */
  Loading: async (ctx) => {
    // The mount's own first frame is the loading frame, read synchronously at mount.
    const atMount = stateOf(ctx);
    const pinned = Boolean(ctx.msw?.use);
    if (ctx.msw?.use) {
      // Held there for the rest of the story: a real request the worker never answers.
      await ctx.msw.use(
        http.get(new RegExp(HANGING_SRC.replace(/[/-]/g, '\\$&')), async () => {
          await delay('infinite');
          return new HttpResponse(null, { status: 200 });
        }),
      );
      emitArgs(ctx, { src: `${HANGING_SRC}?t=${Date.now()}` });
    }
    await expect(atMount, 'the loading state is on the root while the document is in flight').toContain('loading');
    if (pinned) {
      await waitFor(() => expect(stateOf(ctx), 'the in-flight frame is held as the loading frame').toContain('loading'), {
        interval: 5,
        timeout: 5000,
      });
    }
    await expect(rootOf(ctx)!.getAttribute('aria-busy'), 'a busy modal announces itself').toBe('true');
    const indicator = indicatorOf(ctx)!;
    await expect(indicator.hasAttribute('hidden'), 'the indicator shows while the document is in flight').toBe(false);
    await expect((indicator.textContent ?? '').trim(), 'the indicator carries its message').not.toBe('');
    await motionSettled(ctx);
    await expect(revealed(indicator).revealed, `the indicator is on screen: ${revealed(indicator).why}`).toBe(true);
    await expect(partOf(ctx, 'error')!.hasAttribute('hidden'), 'the error frame stays hidden while loading').toBe(true);
  },

  /** Error: the failure the browser reported, and the recovery it offers. */
  Error: async (ctx) => {
    await waitFor(() => expect(stateOf(ctx), 'a source that cannot be fetched puts the modal in its error state').toContain('error'), {
      interval: 20,
      timeout: 20000,
    });
    const error = partOf(ctx, 'error')!;
    await expect(error.hasAttribute('hidden'), 'the error frame shows').toBe(false);
    await expect(error.getAttribute('role'), 'a load failure is announced as an alert, not silently revealed').toBe('alert');
    await expect((error.textContent ?? '').trim(), 'the error frame carries its message').not.toBe('');
    await motionSettled(ctx);
    await expect(revealed(error).revealed, `the error frame is on screen: ${revealed(error).why}`).toBe(true);
    const retry = partOf(ctx, 'retry') as HTMLButtonElement;
    await expect(retry.disabled, 'the retry control is operable').toBe(false);
    await expect(revealed(partOf(ctx, 'close')!).revealed, 'the close control is offered beside the retry').toBe(true);
    // Retry re-requests the document for real: the same source fails again.
    retries.length = 0;
    await userEvent.click(retry);
    await waitFor(() => expect(retries.length, 'firing retry reports it to the page').toBe(1));
    await waitFor(() => expect(stateOf(ctx), 'the retry fails again, honestly').toContain('error'), { interval: 20, timeout: 20000 });
    await expect(partOf(ctx, 'error')!.hasAttribute('hidden'), 'the error frame is still the recovery frame').toBe(false);
  },

  /** Geometry: one panel, one body that scrolls inside itself, and bands that share its edges. */
  Geometry: async (ctx) => {
    const panel = partOf(ctx, 'panel')!;
    const header = partOf(ctx, 'header')!;
    const body = partOf(ctx, 'body')!;
    const footer = partOf(ctx, 'footer')!;
    // The three bands span the panel's own content box: each band against the panel.
    await motionSettled(ctx);
    for (const band of [header, body, footer]) {
      anchored(band.getBoundingClientRect().width, panel.getBoundingClientRect().width, 2, { ...ctx, label: 'the band against the panel' });
      anchored(band.getBoundingClientRect().left, panel.getBoundingClientRect().left, 2, { ...ctx, label: 'the band inset against the panel' });
    }
    // The document scrolls in its own container, never through the band that holds it.
    anchored(body.scrollHeight, body.clientHeight, 1, { ...ctx, label: 'the body never scrolls inside its own box' });
    await expect(revealed(footer).revealed, `the footer is on screen: ${revealed(footer).why}`).toBe(true);
    // The three bands fill the panel exactly: their sum against the panel.
    const bands = [header, body, footer].reduce((total, band) => total + band.getBoundingClientRect().height, 0);
    anchored(bands, panel.getBoundingClientRect().height, 3, { ...ctx, label: 'the bands against the panel' });
    const view = panel.ownerDocument.defaultView!;
    anchored((panel.getBoundingClientRect().top + panel.getBoundingClientRect().bottom) / 2, view.innerHeight / 2, (view.innerHeight - panel.getBoundingClientRect().height) / 2, { ...ctx, label: 'the panel is inside the viewport, never off it' });
    for (const control of controlsOf(ctx)) {
      const box = control.getBoundingClientRect();
      anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'a control clears the touch floor' });
      anchored(box.height, 44, 1, { ...ctx, label: 'a control clears the touch floor' });
      await expect((control.getAttribute('aria-label') ?? '').trim(), 'an icon-only control keeps its accessible name').not.toBe('');
    }
  },

  /** The trigger an uncontrolled preview draws for itself -- and the focus it returns to. */
  WithTrigger: async (ctx) => {
    const trigger = partOf(ctx, 'trigger') as HTMLButtonElement | null;
    await expect(trigger, 'an uncontrolled preview draws its own trigger').not.toBeNull();
    await expect((trigger!.textContent ?? '').trim(), 'the trigger label comes from messages').not.toBe('');
    await motionSettled(ctx);
    const box = trigger!.getBoundingClientRect();
    anchored(Math.min(box.width, 44), 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    anchored(box.height, 44, 1, { ...ctx, label: 'the trigger clears the touch floor' });
    await expect(stateOf(ctx), 'the modal starts closed behind the trigger').toContain('closed');
    await userEvent.click(trigger!);
    await waitFor(() => expect(stateOf(ctx), 'the trigger opens the preview').toContain('open'));
    await waitFor(() => expect(partOf(ctx, 'panel')!.contains(docOf(ctx).activeElement), 'focus enters the modal').toBe(true));
    // The declared keyboard map: Escape closes and focus returns to the opener.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(stateOf(ctx), 'Escape closes the preview').not.toContain('open'));
    await waitFor(() => expect(docOf(ctx).activeElement, 'focus returns to the trigger').toBe(trigger));
  },

  /** A controlled preview renders no trigger -- never an invented "Open PDF" button. */
  WithoutTrigger: async (ctx) => {
    await expect(partOf(ctx, 'trigger'), 'the page that owns `open` gets no invented trigger').toBeNull();
    await expect(stateOf(ctx), 'the modal is open, as the args say').toContain('open');
    await expect(partOf(ctx, 'panel'), 'the panel is the frame').not.toBeNull();
  },
};
