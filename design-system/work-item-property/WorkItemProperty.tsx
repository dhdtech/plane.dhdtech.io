/** WorkItemProperty: one work-item metadata property in icon-only or text mode. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import {
  Boxes, Bug, Calendar, CircleDot, CornerDownRight, ExternalLink, Flag, Gauge, Lock, Paperclip, RefreshCw,
  Tag, UserRound,
} from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';

export type PropertyKind =
  | 'state' | 'priority' | 'date' | 'assignee' | 'label' | 'cycle' | 'module'
  | 'estimate' | 'ticket-type' | 'link' | 'attachment' | 'sub-issue';

export interface WorkItemPropertyProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  kind: PropertyKind;
  value: string;
  mode?: 'icon' | 'text';
  meta?: string | null;
  overdue?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onActivate?: (kind: string, value: string) => void;
}

const ICON: Record<PropertyKind, ReactNode> = {
  state: <CircleDot aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  priority: <Flag aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  date: <Calendar aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  assignee: <UserRound aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  label: <Tag aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  cycle: <RefreshCw aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  module: <Boxes aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  estimate: <Gauge aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  'ticket-type': <Bug aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  link: <ExternalLink aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  attachment: <Paperclip aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  'sub-issue': <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
};

const KIND_KEY: Record<PropertyKind, string> = {
  state: 'kindState', priority: 'kindPriority', date: 'kindDate', assignee: 'kindAssignee', label: 'kindLabel',
  cycle: 'kindCycle', module: 'kindModule', estimate: 'kindEstimate', 'ticket-type': 'kindTicketType',
  link: 'kindLink', attachment: 'kindAttachment', 'sub-issue': 'kindSubIssue',
};

export const WorkItemProperty = forwardRef<HTMLDivElement, WorkItemPropertyProps>(function WorkItemProperty(
  { kind, value, mode = 'text', meta = null, overdue = false, selected = false, disabled = false, onActivate, className, ...rest },
  ref,
) {
  const t = translatorFor('work-item-property');
  const kindLabel = t(KIND_KEY[kind]);
  const state = joinStates(disabled && 'disabled', overdue && 'overdue', selected && 'selected');
  const hidden = mode === 'icon' ? 'sr-only' : '';
  const label = t('propertyLabel', { label: kindLabel, value });

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-property"
      data-part="root"
      data-state={state}
      data-kind={kind}
      data-mode={mode}
      role="group"
      aria-label={label}
      className={cx('inline-flex min-w-0 items-center gap-1 text-caption text-text-body', disabled && 'text-text-muted', className)}
    >
      <button
        type="button"
        data-part="trigger"
        disabled={disabled}
        aria-disabled={disabled || undefined}
        aria-label={label}
        onClick={() => { if (!disabled) onActivate?.(kind, value); }}
        className={`${TOUCH} inline-flex min-w-0 items-center gap-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-caption text-text-body ${FOCUS} disabled:opacity-[var(--opacity-disabled)]`}
      >
        <span data-part="icon" aria-hidden="true" className="inline-flex shrink-0 items-center text-text-muted">
          {ICON[kind]}
        </span>
        <span data-part="label" className={`shrink-0 text-text-muted ${hidden}`}>{kindLabel}</span>
        <span data-part="value" className={`min-w-0 truncate whitespace-nowrap ${overdue ? 'font-medium text-state-overdue' : 'text-text-body'} ${hidden}`}>
          {value}
        </span>
      </button>
      {disabled && <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] shrink-0 text-text-muted" />}
      {meta && (
        <span data-part="meta" data-text="single" className="min-w-0 truncate whitespace-nowrap text-caption text-text-muted">
          {meta}
        </span>
      )}
      {disabled && (
        <span data-part="meta" data-text="single" className="whitespace-nowrap text-caption text-text-muted">
          {t('gated')}
        </span>
      )}
    </div>
  );
});

