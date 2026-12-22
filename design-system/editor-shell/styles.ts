/** Shared token class strings for the editor family. */

export const FOCUS =
  'focus-visible:outline-none focus-visible:ring-[length:var(--focus-ring-width)] focus-visible:ring-focus-ring focus-visible:ring-offset-[length:var(--focus-ring-offset)] focus-visible:ring-offset-surface-default';

export const TARGET = 'min-h-[44px] min-w-[44px]';

export const CONTROL =
  `inline-flex items-center justify-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-[length:var(--font-size-sm)] text-text-body hover:bg-surface-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] aria-disabled:cursor-not-allowed aria-disabled:opacity-[var(--opacity-disabled)] ${TARGET} ${FOCUS}`;

export const GHOST =
  `inline-flex items-center justify-center gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-transparent bg-transparent px-1.5 text-[length:var(--font-size-sm)] text-text-body hover:bg-surface-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-[var(--opacity-disabled)] ${TARGET} ${FOCUS}`;

export const PANEL =
  'rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised shadow-[var(--shadow-md)] text-text-body';

export const FIELD =
  `w-full min-w-0 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-control bg-surface-raised px-2 text-[length:var(--font-size-sm)] text-text-body placeholder:text-text-muted ${TARGET} ${FOCUS}`;

export const ROOT = 'relative flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body';

export const PROSE =
  '[&_a]:text-text-link [&_blockquote]:border-s-[length:var(--border-width-medium)] [&_code]:font-mono';
