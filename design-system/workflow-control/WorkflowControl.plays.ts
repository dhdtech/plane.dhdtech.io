/** Play functions for the WorkflowControl component stories. */
// Geometry is a band around a declared reference, never a one-sided compare.
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, motionSettled, ownPart, revealed } from '../core/_kit/visual';
import { breakpointValue } from '../core/_kit/use-core';
import { RECORD, TRANSITIONS } from './WorkflowControl.fixtures';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };

/**
 * This component's own instance. EVERY lookup starts here: the composed §34 Popover renders a
 * `data-part="panel"`, a `data-part="trigger"` and a `data-part="body"` of its own, §10's InputTextarea
 * renders a `data-part="badge"` and a `data-part="helper"`, and §12's Button renders a `data-part="indicator"`
 * in every frame. An unscoped query reads whichever of those comes first in document order.
 *
 * @param ctx - Story play context.
 * @returns The component root element.
 */
const host = (ctx: Ctx): HTMLElement => ctx.canvasElement.querySelector('[data-ui="workflow-control"]') as HTMLElement;
/**
 * Collect every part element by name in the component.
 *
 * @param ctx - Story play context.
 * @param name - The data-part name.
 * @returns Matching elements.
 */
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(host(ctx).querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * The panel on this component's own surface: the composed popover marks its own panel `data-ui="popover"`.
 *
 * @param ctx - Story play context.
 * @returns The panel element.
 */
const panel = (ctx: Ctx): HTMLElement => host(ctx).querySelector('[data-part="panel"]:not([data-ui])') as HTMLElement;
/**
 * Find an own part scoped to this component.
 *
 * @param ctx - Story play context.
 * @param name - The data-part name.
 * @returns The part element or null.
 */
const own = (ctx: Ctx, name: string): HTMLElement | null => ownPart(ctx.canvasElement, name, 'workflow-control');
/**
 * Collect visible part elements by name.
 *
 * @param ctx - Story play context.
 * @param name - The data-part name.
 * @returns Visible matching elements.
 */
const visible = (ctx: Ctx, name: string): HTMLElement[] => all(ctx, name).filter((el) => el.getClientRects().length > 0);
/**
 * Check whether an element is rendered.
 *
 * @param el - Element to test.
 * @returns True when the element has client rects.
 */
const shown = (el: Element | null | undefined): boolean => !!el && (el as HTMLElement).getClientRects().length > 0;
/**
 * Return the trimmed text content of an element.
 *
 * @param el - Element to read.
 * @returns The trimmed text.
 */
const text = (el: Element | null | undefined): string => (el?.textContent ?? '').trim();
/**
 * Return the component root element.
 *
 * @param ctx - Story play context.
 * @returns The component root element.
 */
const root = (ctx: Ctx): HTMLElement => host(ctx);
/**
 * Is the FRAME wide? Read from the SAME resolved token the component switches its tree on, so the play and
 *  the rendered tree can never disagree -- the literal is only the fallback for a document that has not
 *  resolved `--breakpoint-md` yet. Every play runs at every width the sweep runs, so a play that assumes a
 *  width fails at the others; this is how a play asks which tree it was handed.
 *
 * @param ctx - Story play context.
 * @returns True when the frame is at md or wider.
 */
const isWide = (ctx: Ctx): boolean => {
  const view = ctx.canvasElement.ownerDocument.defaultView ?? window;
  return view.matchMedia(`(min-width: ${breakpointValue('md', '768px')})`).matches;
};
/**
 * The moves the TOOLBAR offers right now -- never the panel's commit, never a row's retry.
 *
 * @param ctx - Story play context.
 * @returns Visible toolbar move elements.
 */
const moves = (ctx: Ctx): HTMLElement[] => visible(ctx, 'control').filter((el) => el.closest('[data-part="toolbar"]') !== null);
/**
 * Check whether the panel is open.
 *
 * @param ctx - Story play context.
 * @returns True when the panel is shown.
 */
const panelOpen = (ctx: Ctx): boolean => shown(panel(ctx));
/**
 * The move whose visible word carries this label.
 *
 * @param ctx - Story play context.
 * @param label - Label text to search for.
 * @returns The matching move element or undefined.
 */
const move = (ctx: Ctx, label: string): HTMLElement | undefined => moves(ctx).find((el) => text(el).includes(label));

/**
 * `rgb(r, g, b)` out of a computed colour, or null when the engine serialised it some other way.
 *
 * @param css - Computed color string.
 * @returns RGB triplet or null.
 */
const rgb = (css: string): [number, number, number] | null => {
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
/**
 * WCAG 2.x contrast between two computed colours -- the reading, never a restated literal.
 *
 * @param a - First computed color.
 * @param b - Second computed color.
 * @returns The contrast ratio.
 */
const contrast = (a: string, b: string): number => {
  const rel = (css: string): number => {
    const c = rgb(css);
    if (!c) return Number.NaN;
    const [r, g, bl] = c.map((v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = rel(a), lb = rel(b);
  if (!Number.isFinite(la) || !Number.isFinite(lb)) return Number.NaN;
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
};

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: the lifecycle chip, one control per reachable move, and no panel until one asks. */
  Default: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.ui, 'the root carries the component hook').toBe('workflow-control');
    await expect(el.getAttribute('role'), 'the control is a group').toBe('group');
    await expect(el.getAttribute('aria-label'), "the group is named by the record's title").toBe(RECORD.label);
    await expect(text(all(ctx, 'state')[0]), 'the record lifecycle is stated in words').toBe('Pending');
    // Chip carries glyph, word and its own token, never a bare word in muted ink.
    await expect(all(ctx, 'state')[0].querySelector('svg'), 'the lifecycle carries a glyph as well as its word').not.toBeNull();
    // Wide frame offers every reachable move inline; phone folds behind the trigger.
    const reachable = TRANSITIONS.filter((x) => x.from === 'pending');
    if (isWide(ctx)) {
      const offered = moves(ctx);
      await expect(offered.length, 'every reachable move is inline at md, and no other').toBe(reachable.length);
      for (const t of reachable) await expect(text(move(ctx, t.label ?? '')), `the move ${t.label} is reachable now`).not.toBe('');
      // A refused move stays present and disabled, reason in its description.
      const refused = offered.find((m) => m.getAttribute('aria-disabled') === 'true');
      await expect(refused, 'a refused move is present, never absent').not.toBeUndefined();
      const why = refused!.ownerDocument.getElementById(refused!.getAttribute('aria-describedby') ?? '');
      await expect(text(why), 'the refused move states why').toContain('finance review');
    } else {
      await expect(moves(ctx).length, 'a phone keeps exactly one move inline, the rest folded').toBe(1);
    }
    await expect(panelOpen(ctx), 'no panel is open before a move asks for one').toBe(false);
    await expect(shown(all(ctx, 'error')[0]), 'the error part renders nothing without an error').toBe(false);
  },

  /** Loading: the toolbar is §18's own Skeleton at the control's geometry, and it is inert. */
  Loading: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the loading state is on the root').toContain('loading');
    // Skip Skeleton's own blocks: our skeleton is scoped to this component.
    const placeholders = visible(ctx, 'skeleton').filter((el) => el.closest('[data-ui="skeleton"]') === null);
    await expect(placeholders.length, 'the placeholder is drawn at the controls own geometry').toBe(2);
    for (const block of placeholders) {
      await expect(block.getAttribute('aria-hidden'), 'the placeholder is inert to assistive tech').toBe('true');
      await expect(block.querySelector('[data-ui="skeleton"]'), 'each placeholder is drawn by §18’s Skeleton').not.toBeNull();
      // Shrink-to-fit percentage width collapses the placeholder to ~8px.
      anchored(block.getBoundingClientRect().width, 40, block.getBoundingClientRect().width - 40, { ...ctx, label: 'the placeholder is drawn at the control’s width, never a sliver' });
    }
    await expect(visible(ctx, 'control').length, 'no move is offered while the transitions are unknown').toBe(0);
    for (const name of ['panel', 'error', 'state', 'indicator', 'field-label']) {
      await expect(all(ctx, name)[0], `the ${name} part stays in the loading frame`).not.toBeUndefined();
    }
  },

  /** Saving: the running indicator is on, and every control is disabled until the move resolves. */
  Saving: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the saving state is on the root').toContain('saving');
    const indicator = own(ctx, 'indicator');
    await expect(shown(indicator), 'the running indicator is drawn').toBe(true);
    await expect(text(indicator), 'the indicator carries its word').not.toBe('');
    for (const m of moves(ctx)) {
      await expect(m.getAttribute('aria-disabled'), 'a control is disabled while the move resolves').toBe('true');
    }
  },

  /** Succeeded: the audit line carries the last move with its actor, its instant, its mark and its reason. */
  Succeeded: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the succeeded state is on the root').toContain('succeeded');
    const rows = visible(ctx, 'row');
    await expect(rows.length, 'one row per past move').toBe(2);
    // Newest last: the final row is the most recent move and carries the mark.
    const last = rows[rows.length - 1]!;
    await expect(text(last.querySelector('[data-part="badge"]')), 'the last row carries its outcome as a word').toBe('Succeeded');
    await expect(last.querySelector('[data-part="badge"] svg'), 'and as a glyph, not a colour alone').not.toBeNull();
    await expect(text(last.querySelector('[data-part="actor"]')), 'the row names who moved it').not.toBe('');
    await expect(last.querySelector('[data-part="timestamp"]')?.getAttribute('datetime'), 'the row carries the instant').not.toBeNull();
  },

  /** Failed: the same line, carrying the failed mark and a retry beside it. */
  Failed: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the failed state is on the root').toContain('failed');
    const rows = visible(ctx, 'row');
    const last = rows[rows.length - 1]!;
    await expect(text(last.querySelector('[data-part="badge"]')), 'the last row carries the failed word').toBe('Failed');
    await expect(last.querySelector('[data-part="badge"] svg'), 'the failed mark is a glyph as well as a token').not.toBeNull();
    await expect(text(last.querySelector('[data-part="control"]')), 'a failed move offers its retry').toContain('Retry');
  },

  /** Error: below the toolbar, and the move is operable again so the retry does not need a re-type. */
  Error: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the error state is on the root').toContain('error');
    const line = all(ctx, 'error')[0]!;
    await expect(shown(line), 'the error part is in the frame').toBe(true);
    await expect(text(line), 'the message the page supplied is what renders').toContain('refused the move');
    await expect(line.getAttribute('role'), 'the message is announced').toBe('alert');
    await expect(line.querySelector('svg'), 'and the tone is never the only signal').not.toBeNull();
    await expect(moves(ctx)[0]?.getAttribute('aria-disabled'), 'the failed move is re-enabled for a retry').not.toBe('true');
  },

  /** Disabled: every move is present, disabled, and carrying its reason -- never a silent no-op. */
  Disabled: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the disabled state is on the root').toContain('disabled');
    const offered = moves(ctx);
    await expect(offered.length, 'the moves stay in the frame').toBe(isWide(ctx) ? TRANSITIONS.filter((x) => x.from === 'pending').length : 1);
    for (const m of offered) {
      await expect(m.getAttribute('aria-disabled'), 'a refused move is disabled, not hidden').toBe('true');
    }
    await userEvent.click(offered[0]!);
    await expect(panelOpen(ctx), 'a disabled move opens nothing').toBe(false);
  },

  /** The rationale gate: a requiring move opens the panel, and the commit answers to the declared floor. */
  RationaleGate: async (ctx) => {
    const reject = move(ctx, 'Reject');
    await expect(reject, 'the requiring move is offered').not.toBeUndefined();
    await userEvent.click(reject!);
    const card = panel(ctx);
    await expect(shown(card), 'the requiring move opens the panel first').toBe(true);
    await expect(card.getAttribute('role'), 'the panel is a dialog').toBe('dialog');
    const named = card.ownerDocument.getElementById(card.getAttribute('aria-labelledby') ?? '');
    await expect(text(named), 'and it resolves to a name, never to nothing').not.toBe('');
    // focus.entry: the rationale field, not the panel's own box.
    const field = all(ctx, 'field')[0] as HTMLTextAreaElement;
    await expect(document.activeElement === field, 'the rationale field takes focus').toBe(true);
    // The field is named: axe's label rule requires it on the composed textarea.
    await expect(field.getAttribute('aria-label'), 'the field carries a name of its own').toBe('Rationale');
    await expect(field.getAttribute('aria-describedby'), 'and it describes itself by the helper').toBe(
      `${card.id.replace(/-panel$/, '')}-helper`,
    );
    await expect(field.getAttribute('enterkeyhint'), 'Enter is a newline in a rationale').toBe('enter');
    // Under the floor the commit is disabled and the helper counts what is missing.
    const commit = all(ctx, 'control').find((el) => text(el).includes('Confirm'))!;
    await expect(commit, 'the commit control is in the panel').not.toBeUndefined();
    await expect(commit.getAttribute('aria-disabled'), 'the commit stays disabled under the floor').toBe('true');
    const helper = own(ctx, 'helper');
    await expect(text(helper), 'the helper states the remaining characters').toContain('4 more characters');
    await expect(helper?.getAttribute('aria-live'), 'and it is announced as it changes').toBe('polite');
    // Declared pair: text.inverse on surface.accent reads at 4.5:1.
    const cs = getComputedStyle(commit);
    await expect(contrast(cs.color, cs.backgroundColor), 'the commit reads at AA').toBeGreaterThan(4.5 - 0.01);
  },

  /** The floor met: the entry is accepted and the commit answers. */
  RationaleMet: async (ctx) => {
    await userEvent.click(move(ctx, 'Reject')!);
    const field = all(ctx, 'field')[0] as HTMLTextAreaElement;
    await userEvent.type(field, 'Held for finance');
    const commit = all(ctx, 'control').find((el) => text(el).includes('Confirm'))!;
    await expect(commit.getAttribute('aria-disabled'), 'the commit answers once the floor is met').not.toBe('true');
    const helper = own(ctx, 'helper');
    await expect(shown(helper), 'and the helper has nothing left to count').toBe(false);
    await expect(field.getAttribute('aria-invalid'), 'the field is not marked invalid').not.toBe('true');
  },

  /** A refused commit under the floor: the field says so, in words, and it is marked invalid. */
  RationaleRefused: async (ctx) => {
    await userEvent.click(move(ctx, 'Reject')!);
    const field = all(ctx, 'field')[0] as HTMLTextAreaElement;
    await userEvent.type(field, '{Control>}{Enter}{/Control}');
    await expect(field.getAttribute('aria-invalid'), 'the refused field is marked invalid').toBe('true');
    await expect(text(field.ownerDocument.querySelector('[data-ui="input-textarea"] [data-part="helper"]')),
      'and the refusal is stated, in the field’s own catalogue').toContain('required');
    await expect(shown(own(ctx, 'helper')), 'the count stands down while the refusal is the message').toBe(false);
    // The move did not leave: the panel is still open and the commit still refuses.
    await expect(shown(panel(ctx)), 'nothing was committed').toBe(true);
    const commit = all(ctx, 'control').find((el) => text(el).includes('Confirm'))!;
    await expect(commit.getAttribute('aria-disabled'), 'and the commit is still disabled').toBe('true');
  },

  /** The audit with its reason: every row carries actor, instant, move, mark and the why. */
  HistoryWithRationale: async (ctx) => {
    const rows = visible(ctx, 'row');
    await expect(rows.length, 'one row per past move').toBe(2);
    for (const row of rows) {
      await expect(text(row.querySelector('[data-part="actor"]')), 'each row names who moved it').not.toBe('');
      const when = row.querySelector('[data-part="timestamp"]')!;
      await expect(when.getAttribute('datetime'), 'each row carries the instant').not.toBeNull();
      // A machine's reading: the timestamp renders in the reader's locale.
      await expect(text(when).includes('T'), 'the instant renders in the reader’s locale, not as raw ISO').toBe(false);
    }
    const last = rows[rows.length - 1]!;
    await expect(text(last.querySelector('[data-part="badge"]')), 'the last row carries its mark').toBe('Succeeded');
    await expect(text(last), 'and the reason the move was made').toContain('finance review');
  },

  /** A refused server move: the line is below the toolbar and the move is operable again. */
  RetryAfterFailure: async (ctx) => {
    const line = all(ctx, 'error')[0]!;
    await expect(shown(line), 'the error line is in the frame').toBe(true);
    await expect(line.getAttribute('role'), 'it is announced').toBe('alert');
    await expect(line.querySelector('svg'), 'with a glyph beside the words').not.toBeNull();
    // Measure at rest: the entrance transform would shift the box by 16px.
    await motionSettled(ctx);
    // Sits below the toolbar, never above: the reader meets their control first.
    anchored(line.getBoundingClientRect().top, host(ctx).querySelector('[data-part="toolbar"]')!.getBoundingClientRect().bottom + anchorPx(ctx, 'space.2'), 1, { ...ctx, label: 'the error sits below the toolbar' });
    await expect(moves(ctx)[0]?.getAttribute('aria-disabled'), 'and the move is operable again').not.toBe('true');
    // WCAG 2.5.3: the re-enabled move keeps its own visible label, never "Retry".
    const again = moves(ctx)[0]!;
    await userEvent.click(again);
    await expect(again.getAttribute('aria-label'), 'the failed control is not re-labelled out of its own name').toBeNull();
  },

  /** Geometry: the control that must agree with the declared floor, and the panel that must stay hidden. */
  Geometry: async (ctx) => {
    const el = root(ctx);
    await expect(revealed(el).revealed, revealed(el).why).toBe(true);
    const primary = moves(ctx)[0]!;
    anchored(primary.getBoundingClientRect().height, 44, 1, { ...ctx, label: 'the primary control height' });
    anchored(Math.min(primary.getBoundingClientRect().width, 44), 44, 1, { ...ctx, label: 'the primary control clears the touch floor' });
    // The control stays inside the toolbar it belongs to.
    const toolbar = ctx.canvasElement.querySelector('[data-part="toolbar"]')!.getBoundingClientRect();
    const box = primary.getBoundingClientRect();
    anchored((box.left + box.right) / 2, toolbar.left + toolbar.width / 2, (toolbar.width - box.width) / 2, { ...ctx, label: 'the control sits inside its toolbar' });
    anchored(el.scrollWidth, el.clientWidth, 1, { ...ctx, label: 'the control never scrolls sideways' });
    await expect(shown(panel(ctx)), 'the closed panel is out of the frame, not out of the DOM').toBe(false);
    await expect(panel(ctx), 'the panel part is in every frame').not.toBeNull();
    await expect(all(ctx, 'error')[0], 'the error part is in every frame').not.toBeNull();
  },

  /** §43's phone tree: ONE control inline and the rest behind the 44x44 overflow trigger. The play reads the
   *  frame it is handed -- at md and up every move is inline and there is no trigger -- so it asserts the
   *  folded tree only below the resolved breakpoint. This is the frame the `ds.touch` widths land in and the
   *  generated stories never held. */
  PhoneFold: async (ctx) => {
    if (isWide(ctx)) return;
    const trigger = all(ctx, 'trigger')[0];
    await expect(trigger, 'the phone toolbar carries the overflow trigger').not.toBeUndefined();
    await expect(shown(trigger), 'and it is drawn').toBe(true);
    // §43: the trigger is icon-only, named in words the reader hears: "More".
    await expect(text(trigger), 'the trigger is named in words, never only a glyph').toBe('More');
    const box = trigger!.getBoundingClientRect();
    anchored(box.width, 44, 1, { ...ctx, label: 'the overflow trigger clears the touch floor in width' });
    anchored(box.height, 44, 1, { ...ctx, label: 'the overflow trigger clears the touch floor in height' });
    // One move stays inline so a reader is never left with just a glyph.
    await expect(moves(ctx).length, 'exactly one move is inline on a phone').toBe(1);
    await userEvent.click(trigger!);
    const sheet = ctx.canvasElement.ownerDocument.querySelector('[data-ui="popover"][data-part="body"]') as HTMLElement | null;
    await expect(sheet, 'the opened overflow carries the folded moves').not.toBeNull();
    const folded = Array.from(sheet!.querySelectorAll<HTMLElement>('[data-part="control"]'));
    const reachable = TRANSITIONS.filter((x) => x.from === 'pending');
    await expect(folded.length, 'every folded move is reachable inside the opened overflow').toBe(reachable.length - 1);
    for (const foldedMove of folded) await expect(text(foldedMove), 'each folded move keeps its own word').not.toBe('');
  },
};
