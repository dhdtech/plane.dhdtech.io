/**
 * Delayed async mention search hook shared by the mention picker and description editor.
 * Cancels a pending query when the query changes or the surface closes, and never echoes
 * raw adapter errors to the user.
 */
import { useEffect, useState } from 'react';
import type { MentionOption } from './model';

export interface MentionSearchOptions {
  adapter?: ((query: string) => Promise<Array<MentionOption>>) | null;
  query: string;
  delay?: number;
  enabled?: boolean;
}

export interface MentionSearchState {
  items: Array<MentionOption>;
  loading: boolean;
  error: string | null;
}

/**
 * Run a delayed mention query against a host adapter.
 *
 * @param options - Search options.
 * @returns Search results, loading and error state.
 */
export function useMentionSearch({ adapter, query, delay = 180, enabled = true }: MentionSearchOptions): MentionSearchState {
  const [items, setItems] = useState<Array<MentionOption>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !adapter) {
      setLoading(false);
      setError(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    const timer = setTimeout(() => {
      Promise.resolve()
        .then(() => adapter(query))
        .then((list) => {
          if (cancelled) return;
          setItems(Array.isArray(list) ? list : []);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setItems([]);
          setError('search-failed');
          setLoading(false);
        });
    }, Math.max(0, delay));
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [adapter, delay, enabled, query]);

  return { items, loading, error };
}
