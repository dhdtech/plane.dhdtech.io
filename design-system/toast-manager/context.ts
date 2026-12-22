/** Context and public option shapes for the imperative toast manager. */
import { createContext, type ReactNode } from 'react';
import type { ToastActionItem, ToastPosition, ToastVariant } from '../toast/Toast';

/** One imperative toast record; `message` is rendered in the toast body. */
export interface ToastOptions {
  id?: string;
  variant?: ToastVariant;
  position?: ToastPosition;
  message?: ReactNode;
  autoDismiss?: boolean;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
  actions?: Array<ToastActionItem>;
  loading?: boolean;
  loadingLabel?: string;
  swipeToDismiss?: boolean;
}

/** A toast record held by the manager. */
export interface ToastRecord extends ToastOptions {
  id: string;
}

/** Promise toast lifecycle: loading -> success | error, updating the same toast in place. */
export interface PromiseToastOptions<T> {
  id?: string;
  loading: ReactNode;
  success: ReactNode | ((value: T) => ReactNode);
  error: ReactNode | ((reason: unknown) => ReactNode);
  loadingLabel?: string;
  onRetry?: () => void;
  retryLabel?: string;
  durationMs?: number;
}

/** The imperative API returned by `useToast`. */
export interface ToastContextValue {
  /** Show a toast and return its id. Passing an existing id updates it in place. */
  toast(options: ToastOptions): string;
  /** Show a loading toast for a promise and update the same toast to success or error. */
  promise<T>(promise: Promise<T>, options: PromiseToastOptions<T>): Promise<T>;
  /** Replace fields of an existing toast in place. */
  update(id: string, patch: Partial<ToastOptions>): void;
  /** Remove one toast from the stack. */
  dismiss(id: string): void;
  /** Remove every toast from the stack. */
  dismissAll(): void;
  /** The live toast records in creation order. */
  toasts: Array<ToastRecord>;
}

export const ToastContext = createContext<ToastContextValue | null>(null);
