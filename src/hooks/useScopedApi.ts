import { useCallback } from 'react';

import { api } from '../lib/api';

/**
 * Typed API access bound to the active bearer session.
 * The token is attached automatically by `src/lib/api.ts`.
 */
export function useScopedApi() {
  const call = useCallback(<T,>(fn: () => Promise<T>) => fn(), []);
  return { api, call };
}
