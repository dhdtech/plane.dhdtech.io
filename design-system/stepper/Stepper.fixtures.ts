/**
 * Story data for Stepper -- the model fills it.
 * The generated stories read these exports and nothing else.
 */
import type { Step } from '../types';

/**
 * Builds one step fixture.
 *
 * @param label - The step label.
 * @param status - The step status.
 * @param optional - Whether the step is optional.
 * @returns The step fixture.
 */
const step = (label: string, status: Step['status'], optional = false): Step => ({ label, status, ...(optional ? { optional } : {}) });

/** Three steps: short enough that the run needs no summary row, long enough to show every status. */
export const STEPS: Step[] = [step('Draft', 'complete'), step('Review', 'current'), step('Publish', 'complete')];

const ERROR_STEPS: Step[] = [step('Draft', 'complete'), step('Review', 'current'), step('Publish', 'error')];
const DISABLED_STEPS: Step[] = [step('Draft', 'complete'), step('Review', 'current'), step('Publish', 'disabled')];

/** The same run, one step further on: `currentStep` and the declared status move together. */
const LATER_STEPS: Step[] = [step('Draft', 'complete'), step('Review', 'complete'), step('Publish', 'current')];

/** Six steps: past the point where the run is summarised rather than read in full. The last is optional. */
export const LONG_STEPS: Step[] = [
  step('Draft', 'complete'),
  step('Review', 'complete'),
  step('Approval', 'current'),
  step('Signature', 'complete', true),
  step('Publication', 'complete'),
  step('Archive', 'complete'),
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { steps: STEPS, orientation: 'horizontal', clickable: true, currentStep: 1 },
  // `currentStep` is zero-based: 2 is the third step.
  current: { currentStep: 2, steps: LATER_STEPS },
  // No prop drives the pressed marker; this play is the gesture.
  active: {},
  error: { steps: ERROR_STEPS },
  disabled: { steps: DISABLED_STEPS },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {
  // The summary row belongs to a long run, so the step count supplies it.
  progress: { with: { steps: LONG_STEPS, currentStep: 2 }, without: { steps: STEPS } },
  'step-list': { with: { steps: LONG_STEPS, currentStep: 2 }, without: { steps: STEPS } },
};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

const many: Step[] = Array.from({ length: 12 }, (_unused, index) =>
  step(`Step ${index + 1}`, index < 4 ? 'complete' : index === 4 ? 'current' : 'disabled'),
);

export const stressArgs: Record<string, Record<string, unknown>> = {
  empty: { steps: [] },
  one: { steps: [STEPS[1]] },
  many: { steps: many, currentStep: 4 },
  'long-text': { steps: [STEPS[0], step('Approval by the regional controller before the period is closed', 'current'), STEPS[2]] },
  emoji: { steps: [STEPS[0], step('✅ Review', 'current'), STEPS[2]] },
  diacritics: { steps: [step('Rascunho', 'complete'), step('Revisão', 'current'), step('Publicação', 'complete')] },
  rtl: { steps: [step('مسودة', 'complete'), step('مراجعة', 'current'), step('نشر', 'complete')] },
};

/** The vertical axis prefers long labels (§34), so the fixture carries them. */
export const VERTICAL_STEPS: Step[] = [
  step('Draft the statement of work', 'complete'),
  step('Review by the regional controller', 'current'),
  step('Publication', 'complete'),
];

/** The axes the generated stories cannot reach: the vertical run, a read-only run, and an empty run. */
export const moreArgs = {
  vertical: { steps: VERTICAL_STEPS, orientation: 'vertical' as const, currentStep: 1 },
  notClickable: { steps: STEPS, clickable: false },
  empty: { steps: [] as Step[] },
};
