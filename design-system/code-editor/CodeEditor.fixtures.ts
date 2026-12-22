/** Story data for CodeEditor; the generated stories read these exports. */
import type { CodeEditorHandle, CursorPosition } from '../core/code-editor/core';

/** The page's own record of what the surface reported. The plays read these back. */
export const typed: string[] = [];
export const cursors: CursorPosition[] = [];
/** The `onReady` handles, newest last. `reset()` leaves them: a story's editor mounts before its play runs. */
export const handles: CodeEditorHandle[] = [];
/**
 * Clear the recorded typed text and cursor positions.
 * @returns Nothing.
 */
export const reset = () => {
  typed.length = 0;
  cursors.length = 0;
};

/** The document the resting frame holds, and the statement a play types over it. */
export const SAMPLE = 'select id, title, priority\nfrom work_items\nwhere priority = \'Urgent\'\norder by created_at desc;';
export const TYPED = 'select 1 from work_items';

const record = {
  onChange: (text: string) => {
    typed.push(text);
  },
  onCursor: (position: CursorPosition) => {
    cursors.push(position);
  },
  onReady: (handle: CodeEditorHandle) => {
    handles.push(handle);
  },
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: { id: 'ce-default', language: 'sql', ariaLabel: 'Statement', value: SAMPLE, ...record },
  // The contract's one declared state: the read-only ground the editor repaints on.
  'read-only': { readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {};
