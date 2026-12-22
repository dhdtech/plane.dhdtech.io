/** WorkItemIdentifier: compact identifier chip with truncation, ticket-type and layout icons, and save status. */
import { forwardRef, useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import {
  BarChart2, Bookmark, Bug, Calendar, CheckSquare, Clock, Columns3, CornerDownRight, LayoutGrid, List, Lock,
  RefreshCw, Sparkles, Star, Wrench,
} from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';

export type TicketType = 'task' | 'bug' | 'story' | 'epic' | 'feature' | 'chore' | 'sub-task';
export type LayoutIcon = 'none' | 'list' | 'board' | 'calendar' | 'gantt' | 'timeline';
export type SaveStatus = 'idle' | 'loading' | 'saved' | 'error';

export interface WorkItemIdentifierProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  identifier: string;
  ticketType?: TicketType;
  layoutIcon?: LayoutIcon;
  saveStatus?: SaveStatus;
  maxWidth?: number;
  onMeasure?: (width: number) => void;
  onRetry?: () => void;
}

const TYPE_ICON: Record<TicketType, ReactNode> = {
  task: <CheckSquare aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  bug: <Bug aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  story: <Bookmark aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  epic: <Sparkles aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  feature: <Star aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  chore: <Wrench aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  'sub-task': <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
};

const LAYOUT_ICON: Record<Exclude<LayoutIcon, 'none'>, ReactNode> = {
  list: <List aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  board: <LayoutGrid aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  calendar: <Calendar aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  gantt: <BarChart2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
  timeline: <Clock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />,
};

const TYPE_KEY: Record<TicketType, string> = {
  task: 'typeTask', bug: 'typeBug', story: 'typeStory', epic: 'typeEpic',
  feature: 'typeFeature', chore: 'typeChore', 'sub-task': 'typeSubTask',
};
const LAYOUT_KEY: Record<Exclude<LayoutIcon, 'none'>, string> = {
  list: 'layoutList', board: 'layoutBoard', calendar: 'layoutCalendar', gantt: 'layoutGantt', timeline: 'layoutTimeline',
};

export const WorkItemIdentifier = forwardRef<HTMLDivElement, WorkItemIdentifierProps>(function WorkItemIdentifier(
  {
    identifier, ticketType = 'task', layoutIcon = 'none', saveStatus = 'idle', maxWidth = 240,
    onMeasure, onRetry, className, style, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-identifier');
  const elRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (typeof width === 'number') onMeasure?.(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [onMeasure]);

  const state = joinStates(
    saveStatus === 'loading' && 'loading',
    saveStatus === 'saved' && 'saved',
    saveStatus === 'error' && 'error',
  );
  const statusText = saveStatus === 'loading' ? t('loading') : saveStatus === 'saved' ? t('saved') : saveStatus === 'error' ? t('error') : '';

  return (
    <div
      {...rest}
      ref={(node) => {
        elRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      data-ui="work-item-identifier"
      data-part="root"
      data-state={state}
      role="group"
      aria-label={t('rootLabel', { identifier })}
      data-measured={maxWidth}
      style={{ maxWidth, ...style }}
      className={cx('inline-flex min-w-0 items-center gap-2 text-caption text-text-body', className)}
    >
      <span data-part="ticket-type-icon" title={t(TYPE_KEY[ticketType])} className="inline-flex shrink-0 items-center text-text-muted">
        {TYPE_ICON[ticketType]}
        <span className="sr-only">{t(TYPE_KEY[ticketType])}</span>
      </span>
      <span
        data-part="identifier"
        data-text="single"
        title={identifier}
        aria-label={identifier}
        className="min-w-0 truncate whitespace-nowrap font-medium text-text-heading"
      >
        {identifier}
      </span>
      <span data-part="layout-icon" hidden={layoutIcon === 'none'} title={layoutIcon === 'none' ? undefined : t(LAYOUT_KEY[layoutIcon])} className="inline-flex shrink-0 items-center text-text-muted">
        {layoutIcon !== 'none' && (
          <>
            {LAYOUT_ICON[layoutIcon]}
            <span className="sr-only">{t(LAYOUT_KEY[layoutIcon])}</span>
          </>
        )}
      </span>
      <span data-part="status" role="status" aria-live="polite" data-text="whole" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-text-muted">
        {saveStatus === 'loading' && <RefreshCw aria-hidden="true" className="motion-safe:animate-spin h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
        {saveStatus === 'error' && <Lock aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)] text-state-failed" />}
        {statusText}
      </span>
      <button
        type="button"
        data-part="retry"
        hidden={saveStatus !== 'error'}
        onClick={() => onRetry?.()}
        className={`${TOUCH} shrink-0 border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption text-text-body`}
      >
        {t('retry')}
      </button>
      {saveStatus === 'error' && (
        <span data-part="error" role="alert" data-text="wrap" className="min-w-0 break-words text-caption text-error">
          {t('error')}
        </span>
      )}
    </div>
  );
});

