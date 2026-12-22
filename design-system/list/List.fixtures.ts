/** Story data for List, filled by the model and read by generated stories. */
import type { Item } from '../types';

/** Every activation the list emitted, in order: the plays read it, the fixtures reset it. */
export const chosen: Array<string> = [];
/**
 * Clear the recorded activations between plays.
 *
 * @returns Nothing; empties the chosen list.
 */
export const reset = () => {
  chosen.length = 0;
};

export const items: Array<Item> = [
  { id: 'ada', title: 'Ada Lovelace', subtitle: 'Engineering' },
  { id: 'grace', title: 'Grace Hopper', subtitle: 'Engineering' },
  { id: 'alan', title: 'Alan Turing', subtitle: 'Research' },
  { id: 'katherine', title: 'Katherine Johnson', subtitle: 'Research' },
  { id: 'margaret', title: 'Margaret Hamilton', subtitle: 'Operations' },
  { id: 'barbara', title: 'Barbara Liskov', subtitle: 'Operations' },
];

export const stateArgs: Record<string, Record<string, unknown>> = {
  // The contract names the list from its `aria-label`, so the page supplies that name.
  default: { items, dividers: true, 'aria-label': 'Team members', onChange: (id: string) => chosen.push(id) },
  // `selectable` makes the state reachable; the row it lands on is the play's.
  selected: { items, selectable: true, 'aria-label': 'Team members', onChange: (id: string) => chosen.push(id) },
  // `active` is the rollover no prop names: the arrow key in the play is the story.
  active: {},
  disabled: {
    items: [...items.slice(0, 2), { id: 'retired', title: 'Retired account', subtitle: 'Archive', disabled: true }, ...items.slice(2)],
    dividers: true,
    'aria-label': 'Team members',
    onChange: (id: string) => chosen.push(id),
  },
  empty: { items: [], 'aria-label': 'Team members' },
};

/** The `grouped` model: one header per adjacent run of a shared `subtitle`. */
export const groupedArgs: Record<string, unknown> = {
  items,
  grouped: true,
  'aria-label': 'Team members',
};

/** A `subtitle` that recurs NON-adjacently: two bands share a name, so a header key by name would collide. */
export const repeatedGroupArgs: Record<string, unknown> = {
  items: [
    { id: 'ada', title: 'Ada Lovelace', subtitle: 'Engineering' },
    { id: 'alan', title: 'Alan Turing', subtitle: 'Research' },
    { id: 'grace', title: 'Grace Hopper', subtitle: 'Engineering' },
  ],
  grouped: true,
  'aria-label': 'Team members',
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  one: { ...stateArgs.default, items: [items[0]] },
  many: { ...stateArgs.default, items: Array.from({ length: 120 }, (_, i) => ({ id: `row-${i}`, title: `Record ${i + 1}`, subtitle: 'Archive' })) },
  'long-text': {
    ...stateArgs.default,
    items: items.map((item) => ({ ...item, title: `${item.title} — a considerably longer name that has to give way rather than push the row wider` })),
  },
  emoji: { ...stateArgs.default, items: items.map((item) => ({ ...item, title: `✅ ${item.title}` })) },
  diacritics: { ...stateArgs.default, items: items.map((item) => ({ ...item, title: `Ação ${item.title}` })) },
  rtl: { ...stateArgs.default, items: items.map((item) => ({ ...item, title: `${item.title} — اتجاه` })) },
};
