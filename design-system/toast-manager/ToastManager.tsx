/**
 * ToastManager: global portal manager for toasts with the imperative useToast API covering promise
 * toasts (loading -> success | error), in-place update/dismiss controls and ordered stacking.
 */
import {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import { Toast, type ToastPosition } from '../toast/Toast';
import { translatorFor } from '../messages';
import {
  ToastContext,
  type PromiseToastOptions,
  type ToastContextValue,
  type ToastOptions,
  type ToastRecord,
} from './context';

export interface ToastManagerProps extends ComponentPropsWithRef<'div'> {
  /** Default corner every toast renders in. */
  position?: ToastPosition;
  /** The maximum number of toasts rendered at once, in creation order. */
  maxVisible?: number;
  /** Swipe dismissal forwarded to every toast. */
  swipeToDismiss?: boolean;
  /** The live region's accessible name. */
  label?: string;
  children?: ReactNode;
}

export const ToastManager = forwardRef<HTMLDivElement, ToastManagerProps>(function ToastManager(
  { position = 'bottom-right', maxVisible, swipeToDismiss = true, label, children, className, ...rest },
  ref,
) {
  const t = useMemo(() => translatorFor('toast-manager'), []);
  const seq = useRef(0);
  const [toasts, setToasts] = useState<Array<ToastRecord>>([]);

  const update = useCallback((id: string, patch: Partial<ToastOptions>) => {
    setToasts((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch, id } : item)));
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = options.id ?? `toast-${++seq.current}`;
    setToasts((prev) => {
      if (options.id && prev.some((item) => item.id === id)) {
        return prev.map((item) => (item.id === id ? { ...item, ...options, id } : item));
      }
      return [...prev, { ...options, id }];
    });
    return id;
  }, []);

  const promise = useCallback(
    <T,>(source: Promise<T>, options: PromiseToastOptions<T>): Promise<T> => {
      const id = options.id ?? `toast-${++seq.current}`;
      toast({
        id,
        variant: 'info',
        loading: true,
        loadingLabel: options.loadingLabel,
        message: options.loading,
        autoDismiss: false,
      });
      return source.then(
        (value) => {
          update(id, {
            loading: false,
            variant: 'success',
            message: typeof options.success === 'function' ? options.success(value) : options.success,
            durationMs: options.durationMs,
            autoDismiss: true,
            actionLabel: undefined,
            onAction: undefined,
          });
          return value;
        },
        (reason: unknown) => {
          update(id, {
            loading: false,
            variant: 'error',
            message: typeof options.error === 'function' ? options.error(reason) : options.error,
            autoDismiss: false,
            actionLabel: options.onRetry ? (options.retryLabel ?? t('retry')) : undefined,
            onAction: options.onRetry,
          });
          throw reason;
        },
      );
    },
    [toast, update, t],
  );

  const value = useMemo<ToastContextValue>(
    () => ({ toast, promise, update, dismiss, dismissAll, toasts }),
    [toast, promise, update, dismiss, dismissAll, toasts],
  );

  const visible = typeof maxVisible === 'number' && maxVisible >= 0 ? toasts.slice(0, maxVisible) : toasts;
  const region = (
    <div
      data-ui="toast-manager"
      data-part="region"
      role="region"
      aria-label={label ?? t('regionLabel')}
      className="contents"
    >
      {visible.map((item) => (
        <Toast
          key={item.id}
          variant={item.variant ?? 'info'}
          position={item.position ?? position}
          autoDismiss={item.autoDismiss}
          durationMs={item.durationMs}
          actionLabel={item.actionLabel}
          onAction={item.onAction}
          loading={item.loading ?? false}
          loadingLabel={item.loadingLabel}
          actions={item.actions}
          swipeToDismiss={item.swipeToDismiss ?? swipeToDismiss}
          onClose={() => dismiss(item.id)}
        >
          {item.message}
        </Toast>
      ))}
    </div>
  );

  return (
    <ToastContext.Provider value={value}>
      <div
        {...rest}
        ref={ref}
        data-ui="toast-manager"
        data-part="root"
        className={['contents', className].filter(Boolean).join(' ')}
      >
        {children}
        {region}
      </div>
    </ToastContext.Provider>
  );
});
