/** Story data for EditorTable. */
const COLUMNS = ['Name', 'Owner', 'Status'];
const ROWS = [
  ['Rich text editor', 'Ana', 'In progress'],
  ['Table parity', 'Diogo', 'Planned'],
  ['Keyboard grid', 'Marina', 'Done'],
];

const base = {
  columns: COLUMNS,
  rows: ROWS,
  readOnly: false,
  selected: false,
  selectedCell: null,
  dragging: false,
  exportFormat: 'markdown' as const,
  ariaLabel: 'Editor table',
};

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  selected: { ...base, selected: true, selectedCell: '0-1' },
  dragging: { ...base, dragging: true },
  'read-only': { ...base, readOnly: true },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, rows: [[...ROWS[0]!, 'A considerably longer status description that must wrap inside the cell']] },
  emoji: { ...base, rows: [['\u{1F680} Launch', 'Ana', 'Done']] },
  diacritics: { ...base, rows: [['Ação', 'Configuração', 'Concluído']] },
};
