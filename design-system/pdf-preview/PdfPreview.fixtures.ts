/**
 * Story data for PdfPreview; the generated stories read these exports and nothing else.
 */
import fixturePdf from '../assets/fixture.pdf';

/** The real document the stories open: a twelve-page PDF shipped beside the marks. */
export const PDF = fixturePdf;
export const TITLE = 'Cycle 12 — Sprint 4 report';

/** A URL nothing listens on, so the failure is a real one the browser reported, never a boolean we set. */
export const UNREACHABLE = 'http://127.0.0.1:9/offline-fixture.pdf';

/** The src the Loading story pins once the frame is on screen; matched by the request handler in the play. */
export const HANGING_SRC = '/__pdf-preview-hanging__';

/** How many times the error frame's retry has been fired. Reset by the play that reads it. */
export const retries: number[] = [];
/**
 * Record one retry attempt.
 *
 * @returns Nothing.
 */
export const recordRetry = () => {
  retries.push(retries.length + 1);
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Resting frame is the document open; the trigger frame is its own story.
  default: { src: PDF, title: TITLE, open: true, onRetry: recordRetry },
  open: { open: true },
  closed: { open: false },
  // loading has no prop driver: the pinned request is told by its play.
  loading: {},
  error: { src: UNREACHABLE },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // trigger is optional: an uncontrolled preview draws its own trigger button.
  trigger: { with: { open: undefined }, without: { open: true } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { src: PDF, title: TITLE + ' — consolidated statements, notes and auditor remarks for the period', open: true },
  emoji: { src: PDF, title: '📄 Quarterly report', open: true },
  diacritics: { src: PDF, title: 'Relatório trimestral — ação e correção', open: true },
  rtl: { src: PDF, title: 'التقرير الربع سنوي', open: true },
};
