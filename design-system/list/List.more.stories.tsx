// The frames the generated stories cannot carry: the `grouped` model (including a subtitle that repeats
// NON-adjacently), the separators that ride the same bands, and the `selectable + grouped` tree the
// generated set never renders. Same title as the generated file, no `autodocs` tag.
import { expect } from 'storybook/test';
import type { Meta } from '@storybook/react-vite';
import { List } from './List';
import { groupedArgs, repeatedGroupArgs } from './List.fixtures';

const meta = {
  title: 'Data Display/List',
  component: List,
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta<typeof List>;
export default meta;

type Ctx = { canvasElement: HTMLElement; args?: Record<string, unknown> };
const heads = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('[data-part="group"]'));

/** Grouping renders one header per adjacent run, and a run that repeats later gets its OWN header. */
export const Grouped = {
  args: { ...repeatedGroupArgs },
  play: async ({ canvasElement }: Ctx) => {
    await expect(heads(canvasElement).map((h) => h.textContent), 'a header per run, the repeat included').toEqual([
      'Engineering',
      'Research',
      'Engineering',
    ]);
  },
};

/** `selectable + grouped`: a header is a legal listbox child, never an implicit `listitem`. */
export const SelectableGrouped = {
  args: { ...groupedArgs, selectable: true },
  play: async ({ canvasElement }: Ctx) => {
    const doc = canvasElement.ownerDocument;
    await expect(doc.querySelector('[data-part="root"]')!.getAttribute('role'), 'a selectable list is a listbox').toBe('listbox');
    const groups = heads(canvasElement);
    await expect(groups.length, 'the group model still renders under a listbox').toBe(3);
    for (const group of groups) {
      await expect(group.getAttribute('role'), 'a header inside a listbox is a group').toBe('group');
      await expect(group.getAttribute('aria-label'), 'the group carries its name').toBeTruthy();
    }
    const rows = Array.from(doc.querySelectorAll<HTMLElement>('[data-part="item"]'));
    await expect(rows.length, 'every row still renders').toBe(6);
    await expect(rows.every((row) => row.getAttribute('role') === 'option'), 'every row is an option').toBe(true);
  },
};
