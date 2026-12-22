/**
 * ApprovalPanel play tests: states, verdict radio group, commit gating and geometry.
 */
import { expect, userEvent } from 'storybook/test';
import { anchorPx, anchored, ownPart, revealed, motionSettled } from '../core/_kit/visual';
import { ACTOR, DELEGATE, SUBJECT, VERDICTS } from './ApprovalPanel.fixtures';
import { VERDICT_TONE } from '../core/approval-panel/core';

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
/**
 * Finds all elements with a data-part within the canvas.
 *
 * @param ctx - The play context.
 * @param name - The data-part name.
 * @returns The matching elements.
 */
const all = (ctx: Ctx, name: string): HTMLElement[] =>
  Array.from(ctx.canvasElement.querySelectorAll(`[data-part="${name}"]`)) as HTMLElement[];
/**
 * Finds the first element with a data-part within the canvas.
 *
 * @param ctx - The play context.
 * @param name - The data-part name.
 * @returns The first matching element.
 */
const part = (ctx: Ctx, name: string): HTMLElement => all(ctx, name)[0];
/**
 * Reports whether an element currently has client rects.
 *
 * @param el - The element to check.
 * @returns True when the element is shown.
 */
const shown = (el: Element | null | undefined): boolean => !!el && (el as HTMLElement).getClientRects().length > 0;
/**
 * Returns trimmed text content of an element.
 *
 * @param el - The element to read.
 * @returns The trimmed text or an empty string.
 */
const text = (el: Element | null | undefined): string => (el?.textContent ?? '').trim();
/**
 * Returns the panel root element.
 *
 * @param ctx - The play context.
 * @returns The root element.
 */
const root = (ctx: Ctx): HTMLElement => part(ctx, 'root');
/**
 * The PANEL's own part. A composed primitive renders its own `badge`/`indicator` under its own
 * `data-ui`, and an unscoped lookup returns whichever comes first in document order.
 *
 * @param ctx - The play context.
 * @param name - The data-part name.
 * @returns The panel-scoped element.
 */
const own = (ctx: Ctx, name: string): HTMLElement => ownPart(ctx.canvasElement, name, 'approval-panel') as HTMLElement;
/**
 * The commit control. The panel declares its `commit` part as a BUTTON, and §10's radio group --
 * composed into the verdict group, above the commit -- renders its own `control` (an
 * `input[type=radio]`) earlier in the document, so the panel's own commit carries a distinct part
 * rather than colliding with the radio's.
 *
 * @param ctx - The play context.
 * @returns The commit element.
 */
const commit = (ctx: Ctx): HTMLElement => ctx.canvasElement.querySelector('[data-part="commit"]') as HTMLElement;
/**
 * The verdicts are §10's radio group, stamped with the panel's own `verdict-choice` part name.
 *
 * @param ctx - The play context.
 * @returns The verdict group root.
 */
const verdictRoot = (ctx: Ctx): HTMLElement => part(ctx, 'verdict-choice');
/**
 * Returns the radio inputs of the verdict group.
 *
 * @param ctx - The play context.
 * @returns The verdict radio controls.
 */
const verdictControls = (ctx: Ctx): HTMLInputElement[] =>
  Array.from(verdictRoot(ctx).querySelectorAll<HTMLInputElement>('[data-part="control"]'));
/**
 * Returns the item elements of the verdict group.
 *
 * @param ctx - The play context.
 * @returns The verdict item elements.
 */
const verdictItems = (ctx: Ctx): HTMLElement[] =>
  Array.from(verdictRoot(ctx).querySelectorAll<HTMLElement>('[data-part="item"]'));
/**
 * The two selects are §10's selects; the panel stamps its own part name (`value` / `delegate`) on the
 * control, so the grid ITEM -- the element the wrapping grid sizes -- is the nearest `input-select` root.
 *
 * @param ctx - The play context.
 * @param name - The select part name.
 * @returns The input-select root element.
 */
