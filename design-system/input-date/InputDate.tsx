/** Typable date input exporting the public InputDate component and props. */
import { forwardRef, type HTMLAttributes } from 'react';
import { core } from '../core/input-date/core';
import { DatePicker, type PickerProps } from '../core/_shared/date/picker';
import { translatorFor } from '../messages';

/** `country` picks the locale; `force_locale` wins over it. The value is a real date value, never a string. */
export interface InputDateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'>, PickerProps<Date | string | null> {
  value?: Date | string | null;
  onChange?: (value: Date | string | null) => void;
}

/** A typable date field beside a 44px calendar trigger; the display follows the locale, the value does not. */
export const InputDate = forwardRef<HTMLDivElement, InputDateProps>(function InputDate(props, ref) {
  return <DatePicker core={core} ui="input-date" t={translatorFor('input-date')} all={props as Record<string, unknown>} innerRef={ref} />;
});
