/** SocialLoginGroup: a responsive group of social sign-in buttons. */
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { SocialLoginButton, type SocialAppearance, type SocialIntent, type SocialProviderId } from '../social-login-button/SocialLoginButton';
import { useMessages } from '../messages-provider/context';
import type { SocialProvider } from '../types';

export interface SocialLoginGroupProps extends HTMLAttributes<HTMLUListElement> {
  providers: SocialProvider[];
  intent?: SocialIntent;
  appearance?: SocialAppearance;
  /** The group's accessible name. Every named group in the library takes its name from the caller; when
   *  this is absent the `groupLabel` message names it, and an explicit `aria-label` passed through `rest`
   *  outranks both. */
  label?: string;
  onActivate?: (provider: SocialProviderId) => void;
}

// Column count is measured, never fixed: phone layout is the floor.
const PHONE_COLUMNS: Record<SocialAppearance, number> = { brand: 1, mono: 1, minimal: 2 };
const WIDE_MAX_COLUMNS: Record<SocialAppearance, number> = { brand: 3, mono: 3, minimal: 6 };
// Initial frame: phone layout below sm, wide ceiling above; effect replaces it.
const COLUMNS: Record<SocialAppearance, string> = {
  brand: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  mono: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  minimal: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
};

export const SocialLoginGroup = forwardRef<HTMLUListElement, SocialLoginGroupProps>(function SocialLoginGroup(
  { providers, intent = 'continue', appearance = 'brand', label, onActivate, className, 'aria-label': callerLabel, ...rest },
  ref,
) {
  const t = useMessages()('social-login-group');
  const localRef = useRef<HTMLUListElement | null>(null);
  const [columns, setColumns] = useState<number | null>(null);

  useEffect(() => {
    const root = localRef.current!;
    const measure = () => {
      const cs = getComputedStyle(root);
      const gap = parseFloat(cs.columnGap) || 0;
      // Breakpoint read from its token, never a literal.
      const sm = parseFloat(cs.getPropertyValue('--breakpoint-sm')) || 0;
      if (sm > 0 && root.clientWidth <= sm) {
        setColumns(PHONE_COLUMNS[appearance]);
        return;
      }
      // Measure painted button padding, mark and label text width.
      let needed = 0;
      for (const item of root.querySelectorAll<HTMLElement>('[data-part="item"]')) {
        const button = item.querySelector<HTMLElement>('[data-ui="social-login-button"]');
        const labelEl = button?.querySelector<HTMLElement>('[data-part="label"]');
        if (!button || !labelEl) continue;
        const bcs = getComputedStyle(button);
        const range = root.ownerDocument.createRange();
        range.selectNodeContents(labelEl);
        const text = range.getBoundingClientRect().width;
        const mark = button.querySelector<HTMLElement>('[data-part="mark"]');
        const markWidth = mark ? mark.getBoundingClientRect().width + (parseFloat(bcs.columnGap) || 0) : 0;
        needed = Math.max(needed, (parseFloat(bcs.paddingLeft) || 0) + (parseFloat(bcs.paddingRight) || 0) + text + markWidth);
      }
      // Nothing painted to measure: keep the declared frame rather than assert a count.
      if (needed <= 0) return;
      const fit = Math.floor((root.clientWidth + gap) / (needed + gap));
      setColumns(Math.min(WIDE_MAX_COLUMNS[appearance], Math.max(PHONE_COLUMNS[appearance], fit)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [appearance, intent, providers]);

  const setRef = (node: HTMLUListElement | null) => {
    localRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as { current: HTMLUListElement | null }).current = node;
  };

  return (
    <ul
      {...rest}
      ref={setRef}
      role="group"
      aria-label={callerLabel ?? label ?? t('groupLabel')}
      data-ui="social-login-group"
      data-part="root"
      style={{ ...rest.style, gridTemplateColumns: columns ? `repeat(${columns}, minmax(0, 1fr))` : undefined }}
      className={['grid w-full gap-2 ds-suspends ds-sso-group-breathe', COLUMNS[appearance], className].filter(Boolean).join(' ')}
    >
      {providers.map((provider, index) => (
        // grid fills the cell; role=none avoids orphan listitem semantics.
        <li
          key={provider.id}
          role="none"
          data-part="item"
          className="grid ds-field-enter [animation-duration:var(--duration-aggressive)] [animation-timing-function:var(--easing-standard)] [animation-delay:calc(var(--i,0)*var(--stagger-step))]"
          style={{ '--i': Math.min(index, 8) } as CSSProperties}
        >
          <SocialLoginButton
            provider={provider.id}
            intent={provider.intent ?? intent}
            appearance={appearance}
            onActivate={() => onActivate?.(provider.id)}
          />
        </li>
      ))}
    </ul>
  );
});
