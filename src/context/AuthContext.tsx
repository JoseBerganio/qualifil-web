import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, ApiError, getToken, setToken } from '../lib/api';
import type { StaffUser } from '../types/auth';

interface AuthValue {
  user: StaffUser | null;
  token: string | null;
  booting: boolean;
  accounts: StaffUser[];
  login: (email: string, password: string) => Promise<StaffUser>;
  switchRole: (userId: string) => Promise<StaffUser>;
  logout: () => void;
  refreshAccounts: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [booting, setBooting] = useState(true);
  const [accounts, setAccounts] = useState<StaffUser[]>([]);

  useEffect(() => {
    let cancelled = false;
    const stored = getToken();
    if (!stored) {
      setBooting(false);
      return;
    }
    api
      .me(stored)
      .then(({ user: me }) => {
        if (cancelled) return;
        setUser(me);
        setTokenState(stored);
      })
      .catch(() => {
        if (cancelled) return;
        setToken(null);
        setTokenState(null);
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshAccounts = useCallback(async () => {
    try {
      const { accounts: list } = await api.staffAccounts();
      setAccounts(list);
    } catch {
      setAccounts([]);
    }
  }, []);

  useEffect(() => {
    if (user) void refreshAccounts();
  }, [user, refreshAccounts]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    setToken(result.token);
    setTokenState(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const switchRole = useCallback(async (userId: string) => {
    const result = await api.switchRole(userId);
    setToken(result.token);
    setTokenState(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ user, token, booting, accounts, login, switchRole, logout, refreshAccounts }),
    [user, token, booting, accounts, login, switchRole, logout, refreshAccounts],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
