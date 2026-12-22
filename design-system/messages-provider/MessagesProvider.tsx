/**
 * React context provider for the library's resolved message catalog and locale.
 */
import { forwardRef, useEffect, useMemo, useState, type HTMLAttributes, type ReactNode } from 'react';
import type { MessageCatalog } from '../types';
import { MessagesContext, LOCALE_EVENT, type LocaleBlock } from './context';
import { DEFAULT_MESSAGES } from '../messages.defaults';
import { buildCatalog } from '../core/messages-provider/core';
import { LOCALE_KEY, resolveLocale } from '../core/_shared/locale/core';

export interface MessagesProviderProps extends HTMLAttributes<HTMLDivElement> {
  /** Forces the locale. Omitted, the stored `ui:locale` decides, then the browser, then `en-US`. */
  locale?: string;
  /** One block per locale; each overrides any subset of keys and every omitted key keeps its English default. */
  messages?: MessageCatalog;
  children?: ReactNode;
}

/**
 * The stored preference; a blocked store is not an error. The key is the shared locale core's.
 *
 * @returns Stored locale, or null when absent or blocked.
 */
function readStored(): string | null {
  try {
    return window.localStorage.getItem(LOCALE_KEY);
  } catch {
    return null;
  }
}

/**
 * prop -> `ui:locale` -> `navigator.language` -> `en-US`, canonicalised. The shared core owns the order.
 *
 * @param explicit - Locale forced by prop, when set.
 * @returns The resolved and canonicalised locale.
 */
function resolve(explicit?: string): string {
  return resolveLocale({
    prop: explicit,
    stored: readStored(),
    browser: typeof navigator === 'undefined' ? null : navigator.language,
  });
}

/** Supplies every built-in string the library renders, for the one resolved locale. It renders no UI of its own. */
export const MessagesProvider = forwardRef<HTMLDivElement, MessagesProviderProps>(function MessagesProvider(
  { locale, messages, children, className, ...rest },
  ref,
) {
  const [resolved, setResolved] = useState(() => resolve(locale));

  // With locale set it wins; else store/browser changes reach this via LOCALE_EVENT.
  useEffect(() => {
    if (locale) {
      setResolved(resolve(locale));
      return undefined;
    }
    const sync = () => setResolved(resolve(undefined));
    window.addEventListener('storage', sync);
    window.addEventListener(LOCALE_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(LOCALE_EVENT, sync);
    };
  }, [locale]);

  // Document lang covers portals into body (WCAG 3.1.2); restored on unmount.
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = resolved;
    return () => {
      root.lang = previous;
    };
  }, [resolved]);

  const catalog = useMemo(
    () => buildCatalog(DEFAULT_MESSAGES, messages, resolved) as LocaleBlock,
    [messages, resolved],
  );
  const value = useMemo(() => ({ locale: resolved, catalog }), [resolved, catalog]);
  // Root is a region, not a control; entry motion rides the child content node.
  const rootClassName = [
    'w-full',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Locale change re-animates content (never re-keys), so descendant state is kept.
  const [entering, setEntering] = useState(true);
  useEffect(() => setEntering(true), [resolved]);

  return (
    <MessagesContext.Provider value={value}>
      <div
        {...rest}
        ref={ref}
        lang={resolved}
        className={rootClassName}
        data-ui="messages-provider"
        data-part="root"
      >
        <div
          data-part="content"
          className={`motion-safe:transition-transform ${entering ? 'ds-row-enter [animation-duration:var(--duration-slow)]' : ''}`.trim()}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setEntering(false);
          }}
        >
          {children}
        </div>
      </div>
    </MessagesContext.Provider>
  );
});
