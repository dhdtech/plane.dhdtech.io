/** Datetime range input: two stacked fields with an explicit apply/cancel pair. */
import { forwardRef, type HTMLAttributes } from 'react';
import './InputDatetimeRange.css';
import { core } from '../core/input-datetime-range/core';
import { DatePicker, type PickerProps } from '../core/_shared/date/picker';
import { translatorFor } from '../messages';

/** Two stacked datetime fields with their own trigger each, and an explicit `apply` / `cancel` pair. */
export interface InputDatetimeRangeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, PickerProps<Array<Date | string | null>> {
  value?: Array<Date | string | null> | null;
  onChange?: (value: Array<Date | string | null>) => void;
}

/** Start and end datetime with an explicit apply: a pick edits the draft, `apply` emits the pair. */
export const InputDatetimeRange = forwardRef<HTMLDivElement, InputDatetimeRangeProps>(function InputDatetimeRange(props, ref) {
  return <DatePicker core={core} ui="input-datetime-range" t={translatorFor('input-datetime-range')} all={props as Record<string, unknown>} innerRef={ref} />;
});