const selectRoot = (ctx: Ctx, name: string): HTMLElement => part(ctx, name).closest('[data-ui="input-select"]') as HTMLElement;

export const plays: Record<string, (ctx: Ctx) => Promise<void>> = {
  /** The resting frame: every verdict offered, nothing chosen, and a commit that refuses to fire. */
  Default: async (ctx) => {
    const el = root(ctx);
    await expect(el.dataset.ui, 'the root carries the component hook').toBe('approval-panel');
    await expect(el.getAttribute('role'), 'the panel is a region').toBe('region');
    await expect(el.getAttribute('aria-label'), 'named by the subject').toBe(SUBJECT.label);
    await expect(el.dataset.state, 'nothing selected and nothing committed').toContain('pending');
    // The decision is a radio group: one real radio per verdict, shared name.
    await expect(verdictRoot(ctx).getAttribute('role'), 'the verdicts are a radiogroup').toBe('radiogroup');
    const controls = verdictControls(ctx);
    await expect(controls.length, 'one radio per declared verdict').toBe(VERDICTS.length);
    await expect(controls.every((c) => c.type === 'radio'), 'every verdict is a real radio').toBe(true);
    await expect(new Set(controls.map((c) => c.name)).size, 'the verdicts share one group name').toBe(1);
    await expect(controls.some((c) => c.checked), 'no verdict is chosen in the resting frame').toBe(false);
    const group = part(ctx, 'verdict-group');
    await expect(group.getAttribute('role'), 'the decision is a labelled group').toBe('group');
    await expect(verdictRoot(ctx).getAttribute('aria-labelledby'), 'the radiogroup is named by the decision label').toBe(part(ctx, 'verdict-label').id);
    await expect(text(part(ctx, 'verdict-label')), 'the decision group carries its own label').not.toBe('');
    // Tone reinforces the verdict's own word; never the only signal.
    const items = verdictItems(ctx);
    await expect(items.map((item) => item.dataset.tone), 'each verdict carries the tone its outcome means').toEqual(VERDICTS.map((v) => VERDICT_TONE[v.outcome]));
    // Row clears the touch floor token; a wrapped label grows taller.
    await motionSettled(ctx);
    const rowFloor = anchorPx(ctx, 'component.field.height');
    for (const item of items) {
      await expect(text(item), 'every verdict is a word, not a colour alone').not.toBe('');
      const rowH = item.getBoundingClientRect().height;
      await expect(rowH, 'every verdict row clears the touch floor').toBeGreaterThanOrEqual(rowFloor);
    }
    // Each optional select has a visible label and a resting word, not a prompt.
    for (const name of ['value', 'delegate']) {
      await expect(text(part(ctx, name)), `the ${name} select shows its resting word`).toContain('Select');
      const select = selectRoot(ctx, name);
      await expect(text(select.querySelector('[data-part="label"]')), `the ${name} select carries a visible label`).not.toBe('');
    }
    // Rationale is required only by a verdict declaring requiresRationale.
    await expect(part(ctx, 'field').getAttribute('aria-required'), 'no verdict is chosen, so nothing is yet required').toBeNull();
    await expect(part(ctx, 'field').tagName.toLowerCase(), 'the declared field element is a textarea').toBe('textarea');
    const fieldId = part(ctx, 'field').id;
    await expect(fieldId, 'the field carries an id for its label').not.toBe('');
    const named = ctx.canvasElement.querySelector(`label[for="${fieldId}"]`);
    await expect(named, 'the field is bound to a label element').not.toBeNull();
    await expect(text(named), 'the visible label carries the word').toContain('Rationale');
    // The label spans concatenate; the name is stated once exactly.
    await expect(part(ctx, 'field').getAttribute('aria-label'), 'the field is named exactly').toBe('Rationale');
    // Commit refuses while no verdict is chosen: no accidental decisions.
    await expect(commit(ctx).getAttribute('aria-disabled'), 'the commit is disabled with nothing chosen').toBe('true');
    await expect(text(own(ctx, 'badge')), 'nothing committed reads pending').toBe('Pending');
    await expect(text(part(ctx, 'actor')), 'no actor is invented before a decision').toBe('');
    // Choosing a verdict marks the draft only; nothing is committed.
    await userEvent.click(controls[0]!);
    await expect(controls[0]!.checked, 'the chosen verdict is the checked radio').toBe(true);
    await expect(root(ctx).dataset.state, 'a chosen verdict is the draft state').toContain('draft');
    await expect(text(own(ctx, 'badge')), 'a draft commits nothing').toBe('Pending');
    // This verdict does not require a rationale, so its commit stays open.
    await expect(part(ctx, 'field').getAttribute('aria-required'), 'a non-requiring verdict leaves the field free').toBeNull();
    await expect(commit(ctx).getAttribute('aria-disabled'), 'a non-requiring verdict commits without a rationale').not.toBe('true');
  },

  /** Draft: the requiring verdict keeps the commit shut until the rationale is non-empty. */
  Draft: async (ctx) => {
    const requiring = verdictControls(ctx)[1]!;
    await userEvent.click(requiring);
    await expect(requiring.checked, 'the requiring verdict is the checked radio').toBe(true);
    await expect(part(ctx, 'field').getAttribute('aria-required'), 'the requiring verdict makes the field required').toBe('true');
    await expect(root(ctx).dataset.state, 'a selection with no rationale is still a draft').toContain('draft');
    await expect(commit(ctx).getAttribute('aria-disabled'), 'an empty rationale keeps the commit shut').toBe('true');
    await userEvent.click(commit(ctx));
    await expect(part(ctx, 'field').getAttribute('aria-invalid'), 'the field reports what is missing').toBe('true');
    await expect(root(ctx).dataset.state, 'nothing is committed by a refused submit').toContain('draft');
    await userEvent.type(part(ctx, 'field'), 'The indemnity schedule was not agreed with legal.');
    await expect(commit(ctx).getAttribute('aria-disabled'), 'a non-empty rationale opens the commit').not.toBe('true');
  },

  /** Pending: nothing is chosen, so there is nothing to commit. */
  Pending: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the resting frame carries the pending state').toContain('pending');
    for (const control of verdictControls(ctx)) {
      await expect(control.checked, 'no verdict is chosen in the pending frame').toBe(false);
    }
    await expect(commit(ctx).getAttribute('aria-disabled'), 'the commit is shut with nothing chosen').toBe('true');
  },

  /** Read-only: the committed decision, its actor and its instant, and no editable control at all. */
  ReadOnly: async (ctx) => {
    await expect(root(ctx).dataset.state, 'a committed decision is read-only').toContain('read-only');
    await expect(root(ctx).dataset.state, 'the committed word rides on the root').toContain('approved');
    await expect(text(own(ctx, 'badge')), 'the committed verdict is a word').toBe('Approved');
    await expect(own(ctx, 'badge').querySelector('svg'), 'and a glyph, never a colour alone').not.toBeNull();
    await expect(text(part(ctx, 'actor')), 'the decision names who made it').toBe(ACTOR.name);
    await expect(part(ctx, 'timestamp').getAttribute('datetime'), 'the decision carries its instant').not.toBeNull();
    await expect(text(part(ctx, 'timestamp')), 'the instant is rendered, not left blank').not.toBe('');
    // Editable controls leave the frame but stay in the DOM for reopening.
    for (const name of ['panel', 'field', 'value', 'delegate']) {
      await expect(shown(part(ctx, name)), `the ${name} part is not editable in the read-only frame`).toBe(false);
      await expect(part(ctx, name), `the ${name} part stays in the DOM`).not.toBeNull();
    }
    await expect(shown(part(ctx, 'verdict-group')), 'the decision group is not editable once decided').toBe(false);
    await expect(part(ctx, 'verdict-group'), 'the decision group stays in the DOM').not.toBeNull();
    await expect(shown(commit(ctx)), 'the commit control is not editable once decided').toBe(false);
    await expect(commit(ctx), 'the commit control stays in the DOM').not.toBeNull();
    for (const item of verdictItems(ctx)) {
      await expect(shown(item), 'a verdict is not editable once decided').toBe(false);
    }
    await expect(shown(part(ctx, 'decision')), 'the audit line stays on the screen').toBe(true);
  },

  /** Approved: the same read-only frame, reading its own word. */
  Approved: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the approved state is on the root').toContain('approved');
    await expect(text(own(ctx, 'badge')), 'the badge says approved').toBe('Approved');
    await expect(shown(commit(ctx)), 'the read-only frame has no commit control in sight').toBe(false);
  },

  /** Rejected: a different word, a different glyph, and the reason code that was committed with it. */
  Rejected: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the rejected state is on the root').toContain('rejected');
    await expect(text(own(ctx, 'badge')), 'the badge says rejected').toBe('Rejected');
    await expect(own(ctx, 'badge').querySelector('svg'), 'the rejected mark is a glyph as well').not.toBeNull();
    await expect(text(part(ctx, 'actor')), 'the decision names who rejected it').toBe(ACTOR.name);
  },

  /** Escalated: a delegated decision reads escalated, and the record names the delegate. */
  Escalated: async (ctx) => {
    await expect(root(ctx).dataset.state, 'a delegated decision is the escalated state').toContain('escalated');
    await expect(text(own(ctx, 'badge')), 'the badge says escalated').toBe('Escalated');
    await expect(text(part(ctx, 'actor')), 'the record still names who committed it').toBe(ACTOR.name);
    await expect(text(part(ctx, 'delegatee')), 'the record names the delegate the case was routed to').toBe(DELEGATE.name);
  },

  /** Saving: the commit carries the running indicator and the whole panel is shut until it resolves. */
  Saving: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the saving state is on the root').toContain('saving');
    await expect(shown(own(ctx, 'indicator')), 'the running indicator is drawn').toBe(true);
    await expect(commit(ctx).getAttribute('aria-busy'), 'the commit announces it is busy').toBe('true');
    await expect(verdictRoot(ctx).dataset.state ?? '', 'the radio group carries the disabled state').toContain('disabled');
    await expect(verdictControls(ctx).every((control) => control.disabled), 'a verdict is disabled while the decision saves').toBe(true);
    await expect(part(ctx, 'field').getAttribute('aria-disabled'), 'the field is disabled while the decision saves').toBe('true');
    // disabled (not aria-disabled alone): controls cannot edit a draft.
    await expect((part(ctx, 'field') as HTMLTextAreaElement).disabled, 'the field refuses typing while the decision saves').toBe(true);
    for (const name of ['value', 'delegate']) {
      await expect(selectRoot(ctx, name).getAttribute('data-state') ?? '', `the ${name} select is disabled while the decision saves`).toContain('disabled');
    }
  },

  /** Error: above the commit, and the panel stays editable so the rationale is not re-typed. */
  Error: async (ctx) => {
    await expect(root(ctx).dataset.state, 'the error state is on the root').toContain('error');
    await expect(shown(part(ctx, 'error')), 'the error part is in the frame').toBe(true);
    await expect(text(part(ctx, 'error')), 'the page supplied the message').toContain('already decided');
    await expect(part(ctx, 'error').getAttribute('role'), 'the message is announced').toBe('alert');
    await expect(shown(part(ctx, 'field')), 'the panel stays editable after a refusal').toBe(true);
    await expect(shown(commit(ctx)), 'the commit stays in the frame for the retry').toBe(true);
  },

  /** Geometry: the one column the field, the selects and the verdict group share, the wrapping grid the
   *  two selects ride in, and the size each control is allowed to take inside it. Every band is read off
   *  the frame the story is given, so the same source holds at 1280 and at 320. */
  Geometry: async (ctx) => {
    const el = root(ctx);
    await motionSettled(ctx);
    await expect(revealed(el).revealed, revealed(el).why).toBe(true);
    const panel = part(ctx, 'panel').getBoundingClientRect();
    // One column: field, selects and verdict group start together.
    const field = part(ctx, 'field').getBoundingClientRect();
    anchored(field.left, panel.left, 1, { ...ctx, label: 'the field starts where its panel starts' });
    anchored(field.width, panel.width, 1, { ...ctx, label: 'the field against its panel' });
    // Selects ride a wrapping grid at control width, never a horizontal scrollbar.
    const grid = part(ctx, 'selects').getBoundingClientRect();
    anchored(grid.left, field.left, 1, { ...ctx, label: 'the selects grid shares the column left edge' });
    const selectWidth = anchorPx(ctx, 'component.select.width');
    const names = ['value', 'delegate'];
    const boxes = names.map((name) => selectRoot(ctx, name).getBoundingClientRect());
    anchored(boxes[0]!.left, grid.left, 1, { ...ctx, label: 'the first select shares the grid left edge' });
    for (const [i, box] of boxes.entries()) {
      anchored(box.width, Math.min(grid.width, selectWidth), 1, { ...ctx, label: `the ${names[i]} select width` });
    }
    if (grid.width >= selectWidth * 2 + 1) {
      anchored(boxes[0]!.top, boxes[1]!.top, 1, { ...ctx, label: 'the two selects sit on one row while the frame holds them' });
      anchored(boxes[1]!.left - boxes[0]!.right, 'space.3', 1, { ...ctx, label: 'the second select is laid out past the first' });
    } else {
      anchored(boxes[1]!.left, grid.left, 1, { ...ctx, label: 'a wrapped select keeps the grid left edge' });
      anchored(boxes[1]!.top - boxes[0]!.bottom, 'space.3', 1, { ...ctx, label: 'a wrapped select drops below the first' });
    }
    // Verdict group spans the column; each verdict is content-sized, not a bar.
    const group = part(ctx, 'verdict-group').getBoundingClientRect();
    anchored(group.left, panel.left, 1, { ...ctx, label: 'the verdict group starts where its panel starts' });
    anchored(group.width, panel.width, 1, { ...ctx, label: 'the verdict group against its panel' });
    const items = verdictItems(ctx);
    await expect(items.length, 'every verdict renders one radio row').toBe(VERDICTS.length);
    // Row clears the touch floor token: a wrapped label grows the row.
    const rowFloor = anchorPx(ctx, 'component.field.height');
    const firstRow = items[0]!.getBoundingClientRect();
    anchored(firstRow.height, rowFloor, 1, { ...ctx, label: 'a verdict row clears the touch floor' });
    anchored((firstRow.left + firstRow.right) / 2, group.width / 2, (group.width - firstRow.width) / 2, { ...ctx, label: 'a verdict is a control, not a full-width bar' });
    anchored(Math.min(verdictRoot(ctx).getBoundingClientRect().width, 44), 44, 1, { ...ctx, label: 'a verdict still clears the touch floor in width' });
    const dot = items[0]!.querySelector(':scope > span[aria-hidden="true"]') as HTMLElement;
    anchored(dot.getBoundingClientRect().width, 'icon.size.md', 1, { ...ctx, label: 'the verdict dot' });
    // The commit clears the touch floor, and is a control rather than a full-width bar.
    const button = commit(ctx).getBoundingClientRect();
    anchored(button.height, 44, 1, { ...ctx, label: 'the commit control height' });
    anchored(Math.min(button.width, 44), 44, 1, { ...ctx, label: 'the commit control clears the touch floor' });
    anchored((button.left + button.right) / 2, panel.width / 2, (panel.width - button.width) / 2, { ...ctx, label: 'the commit control is not a full-width bar' });
    anchored(el.scrollWidth, el.clientWidth, 1, { ...ctx, label: 'the panel never scrolls sideways' });
  },
};
