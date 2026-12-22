/**
 * Message catalog helpers: interpolation, default English lookup, and React translator hook.
 */
import { useContext, useMemo } from 'react';
import type { MessageCatalog } from './types';
import { DEFAULT_MESSAGES } from './messages.defaults';
import { MessagesContext } from './messages-provider/context';

export type Translate = (key: string, params?: Record<string, string | number>) => string;

/**
 * Interpolate `{name}` placeholders from params, leaving unknown placeholders intact.
 *
 * @param s - Message template.
 * @param params - Placeholder values.
 * @returns The interpolated string.
 */
const interpolate = (s: string, params?: Record<string, string | number>): string =>
  params ? s.replace(/\{(\w+)\}/g, (_m, k) => (k in params ? String(params[k]) : `{${k}}`)) : s;

/**
 * The English default for one key. Never throws: an unknown key renders its own name.
 *
 * @param componentId - Component catalog id.
 * @param key - Message key.
 * @param params - Optional interpolation values.
 * @returns The resolved message.
 */
export function defaultMessage(componentId: string, key: string, params?: Record<string, string | number>): string {
  const block = (DEFAULT_MESSAGES as Record<string, Record<string, string>>)[componentId];
  const raw = block?.[key] ?? key;
  return interpolate(raw, params);
}

/**
 * Resolve one component's translator against a catalogue block, falling back per key.
 *
 * @param componentId - Component catalog id.
 * @param catalog - Optional message catalog override.
 * @returns Translator function for the component.
 */
export function translatorFor(componentId: string, catalog?: MessageCatalog | null): Translate {
  const override = catalog?.[componentId] as Record<string, string> | undefined;
  const defaults = ((DEFAULT_MESSAGES as Record<string, Record<string, string>>)[componentId] ?? {});
  return (key, params) => interpolate(override?.[key] ?? defaults[key] ?? key, params);
}

/**
 * A component's translator, read from the nearest MessagesProvider. `translatorFor` stays the pure entry
 * point for module-scope callers and tests; this is the one REACT callers use, so a `messages` override
 * reaches the component instead of stopping at the provider. Under no provider the context is empty and
 * every key keeps its English default, which is the same frame the pure translator renders.
 *
 * @param componentId - Component catalog id.
 * @returns Translator function bound to the current catalog.
 */
export function useTranslator(componentId: string): Translate {
  const { catalog } = useContext(MessagesContext);
  return useMemo(
    () => translatorFor(componentId, catalog as unknown as MessageCatalog),
    [componentId, catalog],
  );
}
