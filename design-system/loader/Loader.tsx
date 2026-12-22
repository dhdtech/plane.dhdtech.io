/** Loader: pulse loading indicator with Loader.Item pulse bars and a single busy announcement. */
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { translatorFor } from '../messages';

export interface LoaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Number of items rendered when no children are supplied. */
  count?: number;
  size?: 'sm' | 'md' | 'lg';
  /** Accessible name announced with the busy status. */
  label?: string | null;
  loading?: boolean;
  children?: ReactNode;
}

export interface LoaderItemProps extends HTMLAttributes<HTMLSpanElement> {}

const LoaderItem = forwardRef<HTMLSpanElement, LoaderItemProps>(function LoaderItem(
  { className, ...rest },
  ref,
) {
  return (
    <span
      {...rest}
      ref={ref}
      data-part="item"
      aria-hidden="true"
      className={['inline-block shrink-0 rounded-[var(--radius-sm)] bg-surface-brand motion-safe:animate-pulse', className].filter(Boolean).join(' ')}
    />
  );
});

const SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'size-2',
  md: 'size-3',
  lg: 'size-4',
};

const ROOT = 'inline-flex items-center justify-center gap-1';

const LoaderBase = forwardRef<HTMLDivElement, LoaderProps>(function Loader(
  { count = 3, size = 'md', label, loading = true, children, className, ...rest },
  ref,
) {
  const t = translatorFor('loader');
  const n = Math.max(1, Math.min(8, Math.trunc(count)));
  return (
    <div
      {...rest}
      ref={ref}
      role="status"
      aria-busy={loading ? 'true' : 'false'}
      aria-label={label ?? t('loading')}
      data-ui="loader"
      data-part="root"
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {children ?? Array.from({ length: n }, (_, i) => (
        <LoaderItem
          key={i}
          className={SIZE[size] ?? SIZE.md}
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
    </div>
  );
});

export const Loader = Object.assign(LoaderBase, { Item: LoaderItem });
