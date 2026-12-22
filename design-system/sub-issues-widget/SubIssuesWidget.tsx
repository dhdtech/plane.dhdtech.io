/** SubIssuesWidget: nested sub-issue hierarchy with create/edit/remove, grouping, filtering and max-depth peek. */
import { forwardRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown, ChevronRight, CornerDownRight, Eye, GitBranch, Pencil, Plus, Trash2 } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';
import type { SubIssueNode } from '../core/work-item/types';

export interface SubIssuesWidgetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onToggle'> {
  items: SubIssueNode[];
  maxDepth?: number;
  loading?: boolean;
  error?: string | null;
  groupBy?: 'none' | 'state' | 'priority';
  filter?: string;
  collapsedIds?: string[];
  onToggle?: (id: string) => void;
  onAdd?: (parentId: string) => void;
  onAddExisting?: (parentId: string) => void;
  onEdit?: (id: string) => void;
  onRemove?: (id: string) => void;
  onOpenPeek?: (id: string) => void;
  onGroupChange?: (groupBy: string) => void;
  onFilterChange?: (value: string) => void;
  onRetry?: () => void;
}

export const SubIssuesWidget = forwardRef<HTMLDivElement, SubIssuesWidgetProps>(function SubIssuesWidget(
  {
    items = [], maxDepth = 3, loading = false, error = null, groupBy = 'none', filter = '', collapsedIds = [],
    onToggle, onAdd, onAddExisting, onEdit, onRemove, onOpenPeek, onGroupChange, onFilterChange, onRetry,
    className, ...rest
  },
  ref,
) {
  const t = translatorFor('sub-issues-widget');
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set(collapsedIds));
  const [query, setQuery] = useState(filter);
  const [group, setGroup] = useState(groupBy);
  const state = joinStates(
    loading && 'loading',
    Boolean(error) && 'error',
    !loading && !error && items.length === 0 && 'empty',
    collapsed.size > 0 && 'collapsed',
  );

  const matches = (node: SubIssueNode): boolean => {
    const q = query.trim().toLowerCase();
    const self = !q || node.identifier.toLowerCase().includes(q) || node.title.toLowerCase().includes(q);
    return self || (node.children ?? []).some(matches);
  };

  const toggle = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    onToggle?.(id);
  };

  const onTreeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-part="collapse"]'));
    const index = focusable.indexOf(event.target as HTMLElement);
    if (index < 0) return;
    if (event.key === 'ArrowDown' && index + 1 < focusable.length) {
      event.preventDefault();
      focusable[index + 1]!.focus();
    } else if (event.key === 'ArrowUp' && index > 0) {
      event.preventDefault();
      focusable[index - 1]!.focus();
    }
  };

  const renderNode = (node: SubIssueNode, depth: number): ReactNode => {
    if (!matches(node)) return null;
    const children = node.children ?? [];
    const isCollapsed = collapsed.has(node.id);
    const atMax = depth >= maxDepth;
    const showChildren = !isCollapsed && children.length > 0;
    return (
      <li
        key={node.id}
        data-part="item"
        data-depth={depth}
        style={{ paddingInlineStart: `calc(var(--space-4) * ${depth})` }}
        className="flex min-w-0 flex-col gap-1"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <button
            type="button"
            data-part="collapse"
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? t('expand', { title: node.title }) : t('collapse', { title: node.title })}
            onClick={() => toggle(node.id)}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
          >
            {isCollapsed ? <ChevronRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
          </button>
          <span data-part="identifier" className="whitespace-nowrap text-caption font-medium text-text-muted">{node.identifier}</span>
          <span data-part="title" data-text="single" className="min-w-0 flex-1 truncate whitespace-nowrap text-caption text-text-body">{node.title}</span>
          <button
            type="button"
            data-part="peek"
            aria-label={t('peek', { title: node.title })}
            onClick={() => onOpenPeek?.(node.id)}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
          >
            <Eye aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="add"
            aria-label={atMax ? t('peekParent', { title: node.title }) : t('add', { title: node.title })}
            onClick={() => { if (atMax) onOpenPeek?.(node.id); else onAdd?.(node.id); }}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
          >
            {atMax ? <CornerDownRight aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" /> : <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />}
          </button>
          <button
            type="button"
            data-part="add-existing"
            aria-label={t('addExisting', { title: node.title })}
            onClick={() => onAddExisting?.(node.id)}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
          >
            <GitBranch aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="edit"
            aria-label={t('edit', { title: node.title })}
            onClick={() => onEdit?.(node.id)}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-text-body`}
          >
            <Pencil aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
          <button
            type="button"
            data-part="remove"
            aria-label={t('remove', { title: node.title })}
            onClick={() => onRemove?.(node.id)}
            className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-1 text-error`}
          >
            <Trash2 aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
          </button>
        </div>
        {showChildren && (
          <ul className="flex min-w-0 flex-col gap-1">
            {children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  const groupKey = (node: SubIssueNode): string =>
    group === 'state' ? (node.state ?? t('ungrouped')) : group === 'priority' ? (node.priority ?? t('ungrouped')) : '';
  const groups: Array<{ key: string; nodes: SubIssueNode[] }> = [];
  if (group !== 'none') {
    for (const node of items) {
      if (!matches(node)) continue;
      const key = groupKey(node);
      const existing = groups.find((g) => g.key === key);
      if (existing) existing.nodes.push(node);
      else groups.push({ key, nodes: [node] });
    }
  }

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="sub-issues-widget"
      data-part="root"
      data-state={state}
      role="region"
      aria-label={t('rootLabel')}
      className={cx('flex w-full min-w-0 flex-col gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3 text-body text-text-body', className)}
    >
      <header data-part="header" className="flex min-w-0 items-center justify-between gap-2">
        <h2 className="text-subtitle font-medium text-text-heading">{t('title')}</h2>
        <span className="whitespace-nowrap text-caption text-text-muted">{t('count', { count: items.length })}</span>
      </header>

      <div data-part="toolbar" className="flex min-w-0 flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 text-caption text-text-muted">
          {t('groupBy')}
          <select
            data-part="group-control"
            aria-label={t('groupBy')}
            value={group}
            onChange={(e) => { setGroup(e.target.value as 'none' | 'state' | 'priority'); onGroupChange?.(e.target.value); }}
            className={`${FOCUS} min-h-[var(--component-field-height)] rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-caption text-text-body`}
          >
            <option value="none">{t('groupNone')}</option>
            <option value="state">{t('groupState')}</option>
            <option value="priority">{t('groupPriority')}</option>
          </select>
        </label>
        <input
          data-part="filter"
          type="search"
          aria-label={t('filterLabel')}
          placeholder={t('filterPlaceholder')}
          value={query}
          onChange={(e) => { setQuery(e.target.value); onFilterChange?.(e.target.value); }}
          className={`${FOCUS} min-h-[var(--component-field-height)] min-w-[8rem] flex-1 rounded-sm border-[length:var(--border-width-hairline)] border-border-default bg-surface-default px-2 text-caption text-text-body`}
        />
      </div>

      {loading && (
        <div data-part="loading" role="status" aria-live="polite" className="text-caption text-text-muted">{t('loading')}</div>
      )}
      {error && (
        <div data-part="error" role="alert" className="flex flex-wrap items-center gap-2 text-caption text-error">
          <span>{error}</span>
          <button type="button" data-part="retry" onClick={() => onRetry?.()} className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default px-2 text-caption`}>
            {t('retry')}
          </button>
        </div>
      )}
      {!loading && !error && items.length === 0 && (
        <div data-part="empty" className="text-caption text-text-muted">{t('empty')}</div>
      )}

      <div data-part="tree" role="tree" aria-label={t('treeLabel')} onKeyDown={onTreeKey} className="flex min-w-0 flex-col gap-2">
        {group !== 'none' ? (
          groups.map((g) => (
            <div key={g.key} className="flex min-w-0 flex-col gap-1">
              <h3 data-part="group-heading" className="text-caption font-medium text-text-heading">{g.key}</h3>
              <ul className="flex min-w-0 flex-col gap-1">{g.nodes.map((node) => renderNode(node, 0))}</ul>
            </div>
          ))
        ) : (
          <ul className="flex min-w-0 flex-col gap-1">{items.map((node) => renderNode(node, 0))}</ul>
        )}
      </div>
    </div>
  );
});

