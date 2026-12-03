import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../lib/api';
import type { DashboardSummary } from '../types/domain';

interface ShellDataValue {
  summary: DashboardSummary | null;
  refresh: () => Promise<void>;
  loading: boolean;
}

const ShellDataContext = createContext<ShellDataValue>({
  summary: null,
  refresh: async () => {},
  loading: false,
});

export function ShellDataProvider({ children }: { children: React.ReactNode }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.dashboard();
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ summary, refresh, loading }), [summary, refresh, loading]);
  return <ShellDataContext.Provider value={value}>{children}</ShellDataContext.Provider>;
}

export function useShellData(): ShellDataValue {
  return useContext(ShellDataContext);
}
