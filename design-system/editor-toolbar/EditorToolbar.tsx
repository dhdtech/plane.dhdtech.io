/**
 * EditorToolbar: group registry for lite, document, sticky and page editor toolbars.
 * Tracks active formatting state, exposes shortcut tooltips and supports a sticky
 * responsive strip.
 */
import { forwardRef, useMemo, useRef, type HTMLAttributes, type KeyboardEvent } from 'react';
import type { ToolbarItem } from '../editor-shell/model';
import { useTranslator } from '../messages';
import { FOCUS, GHOST } from '../editor-shell/styles';

export interface EditorToolbarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  variant?: 'lite' | 'document' | 'sticky' | 'page';
  items?: Array<ToolbarItem>;
  active?: Array<string> | null;
  disabled?: boolean;
  sticky?: boolean;
  ariaLabel?: string;
  onFormat?: (id: string) => void;
  onAction?: (id: string) => void;
}

type BuiltIn = { id: string; group: string; shortcut: string | null; action?: boolean };

const GROUPS: Record<string, Array<BuiltIn>> = {
  lite: [
    { id: 'bold', group: 'format', shortcut: 'Mod+B' },
    { id: 'italic', group: 'format', shortcut: 'Mod+I' },
    { id: 'underline', group: 'format', shortcut: 'Mod+U' },
    { id: 'bulletList', group: 'list', shortcut: 'Mod+Shift+8' },
    { id: 'orderedList', group: 'list', shortcut: 'Mod+Shift+7' },
    { id: 'link', group: 'insert', shortcut: 'Mod+K' },
  ],
  document: [
    { id: 'heading1', group: 'headings', shortcut: 'Mod+Alt+1' },
    { id: 'heading2', group: 'headings', shortcut: 'Mod+Alt+2' },
    { id: 'heading3', group: 'headings', shortcut: 'Mod+Alt+3' },
    { id: 'bold', group: 'format', shortcut: 'Mod+B' },
    { id: 'italic', group: 'format', shortcut: 'Mod+I' },
    { id: 'underline', group: 'format', shortcut: 'Mod+U' },
    { id: 'strike', group: 'format', shortcut: 'Mod+Shift+S' },
    { id: 'code', group: 'format', shortcut: 'Mod+E' },
    { id: 'bulletList', group: 'list', shortcut: 'Mod+Shift+8' },
    { id: 'orderedList', group: 'list', shortcut: 'Mod+Shift+7' },
    { id: 'taskList', group: 'list', shortcut: 'Mod+Shift+9' },
    { id: 'alignLeft', group: 'align', shortcut: 'Mod+Shift+L' },
    { id: 'alignCenter', group: 'align', shortcut: 'Mod+Shift+E' },
    { id: 'alignRight', group: 'align', shortcut: 'Mod+Shift+R' },
    { id: 'quote', group: 'blocks', shortcut: 'Mod+Shift+.' },
    { id: 'codeBlock', group: 'blocks', shortcut: 'Mod+Alt+C' },
    { id: 'table', group: 'insert', shortcut: null, action: true },
    { id: 'image', group: 'insert', shortcut: null, action: true },
  ],
  sticky: [
    { id: 'bold', group: 'format', shortcut: 'Mod+B' },
    { id: 'italic', group: 'format', shortcut: 'Mod+I' },
    { id: 'taskList', group: 'list', shortcut: 'Mod+Shift+9' },
  ],
  page: [
    { id: 'heading1', group: 'headings', shortcut: 'Mod+Alt+1' },
    { id: 'bold', group: 'format', shortcut: 'Mod+B' },
    { id: 'italic', group: 'format', shortcut: 'Mod+I' },
    { id: 'bulletList', group: 'list', shortcut: 'Mod+Shift+8' },
    { id: 'link', group: 'insert', shortcut: 'Mod+K' },
    { id: 'image', group: 'insert', shortcut: null, action: true },
  ],
};

const GLYPH: Record<string, string> = {
  heading1: 'H1',
  heading2: 'H2',
  heading3: 'H3',
  bold: 'B',
  italic: 'I',
  underline: 'U',
  strike: 'S',
  code: '</>',
  bulletList: '•',
  orderedList: '1.',
  taskList: '☐',
  alignLeft: '≡',
  alignCenter: '≡',
  alignRight: '≡',
  quote: '“',
  codeBlock: '{ }',
  table: '▦',
  image: '▣',
  link: '↗',
};

