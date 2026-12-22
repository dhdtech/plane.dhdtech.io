/** Context MessagesProvider supplies; kept in its own module so the component surface stays exact. */
import { createContext, useContext } from 'react';
import { translatorFor, type Translate } from '../messages';
import type { MessageCatalog } from '../types';

/** One locale's block: component id -> key -> string. This is what `translatorFor` reads. */
export type LocaleBlock = Record<string, Record<string, string>>;

/**
 * The same-window signal a locale write raises. `storage` never fires in the document that wrote it, so the
 * writer (`locale-switcher`, a sibling of the provider rather than a descendant) announces on this event and
 * `MessagesProvider` listens for it. It belongs in `core/_shared/locale/core` beside `LOCALE_KEY` so both
 * components share one name; it lives here until that shared home exists.
 */
export const LOCALE_EVENT = 'ui:locale-change';

export interface MessagesValue {
  /** The locale the catalogue was resolved for, in the order the spec declares. */
  locale: string;
  /** The resolved block, already narrowed to the locale. Empty means "every key renders its English default". */
  catalog: LocaleBlock;
}

export const MessagesContext = createContext<MessagesValue>({ locale: 'en-US', catalog: {} });

/**
 * `useMessages()('<component-id>')('key', params)` -- a component's translator.
 *
 * @returns a translator factory with English defaults underneath.
 */
export const useMessages = (): ((componentId: string) => Translate) => {
  const { catalog } = useContext(MessagesContext);
  // `translatorFor` reads `catalog[componentId]`; the block is the locale's own shape.
  return (componentId) => translatorFor(componentId, catalog as unknown as MessageCatalog);
};

/**
 * The locale the app resolved, for a component that must format rather than translate.
 *
 * @returns the resolved locale string.
 */
export const useLocale = (): string => useContext(MessagesContext).locale;
