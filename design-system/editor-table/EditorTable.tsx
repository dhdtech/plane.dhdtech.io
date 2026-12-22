/**
 * EditorTable: rich-text table editing with row/column handles, dropdowns, insertion
 * handles, cell selection outline, cell background controls and export parity.
 */
import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes } from 'react';
import { useTranslator } from '../messages';
import { serializeHtml, serializeMarkdown } from '../editor-shell/model';
import { FOCUS, GHOST, TARGET } from '../editor-shell/styles';

export interface EditorTableProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  columns: Array<string>;
  rows: Array<Array<string>>;
  readOnly?: boolean;
  selected?: boolean;
  selectedCell?: string | null;
  dragging?: boolean;
  exportFormat?: 'markdown' | 'html';
  onCellChange?: (payload: { row: number; column: number; value: string }) => void;
  onCommand?: (command: string) => void;
  onExport?: (format: string) => void;
  onSelectionChange?: (cell: string | null) => void;
  ariaLabel?: string;
}

const COLORS = ['none', 'default', 'selected', 'sunken', 'alert'];

const COLOR_KEY: Record<string, string> = {
  none: 'colorNone',
  default: 'colorDefault',
  selected: 'colorSelected',
  sunken: 'colorSunken',
  alert: 'colorAlert',
};

const BACKGROUND: Record<string, string> = {
  none: '',
  default: 'var(--color-surface-default)',
  selected: 'var(--color-surface-selected)',
  sunken: 'var(--color-surface-sunken)',
  alert: 'var(--color-surface-alert)',
};