const GROUP_LABEL: Record<string, string> = {
  headings: 'groupHeadings',
  format: 'groupFormat',
  list: 'groupList',
  align: 'groupAlign',
  blocks: 'groupBlocks',
  insert: 'groupInsert',
};

export const EditorToolbar = forwardRef<HTMLDivElement, EditorToolbarProps>(function EditorToolbar(
  {
    variant = 'document',
    items,
    active = null,
    disabled = false,
    sticky = false,
    ariaLabel,
    onFormat,
    onAction,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('editor-toolbar');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const activeList = useMemo(() => {
    if (Array.isArray(active)) return active;
    return active ? [] : [];
  }, [active]);
  const hasActive = Array.isArray(active) ? active.length > 0 : Boolean(active);
  const states = [hasActive ? 'active' : '', disabled ? 'disabled' : ''].filter(Boolean).join(' ');
  const list = useMemo<Array<ToolbarItem>>(() => {
    if (items) return items;
    const built = GROUPS[variant] ?? GROUPS.document ?? [];
    return built.map((entry) => ({
      id: entry.id,
      label: t(entry.id),
      group: entry.group,
      shortcut: entry.shortcut,
      pressed: activeList.includes(entry.id),
      disabled: false,
    }));
  }, [activeList, items, t, variant]);
  const actionIds = useMemo(() => new Set((GROUPS[variant] ?? []).filter((entry) => entry.action).map((entry) => entry.id)), [variant]);
  const grouped = useMemo(() => {
    const map = new Map<string, Array<ToolbarItem>>();
    for (const item of list) {
      const bucket = map.get(item.group) ?? [];
      bucket.push(item);
      map.set(item.group, bucket);
    }
    return Array.from(map.entries());
  }, [list]);

  const setRoot = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLDivElement | null }).current = node;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const node = rootRef.current;
    if (!node) return;
    const buttons = Array.from(node.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = current;
    if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else if (event.key === 'ArrowRight') next = current < 0 ? 0 : (current + 1) % buttons.length;
    else next = current <= 0 ? buttons.length - 1 : current - 1;
    event.preventDefault();
    buttons[next]?.focus();
  };

  const activate = (item: ToolbarItem) => {
    if (disabled || item.disabled) return;
    if (actionIds.has(item.id)) onAction?.(item.id);
    else onFormat?.(item.id);
  };

  return (
    <div
      {...rest}
      ref={setRoot}
      role="toolbar"
      aria-label={ariaLabel ?? t('ariaLabel')}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
      data-ui="editor-toolbar"
      data-part="root"
      data-state={states || undefined}
      data-variant={variant}
      onKeyDown={onKeyDown}
      className={[
        'flex w-full min-w-0 max-w-full flex-wrap items-center gap-1 rounded-[var(--radius-md)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1 text-text-body',
        sticky ? 'sticky top-0 z-10' : '',
        hasActive ? 'ring-[length:var(--border-width-hairline)] ring-border-selected' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {grouped.map(([group, groupItems]) => (
        <div
          key={group}
          role="group"
          aria-label={GROUP_LABEL[group] ? t(GROUP_LABEL[group]!) : group}
          data-part="group"
          className="flex min-w-0 flex-wrap items-center gap-0.5"
        >
          {groupItems.map((item) => {
            const pressed = activeList.includes(item.id) || item.pressed;
            const isAction = actionIds.has(item.id);
            const tooltip = item.shortcut ? t('shortcutTooltip', { label: item.label, shortcut: item.shortcut }) : item.label;
            return (
              <button
                key={item.id}
                type="button"
                data-part={isAction ? 'action' : 'toolbar-control'}
                aria-label={tooltip}
                title={tooltip}
                aria-pressed={!isAction ? pressed : undefined}
                aria-keyshortcuts={item.shortcut ?? undefined}
                disabled={disabled || item.disabled}
                className={[
                  GHOST,
                  pressed ? 'bg-surface-selected text-text-body' : '',
                  variant === 'sticky' ? 'px-1' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => activate(item)}
              >
                <span aria-hidden="true">{GLYPH[item.id] ?? item.label.slice(0, 2)}</span>
                {item.shortcut ? (
                  <kbd data-part="shortcut" className="sr-only">
                    {item.shortcut}
                  </kbd>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
});
