/** Story data for AnnotationLayer read by the generated story file. */
import type { Annotation } from '../core/annotation-layer/core';

const PAGE_1 = [
  'Clause 1. The supplier shall deliver the goods within thirty days of the order.',
  'Clause 2. Payment falls due on the fifteenth day of the month following delivery.',
  'Clause 3. Either party may terminate on sixty days written notice.',
  'Clause 4. Title to the goods passes to the buyer on delivery.',
  'Clause 5. Each party shall keep the other’s information confidential.',
].join('\n');

const PAGE_2 = [
  'Clause 6. The governing law is the law of the buyer’s principal place of business.',
  'Clause 7. Any dispute goes first to mediation before a single mediator.',
  'Clause 8. Notices must be in writing and sent to the registered address.',
  'Clause 9. This agreement may be signed in counterparts.',
].join('\n');

/** Two rendered pages of the composed viewer; the component lays its anchors over them and never re-fetches. */
const PAGES: string[] = [PAGE_1, PAGE_2];

// Each quote matches its clause; anchors skip clauses so rail ordinals never collide.
const QUOTE_1 = 'thirty days of the order';
const QUOTE_2 = 'sixty days written notice';
const QUOTE_3 = 'keep the other’s information confidential';
const QUOTE_4 = 'Notices must be in writing';

/**
 * Build one annotation anchored to a quote on a page.
 *
 * @param id - Annotation identifier.
 * @param rect - Anchor rectangle on the page.
 * @param quote - Anchored quote, or null.
 * @param author - Annotation author.
 * @param body - Annotation body text.
 * @param extra - Optional overrides merged into the annotation.
 * @param page - Page number carrying the anchor.
 * @returns The annotation fixture.
 */
const note = (
  id: string, rect: { x: number; y: number; width: number; height: number }, quote: string | null, author: string, body: string,
  extra: Partial<Annotation> = {}, page = 1,
): Annotation => ({
  id, anchor: { page, rect, quote, prefix: null, suffix: null }, author, body,
  createdAt: '2026-03-04T09:15:00.000Z', state: 'open', unread: false, replies: [], ...extra,
});

/** The anchors are deliberately smaller than the touch floor: the marker's own box is the declared anchor size. */
const A1 = note('a1', { x: 40, y: 24, width: 24, height: 16 }, QUOTE_1, 'Dana Alves', 'Thirty days is shorter than the framework agreement allows.');
const A2 = note('a2', { x: 90, y: 62, width: 30, height: 14 }, QUOTE_2, 'Mira Costa', 'Sixty days should be ninety for a contract of this size.');
const A3 = note('a3', { x: 24, y: 104, width: 28, height: 18 }, QUOTE_3, 'Rui Pinto', 'Check this against the mutual NDA already in place.');
const A4 = note('a4', { x: 60, y: 62, width: 26, height: 16 }, QUOTE_4, 'Dana Alves', 'Already resolved in the last redline.', { state: 'resolved', replies: [{ id: 'r1', author: 'Rui Pinto', body: 'Agreed, closing this.', createdAt: '2026-03-05T11:02:00.000Z' }] }, 2);

/**
 * Attaches two sample replies to an annotation.
 *
 * @param a - the annotation to copy.
 * @returns a copy carrying two replies.
 */
const withReplies = (a: Annotation): Annotation => ({
  ...a,
  replies: [
    { id: `${a.id}-r1`, author: 'Rui Pinto', body: 'Checked against the last redline — no change needed.', createdAt: '2026-03-05T11:02:00.000Z' },
    { id: `${a.id}-r2`, author: 'Mira Costa', body: 'Confirmed.', createdAt: '2026-03-06T08:40:00.000Z' },
  ],
});

/** A page set whose text no longer holds the quote: the anchor is stale, never dropped. */
const PAGES_MOVED: string[] = [PAGE_1.replace(QUOTE_1, 'ninety days of the order'), PAGE_2];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'anno-default', src: '/docs/contract.pdf', annotations: [A1, A2, A3, A4], pages: PAGES, showResolved: true },
  'selected': { id: 'anno-selected', selectedId: 'a1', annotations: [{ ...A1, unread: true, replies: withReplies(A1).replies }, A2, A3] },
  // `draft` is a drawn rectangle: no prop carries it, so the play tells the frame.
  'draft': {},
  'read-only': { id: 'anno-readonly', readOnly: true, selectedId: 'a1' },
  'resolved': { id: 'anno-resolved', showResolved: true, selectedId: 'a4' },
  'unread': { id: 'anno-unread', annotations: [{ ...A1, unread: true }, { ...A2, unread: true }, A3] },
  'stale': { id: 'anno-stale', pages: PAGES_MOVED },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': {
    id: 'anno-long', src: '/docs/contract.pdf', pages: PAGES, showResolved: true,
    annotations: [note('long', { x: 12, y: 20, width: 22, height: 14 }, QUOTE_1, 'Dana Alves', 'The delivery window in this clause is materially shorter than the one the framework agreement sets out, and the difference needs to be reconciled before the redline is accepted.')],
  },
  emoji: { id: 'anno-emoji', src: '/docs/contract.pdf', pages: PAGES, showResolved: true, annotations: [note('emoji', { x: 12, y: 20, width: 22, height: 14 }, QUOTE_2, '✅ Rui Pinto', 'Confirm the date 🚀')] },
  diacritics: { id: 'anno-dia', src: '/docs/contract.pdf', pages: PAGES, showResolved: true, annotations: [note('dia', { x: 12, y: 20, width: 22, height: 14 }, QUOTE_3, 'Mira Costa', 'Verificar a configuração — ação pendente.')] },
  rtl: { id: 'anno-rtl', src: '/docs/contract.pdf', pages: PAGES, showResolved: true, annotations: [note('rtl', { x: 12, y: 20, width: 22, height: 14 }, QUOTE_4, 'دانة ألفيس', 'تحقق من الإعداد')] },
};
