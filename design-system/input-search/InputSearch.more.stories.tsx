/**
 * Extra InputSearch stories showing the server and local search modes side by side.
 */
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { InputSearch } from './InputSearch';
import { localMatch } from '../core/input-search/core';
import { searched } from './InputSearch.fixtures';
import type { Option } from '../types';

const ALL: Option[] = [
  { value: 'invoice', label: 'Invoice' },
  { value: 'invoice-line', label: 'Invoice line' },
  { value: 'jose', label: 'José Ferreira' },
  { value: 'ledger', label: 'Ledger entry' },
  { value: 'ledger-closed', label: 'Ledger entry, closed' },
  { value: 'receipt', label: 'Receipt' },
];

const meta = {
  title: 'Inputs/InputSearch',
  component: InputSearch,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof InputSearch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** `server`, the default: the query leaves through `onSearch` and the page decides what comes back. The
 *  list below is what a page would hand over for the current query — the component filters nothing. */
/** `server`, the default: the query leaves through `onSearch` and the page decides what comes back. This
 *  frame is the page -- it narrows with the exported `localMatch`, which is the same predicate `local`
 *  mode uses, so a page and the component agree on what "matches" means. The component filters nothing. */
export const Server: Story = {
  render: () => {
    const Page = () => {
      const [results, setResults] = useState(ALL);
      return (
        <InputSearch
          label="Search records"
          placeholder="Find an invoice"
          results={results}
          onSearch={(query) => setResults(ALL.filter((o) => localMatch(o, query)))}
        />
      );
    };
    return <Page />;
  },
};

/** `local`: the component narrows the results the page handed over and hands no QUERY to the page. A row
 *  picked from the narrowed list still leaves through `onSearch` with its value -- `local` is about the
 *  query, not about a dead list -- so activating one has to reach the page. */
export const LocalFiltering: Story = {
  name: 'Local',
  args: {
    label: 'Search records',
    placeholder: 'Find an invoice',
    results: ALL,
    searchAction: 'local' as const,
    onSearch: (value: string) => { searched.push(value); },
  },
  play: async ({ canvasElement }) => {
    const ctl = canvasElement.querySelector('[data-part="control"]') as HTMLInputElement;
    await userEvent.click(ctl);
    await waitFor(async () => {
      await expect(canvasElement.querySelectorAll('[data-part="result"]').length, 'the local list narrows what the page handed over').toBeGreaterThan(0);
    });
    const rows = Array.from(canvasElement.querySelectorAll('[data-part="result"]')) as HTMLElement[];
    searched.length = 0;
    await userEvent.click(rows[0]!);
    await expect(searched, 'activating a local suggestion still emits onSearch with its value').toEqual(['invoice']);
  },
};
