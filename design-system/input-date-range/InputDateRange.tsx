/** Date range picker built on the shared one-calendar picker. */
import { forwardRef, type HTMLAttributes } from 'react';
import './InputDateRange.css';
import { core } from '../core/input-date-range/core';
import { DatePicker, type PickerProps } from '../core/_shared/date/picker';
import { translatorFor } from '../messages';

/** Start and end on one row from `md` up, stacked below it: `control`/`label` and `end-control`/`end-label`. */
export interface InputDateRangeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, PickerProps<Array<Date | string | null>> {
  value?: Array<Date | string | null> | null;
  onChange?: (value: Array<Date | string | null>) => void;
}

/** Start and end date from the one calendar; the panel stays open after the first bound is picked. */
export const InputDateRange = forwardRef<HTMLDivElement, InputDateRangeProps>(function InputDateRange(props, ref) {
  return <DatePicker core={core} ui="input-date-range" t={translatorFor('input-date-range')} all={props as Record<string, unknown>} innerRef={ref} />;
});
