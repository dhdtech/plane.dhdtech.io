/**
 * Extra InputSlider stories for the ranged form (`value: number | [number, number]`), which no state
 * in the contract's vocabulary names, so the generated stories do not render it. Same title as the
 * generated file, no autodocs tag. Data lives in the .fixtures file, not here.
 */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { createElement, useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { InputSlider, type InputSliderProps, type SliderValue } from './InputSlider';
import { LABEL, stateArgs } from './InputSlider.fixtures';
import { defaultMessage } from '../messages';

const meta = {
  title: 'Selection/InputSlider',
  component: InputSlider,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof InputSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Query one data-part element inside a root node.
 *
 * @param root - Node to search within.
 * @param name - Part name to query.
 * @returns The matching element or null.
 */
const part = (root: ParentNode, name: string) => root.querySelector(`[data-part="${name}"]`) as HTMLElement | null;
/**
 * Query all thumb elements inside a root node.
 *
 * @param root - Node to search within.
 * @returns The thumb elements.
 */
const thumbs = (root: ParentNode) => [...root.querySelectorAll('[data-part="thumb"]')] as HTMLElement[];

/**
 * A live range: the value the thumbs move is the story's own, so a key press is observable.
 *
 * @param props - Slider props for the range frame.
 * @returns The rendered slider element.
 */
const RangeFrame = (props: InputSliderProps) => {
  const [value, setValue] = useState<SliderValue>(() => (props.value as SliderValue) ?? [25, 75]);
  return createElement(InputSlider, { ...props, value, onChange: (next: SliderValue) => setValue(next) });
};

/** The ranged form: two thumbs, each named for its own end, one per-thumb keyboard path. */
export const Range: Story = {
  args: { ...stateArgs.default, ...stateArgs.range } as InputSliderProps,
  render: (args: InputSliderProps) => createElement(RangeFrame, args),
  play: async ({ canvasElement }) => {
    const all = thumbs(canvasElement);
    await expect(all.length, 'the ranged form renders two thumbs').toBe(2);
    const [low, high] = all as [HTMLElement, HTMLElement];
    const lower = `${LABEL} ${defaultMessage('input-slider', 'lower')}`;
    const upper = `${LABEL} ${defaultMessage('input-slider', 'upper')}`;
    await expect(low.getAttribute('role'), 'the low thumb is a slider').toBe('slider');
    await expect(high.getAttribute('role'), 'the high thumb is a slider').toBe('slider');
    await expect(low.getAttribute('aria-label'), 'the low thumb is named for its own end').toBe(lower);
    await expect(high.getAttribute('aria-label'), 'the high thumb is named for the other end').toBe(upper);
    await expect(low.getAttribute('aria-label') === high.getAttribute('aria-label'), 'the two ends are told apart by name').toBe(false);
    await expect(part(canvasElement, 'value')!.textContent, 'the readout prints both ends').toBe('25 – 75');
    await expect(low.getAttribute('aria-valuenow'), 'the low thumb rests at the low end').toBe('25');
    await expect(high.getAttribute('aria-valuenow'), 'the high thumb rests at the high end').toBe('75');
    // The keyboard path is per-thumb: an arrow raises that end, leaves the other still.
    const before = Number(low.getAttribute('aria-valuenow'));
    low.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(Number(low.getAttribute('aria-valuenow')), 'ArrowRight raises the focused end').toBeGreaterThan(before);
    await expect(high.getAttribute('aria-valuenow'), 'and leaves the other end where it was').toBe('75');
  },
};
