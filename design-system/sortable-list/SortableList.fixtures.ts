/** Story data for SortableList. */
export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    items: [
      { id: 'a', label: 'Item A' },
      { id: 'b', label: 'Item B' },
      { id: 'c', label: 'Item C' },
    ],
    dropZone: 'closest-edge',
  },
  tree: {
    items: [
      { id: 'a', label: 'Item A' },
      { id: 'b', label: 'Item B' },
      { id: 'c', label: 'Item C' },
    ],
    dropZone: 'tree-item',
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
