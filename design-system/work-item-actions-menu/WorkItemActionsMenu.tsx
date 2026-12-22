/** WorkItemActionsMenu: context and ellipsis quick-action menus with gating and quick creation. */
import { forwardRef, useState, type HTMLAttributes } from 'react';
import { ChevronDown, MoreHorizontal, MoreVertical, Plus } from 'lucide-react';
import { translatorFor } from '../messages';
import { FOCUS, TOUCH, cx, joinStates } from '../core/work-item/ui';

export type ActionsVariant = 'all-issues' | 'project' | 'cycle' | 'module' | 'archived' | 'detail' | 'copy';
export type ActionsPlacement = 'context' | 'ellipsis';
export type StateGroup = 'backlog' | 'unstarted' | 'started' | 'completed' | 'cancelled';

export interface WorkItemActionsMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  variant?: ActionsVariant;
  placement?: ActionsPlacement;
  open?: boolean;
  disabled?: boolean;
  draft?: boolean;
  archived?: boolean;
  canEdit?: boolean;
  canArchive?: boolean;
  canDelete?: boolean;
  stateGroup?: StateGroup;
  quickCreate?: boolean;
  onAction?: (action: string) => void;
  onQuickCreate?: () => void;
  onOpenChange?: (open: boolean) => void;
}

interface ActionItem { id: string; labelKey: string; disabled?: boolean }

const ARCHIVABLE: ReadonlySet<StateGroup> = new Set<StateGroup>(['completed', 'cancelled']);

function actionsFor(
  variant: ActionsVariant,
  opts: { disabled: boolean; draft: boolean; archived: boolean; canEdit: boolean; canArchive: boolean; canDelete: boolean; stateGroup: StateGroup },
): ActionItem[] {
  const { disabled, draft, archived, canEdit, canArchive, canDelete, stateGroup } = opts;
  const mutating = disabled || archived;
  const archiveOk = canArchive && !archived && ARCHIVABLE.has(stateGroup);
  const deleteOk = canDelete && !archived;
  const out: ActionItem[] = [];
  const push = (id: string, labelKey: string, off = false) => out.push({ id, labelKey, disabled: off || mutating });
  switch (variant) {
    case 'all-issues':
      push('edit', 'actionEdit', !canEdit);
      push('assign', 'actionAssign');
      push('priority', 'actionPriority');
      push('copy-link', 'actionCopyLink', draft);
      if (archiveOk) push('archive', 'actionArchive', !canArchive);
      if (deleteOk) push('delete', 'actionDelete', draft || !canDelete);
      break;
    case 'project':
      push('new-item', 'actionNewItem');
      push('create-cycle', 'actionCreateCycle', draft);
      push('create-module', 'actionCreateModule', draft);
      push('copy-link', 'actionCopyLink');
      if (archiveOk) push('archive', 'actionArchive');
      if (deleteOk) push('delete', 'actionDelete', draft || !canDelete);
      break;
    case 'cycle':
      push('add-item', 'actionAddItem');
      push('edit', 'actionEdit', !canEdit || draft);
      push('delete', 'actionDelete', draft || !canDelete);
      break;
    case 'module':
      push('add-item', 'actionAddItem');
      push('edit', 'actionEdit', !canEdit || draft);
      push('delete', 'actionDelete', draft || !canDelete);
      break;
    case 'archived':
      push('restore', 'actionRestore');
      push('delete-permanent', 'actionDeletePermanent', !canDelete);
      break;
    case 'detail':
      push('copy-link', 'actionCopyLink');
      push('copy-id', 'actionCopyId');
      push('duplicate', 'actionDuplicate', draft);
      if (archiveOk) push('archive', 'actionArchive');
      if (deleteOk) push('delete', 'actionDelete', draft || !canDelete);
      break;
    case 'copy':
      push('copy-link', 'actionCopyLink');
      push('copy-id', 'actionCopyId');
      break;
  }
  return out;
}

export const WorkItemActionsMenu = forwardRef<HTMLDivElement, WorkItemActionsMenuProps>(function WorkItemActionsMenu(
  {
    variant = 'all-issues', placement = 'ellipsis', open = true, disabled = false, draft = false, archived = false,
    canEdit = true, canArchive = true, canDelete = true, stateGroup = 'started', quickCreate = true,
    onAction, onQuickCreate, onOpenChange, className, ...rest
  },
  ref,
) {
  const t = translatorFor('work-item-actions-menu');
  const [openState, setOpenState] = useState(open);
  const state = joinStates(openState && 'open', disabled && 'disabled', draft && 'draft', archived && 'archived');
  const items = actionsFor(variant, { disabled, draft, archived, canEdit, canArchive, canDelete, stateGroup });
  const showQuick = quickCreate && variant !== 'copy' && variant !== 'detail';

  const toggle = () => {
    if (disabled) return;
    const next = !openState;
    setOpenState(next);
    onOpenChange?.(next);
  };

  return (
    <div
      {...rest}
      ref={ref}
      data-ui="work-item-actions-menu"
      data-part="root"
      data-state={state}
      data-variant={variant}
      data-placement={placement}
      role="group"
      aria-label={t('rootLabel')}
      className={cx('relative inline-flex flex-col items-start text-body text-text-body', className)}
    >
      <button
        type="button"
        data-part="trigger"
        aria-haspopup="menu"
        aria-expanded={openState}
        aria-label={t('trigger')}
        disabled={disabled}
        onClick={toggle}
        className={`${TOUCH} border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised px-2 text-text-body disabled:opacity-[var(--opacity-disabled)]`}
      >
        {placement === 'ellipsis' ? (
          <MoreHorizontal aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        ) : (
          <MoreVertical aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
        )}
        <ChevronDown aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
      </button>
      <div
        data-part="panel"
        role="menu"
        aria-label={t('menuLabel')}
        hidden={!openState}
        className="mt-1 flex min-w-[12rem] flex-col rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 shadow-md"
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            data-part="item"
            data-action={item.id}
            aria-disabled={item.disabled || undefined}
            disabled={item.disabled}
            onClick={() => { if (!item.disabled) onAction?.(item.id); }}
            className={`${FOCUS} flex min-h-[var(--component-field-height)] w-full items-center gap-2 rounded-sm px-2 text-left text-caption text-text-body hover:bg-surface-hover disabled:opacity-[var(--opacity-disabled)]`}
          >
            {t(item.labelKey)}
          </button>
        ))}
        {showQuick && (
          <button
            type="button"
            role="menuitem"
            data-part="quick-create"
            onClick={() => onQuickCreate?.()}
            className={`${FOCUS} flex min-h-[var(--component-field-height)] w-full items-center gap-2 rounded-sm px-2 text-left text-caption text-text-link hover:bg-surface-hover`}
          >
            <Plus aria-hidden="true" className="h-[var(--icon-size-sm)] w-[var(--icon-size-sm)]" />
            {t('quickCreate')}
          </button>
        )}
      </div>
    </div>
  );
});

