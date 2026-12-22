/** IconSet: renders one named icon registry category with each icon's semantic name. */
import { forwardRef, type HTMLAttributes } from 'react';
import { Icon } from '../icon/Icon';
import { iconRegistryFor, type IconCategory } from '../icon/registry';
import { translatorFor } from '../messages';

export type IconSetSize = 'sm' | 'md' | 'lg';

export interface IconSetProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Registry category to display. */
  category?: IconCategory;
  size?: IconSetSize;
  /** Accessible name for the registry group. */
  label?: string | null;
}

const SIZE: Record<IconSetSize, string> = { sm: 'size-[var(--icon-size-sm)]', md: 'size-[var(--icon-size-md)]', lg: 'size-[var(--icon-size-lg)]' };

const ROOT =
  'grid w-full grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2 rounded-md border-[length:var(--border-width-hairline)] border-border-default bg-surface-raised p-3';

const ITEM = 'inline-flex min-w-0 flex-col items-center gap-1 rounded-sm p-2 text-center';

export const IconSet = forwardRef<HTMLDivElement, IconSetProps>(function IconSet(
  { category = 'actions', size = 'md', label, className, ...rest },
  ref,
) {
  const t = translatorFor('icon-set');
  const icons = iconRegistryFor(category);
  return (
    <div
      {...rest}
      ref={ref}
      role="group"
      aria-label={label ?? t('label', { category })}
      data-ui="icon-set"
      data-part="root"
      data-category={category}
      className={[ROOT, className].filter(Boolean).join(' ')}
    >
      {icons.map((entry) => (
        <span key={entry.name} data-part="item" data-icon-name={entry.name} data-category={entry.category} className={ITEM} title={entry.name}>
          <span data-part="icon" aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${SIZE[size] ?? SIZE.md}`}>
            <Icon name={entry.name} size={size} aria-hidden="true" data-part="icon" className="size-full" />
          </span>
          <span data-part="label" className="w-full truncate text-caption text-text-muted">{entry.name}</span>
        </span>
      ))}
    </div>
  );
});
