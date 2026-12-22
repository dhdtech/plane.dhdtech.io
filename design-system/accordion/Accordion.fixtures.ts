/** Story data for Accordion; the generated stories read these exports. */
import { createElement } from 'react';

/**
 * Every declared state's frame is only as real as the sections it is drawn from, so these are prose.
 *
 * @param text - The paragraph text.
 * @returns The paragraph element for the given text.
 */
const paragraph = (text: string) => createElement('p', null, text);

export const SECTIONS = [
  {
    id: 'scope',
    title: 'Scope of Cycle 12 — Sprint 4',
    content: paragraph('Every work item in Cycle 12, including bugs and design tasks carried over from the backlog.'),
  },
  {
    id: 'rules',
    title: 'Definition of done',
    content: paragraph('Acceptance criteria met, reviewed by an assignee, and every linked sub-item completed.'),
  },
  {
    id: 'exports',
    title: 'Exports',
    content: paragraph('CSV and JSON, one row per work item, with state, priority, assignee and labels.'),
  },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // Uncontrolled rest: every section starts collapsed and its trigger says so.
  default: { children: SECTIONS },
  // `openNodes` names which sections are open -- here the first.
  open: { openNodes: ['scope'] },
  closed: { openNodes: [] },
  // Open AND disabled: a visible section shows the state, not a blank one.
  disabled: { disabled: true, openNodes: ['scope'] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};

/** The frames the generated stories cannot carry: `multi` (several sections open at once) and a
 *  per-section `disabled` on an otherwise enabled accordion. Both are declared shapes -- a prop and a
 *  field on `AccordionSection` -- with their own observable, and the generated set (the three contract
 *  states, open/closed/disabled) reaches neither. Read by Accordion.more.stories.ts. */
export const moreArgs = {
  multi: { multi: true, openNodes: ['scope', 'rules'] },
  sectionDisabled: {
    children: [SECTIONS[0], { ...SECTIONS[1], disabled: true }, SECTIONS[2]],
  },
};
