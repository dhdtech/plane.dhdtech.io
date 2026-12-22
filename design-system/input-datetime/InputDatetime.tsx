/**
 * InputDatetime component: typable date and time field with a trigger and ISO 8601 wire value.
 */
import { forwardRef, type HTMLAttributes } from 'react';
import './InputDatetime.css';
import { core } from '../core/input-datetime/core';
import { DatePicker, type PickerProps } from '../core/_shared/date/picker';
import { translatorFor } from '../messages';

/** The date and the time on the same picker; `confirm` commits the draft the panel edits. */
export interface InputDatetimeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, PickerProps<Date | string | null> {
  value?: Date | string | null;
  onChange?: (value: Date | string | null) => void;
}

/** A typable date and time field beside a 44px trigger; the wire value is ISO 8601 with an offset. */
export const InputDatetime = forwardRef<HTMLDivElement, InputDatetimeProps>(function InputDatetime(props, ref) {
  return <DatePicker core={core} ui="input-datetime" t={translatorFor('input-datetime')} all={props as Record<string, unknown>} innerRef={ref} />;
});