export const EditorTable = forwardRef<HTMLDivElement, EditorTableProps>(function EditorTable(
  {
    columns,
    rows,
    readOnly = false,
    selected = false,
    selectedCell = null,
    dragging = false,
    exportFormat = 'markdown',
    onCellChange,
    onCommand,
    onExport,
    onSelectionChange,
    ariaLabel,
    className,
    ...rest
  },
  ref,
) {
  const t = useTranslator('editor-table');
  const [localColumns, setLocalColumns] = useState(columns);
  const [localRows, setLocalRows] = useState(rows);
  const [localSelected, setLocalSelected] = useState<string | null>(selectedCell);
  const [backgrounds, setBackgrounds] = useState<Record<string, string>>({});
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => setLocalColumns(columns), [columns]);
  useEffect(() => setLocalRows(rows), [rows]);
  useEffect(() => setLocalSelected(selectedCell), [selectedCell]);

  const activeCell = selectedCell ?? localSelected;
  const states = [
    readOnly ? 'read-only' : '',
    selected || Boolean(activeCell) ? 'selected' : '',
    dragging ? 'dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const tableModel = useMemo(() => ({ columns: localColumns, rows: localRows }), [localColumns, localRows]);

  const exportText = () => {
    const block = { id: 'table', type: 'table' as const, text: '', table: tableModel };
    const text = exportFormat === 'html' ? serializeHtml([block]) : serializeMarkdown([block]);
    onExport?.(exportFormat);
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
  };

  const selectCell = (cellId: string) => {
    if (readOnly) return;
    setLocalSelected(cellId);
    onSelectionChange?.(cellId);
  };

  const addRow = () => {
    setLocalRows((prev) => [...prev, localColumns.map(() => '')]);
    onCommand?.('addRow');
  };
  const addColumn = () => {
    setLocalColumns((prev) => [...prev, t('newColumn')]);
    setLocalRows((prev) => prev.map((row) => [...row, '']));
    onCommand?.('addColumn');
  };
  const deleteRow = (index: number) => {
    setLocalRows((prev) => prev.filter((_, rowIndex) => rowIndex !== index));
    onCommand?.(`deleteRow:${index}`);
  };
  const deleteColumn = (index: number) => {
    setLocalColumns((prev) => prev.filter((_, colIndex) => colIndex !== index));
    setLocalRows((prev) => prev.map((row) => row.filter((_, colIndex) => colIndex !== index)));
    onCommand?.(`deleteColumn:${index}`);
  };
  const setCellBackground = (color: string) => {
    if (activeCell) setBackgrounds((prev) => ({ ...prev, [activeCell]: color }));
    onCommand?.(`color:${color}`);
  };

  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={ariaLabel ?? t('ariaLabel')}
      data-ui="editor-table"
      data-part="root"
      data-state={states || undefined}
      className={['relative flex w-full min-w-0 max-w-full flex-col gap-2 text-text-body', className].filter(Boolean).join(' ')}
    >
      <div data-part="toolbar" role="toolbar" aria-label={t('toolbar')} className="flex w-full min-w-0 flex-wrap items-center gap-1">
        {COLORS.map((color) => (
          <button
            key={color}
            type="button"
            data-part="swatch"
            aria-label={t(COLOR_KEY[color] ?? 'colorNone')}
            aria-pressed={activeCell ? (backgrounds[activeCell] ?? 'none') === color : undefined}
            disabled={readOnly}
            className={[
              'size-[var(--icon-size-md)] min-h-[44px] min-w-[44px] rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default cursor-pointer disabled:cursor-not-allowed',
              FOCUS,
            ].join(' ')}
            style={{ backgroundColor: BACKGROUND[color] || 'transparent' }}
            onClick={() => setCellBackground(color)}
          />
        ))}
        {!readOnly ? (
          <>
            <button type="button" data-part="action" className={GHOST} onClick={addRow}>
              {t('addRow')}
            </button>
            <button type="button" data-part="action" className={GHOST} onClick={addColumn}>
              {t('addColumn')}
            </button>
          </>
        ) : null}
        <button type="button" data-part="copy" className={GHOST} onClick={exportText} aria-label={t('copyTable')}>
          {t('copyTable')}
        </button>
      </div>
      <div className="w-full min-w-0 overflow-x-auto">
        <table
          data-part="table"
          className="w-full border-collapse text-[length:var(--font-size-sm)] text-text-body"
          aria-label={ariaLabel ?? t('ariaLabel')}
        >
          <thead>
            <tr data-part="row" data-dragging={dragging || undefined}>
              {!readOnly ? <th aria-hidden="true" className="w-8 border-[length:var(--border-width-hairline)] border-border-default" /> : null}
              {localColumns.map((column, colIndex) => (
                <th
                  key={`${column}-${colIndex}`}
                  data-part="column-header"
                  scope="col"
                  className="border-[length:var(--border-width-hairline)] border-border-default bg-surface-sunken px-2 py-1 text-left font-semibold"
                >
                  <span className="flex min-w-0 items-center gap-1">
                    <span className="min-w-0 flex-1 truncate">{column}</span>
                    {!readOnly ? (
                      <>
                        <button
                          type="button"
                          data-part="grip"
                          aria-label={t('dragColumn', { index: colIndex + 1 })}
                          aria-grabbed={dragging || undefined}
                          className={GHOST}
                          onMouseDown={(event) => event.preventDefault()}
                        >
                          <span aria-hidden="true">::</span>
                        </button>
                        <button
                          type="button"
                          data-part="row-action"
                          aria-label={t('columnMenu', { index: colIndex + 1 })}
                          aria-haspopup="menu"
                          aria-expanded={openMenu === `col-${colIndex}`}
                          className={GHOST}
                          onClick={() => {
                            setOpenMenu(openMenu === `col-${colIndex}` ? null : `col-${colIndex}`);
                            onCommand?.(`menu:col:${colIndex}`);
                          }}
                        >
                          <span aria-hidden="true">⋮</span>
                        </button>
                      </>
                    ) : null}
                  </span>
                  {openMenu === `col-${colIndex}` ? (
                    <div data-part="panel" role="menu" aria-label={t('columnMenu', { index: colIndex + 1 })} className="mt-1 flex flex-col gap-1 rounded-[var(--radius-sm)] border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-1">
                      <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { deleteColumn(colIndex); setOpenMenu(null); }}>
                        {t('deleteColumn')}
                      </button>
                      <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { addColumn(); setOpenMenu(null); }}>
                        {t('addColumn')}
                      </button>
                    </div>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {localRows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`} data-part="row" data-dragging={dragging || undefined}>
                {!readOnly ? (
                  <td className="border-[length:var(--border-width-hairline)] border-border-default px-1 align-top">
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        data-part="grip"
                        aria-label={t('dragRow', { index: rowIndex + 1 })}
                        aria-grabbed={dragging || undefined}
                        className={GHOST}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        <span aria-hidden="true">::</span>
                      </button>
                      <button
                        type="button"
                        data-part="row-action"
                        aria-label={t('rowMenu', { index: rowIndex + 1 })}
                        aria-haspopup="menu"
                        aria-expanded={openMenu === `row-${rowIndex}`}
                        className={GHOST}
                        onClick={() => {
                          setOpenMenu(openMenu === `row-${rowIndex}` ? null : `row-${rowIndex}`);
                          onCommand?.(`menu:row:${rowIndex}`);
                        }}
                      >
                        <span aria-hidden="true">{'⋮'}</span>
                      </button>
                    </div>
                    {openMenu === `row-${rowIndex}` ? (
                      <div data-part="panel" role="menu" aria-label={t('rowMenu', { index: rowIndex + 1 })} className="mt-1 flex flex-col gap-1">
                        <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { deleteRow(rowIndex); setOpenMenu(null); }}>
                          {t('deleteRow')}
                        </button>
                        <button type="button" role="menuitem" data-part="item" className={GHOST} onClick={() => { addRow(); setOpenMenu(null); }}>
                          {t('addRow')}
                        </button>
                      </div>
                    ) : null}
                  </td>
                ) : null}
                {localColumns.map((_, colIndex) => {
                  const cellId = `${rowIndex}-${colIndex}`;
                  const isSelected = activeCell === cellId;
                  const value = row[colIndex] ?? '';
                  return (
                    <td
                      key={cellId}
                      data-part="cell"
                      data-state={isSelected ? 'selected' : undefined}
                      aria-selected={isSelected || undefined}
                      contentEditable={!readOnly}
                      suppressContentEditableWarning
                      tabIndex={readOnly ? -1 : 0}
                      className={[
                        'border-[length:var(--border-width-hairline)] border-border-default px-2 py-1 align-top',
                        isSelected ? 'outline outline-[length:var(--focus-ring-width)] outline-focus-ring' : '',
                        FOCUS,
                      ].join(' ')}
                      style={{ backgroundColor: BACKGROUND[backgrounds[cellId] ?? 'none'] || undefined }}
                      onFocus={() => selectCell(cellId)}
                      onClick={() => selectCell(cellId)}
                      onBlur={(event) => {
                        const next = event.currentTarget.textContent ?? '';
                        if (next === value) return;
                        setLocalRows((prev) =>
                          prev.map((currentRow, r) =>
                            r === rowIndex ? currentRow.map((cell, c) => (c === colIndex ? next : cell)) : currentRow,
                          ),
                        );
                        onCellChange?.({ row: rowIndex, column: colIndex, value: next });
                      }}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});
