/** Story data for ToastManager; the Demo controller uses the imperative useToast API. */
import { createElement } from 'react';
import { useToast } from './useToast';

/**
 * Demo controls rendered inside the manager so stories and plays can exercise the imperative API.
 *
 * @returns The demo controls element.
 */
function Demo() {
  const api = useToast();
  return createElement(
    'div',
    { className: 'flex flex-col gap-2' },
    createElement(
      'button',
      {
        type: 'button',
        'data-testid': 'fire-toast',
        onClick: () => api.toast({ message: 'Work item updated.', variant: 'success', autoDismiss: false }),
      },
      'Show toast',
    ),
    createElement(
      'button',
      {
        type: 'button',
        'data-testid': 'fire-many',
        onClick: () => {
          api.toast({ message: 'First message.', autoDismiss: false });
          api.toast({ message: 'Second message.', autoDismiss: false });
          api.toast({ message: 'Third message.', autoDismiss: false });
        },
      },
      'Show three',
    ),
    createElement(
      'button',
      {
        type: 'button',
        'data-testid': 'fire-promise',
        onClick: () => {
          void api
            .promise(Promise.resolve('done'), { loading: 'Saving…', success: 'Saved', error: 'Could not save' })
            .catch(() => undefined);
        },
      },
      'Save',
    ),
  );
}

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    label: 'Notifications',
    position: 'bottom-right',
    children: createElement(Demo),
  },
};
export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};
export const stressArgs: Record<string, Record<string, unknown>> = {};
