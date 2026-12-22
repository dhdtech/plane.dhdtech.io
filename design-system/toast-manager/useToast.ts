/** Imperative toast API hook; call inside a ToastManager provider. */
import { useContext } from 'react';
import { ToastContext, type ToastContextValue } from './context';

export type {
  PromiseToastOptions,
  ToastContextValue,
  ToastOptions,
  ToastRecord,
} from './context';

/**
 * The imperative toast manager API: toast, promise, update, dismiss and dismissAll.
 *
 * @returns The toast manager API bound to the nearest ToastManager.
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside a ToastManager');
  return context;
}
