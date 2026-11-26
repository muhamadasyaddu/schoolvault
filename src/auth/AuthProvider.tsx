import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { User } from '../types';
import { ApiError, api, setUnauthorizedHandler } from '../lib/api';
import type { RegisterPayload } from '../lib/api';
import { tokenStorage } from '../lib/tokenStorage';
import { AuthContext } from './authContext';
import type { AuthContextValue, AuthStatus } from './authContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  // Token ditolak server (kedaluwarsa / dicabut) -> kembali ke halaman masuk.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus('anonymous');
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Pulihkan sesi saat aplikasi dibuka.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const token = await tokenStorage.get();
      if (!token) {
        if (!cancelled) setStatus('anonymous');
        return;
      }
      try {
        const me = await api.me();
        if (!cancelled) {
          setUser(me);
          setStatus('authenticated');
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) await tokenStorage.clear();
        setUser(null);
        setStatus('anonymous');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const { token, user: me } = await api.login(email, password);
    await tokenStorage.set(token, remember);
    setUser(me);
    setStatus('authenticated');
  }, []);

    const loginWithGoogleCode = useCallback(async (code: string, verifier?: string) => {
    const { token, user: me } = await api.googleExchange(code, verifier);
    await tokenStorage.set(token, false);
    setUser(me);
    setStatus('authenticated');
  }, []);

  const register = useCallback((payload: RegisterPayload) => api.register(payload), []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      /* token tetap dihapus di sisi klien klo server ga terjangkau */
    }
    await tokenStorage.clear();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo<AuthContextValue>(
   () => ({ user, status, login, loginWithGoogleCode, register, logout }),
    [user, status, login, loginWithGoogleCode, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}