import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { apiFetch, setCsrfToken } from '../api/client';
import type { MeResponse, User } from '../api/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch<MeResponse>('auth/me.php');
        setCsrfToken(res.csrf_token);
        setUser(res.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await apiFetch<{ user: User; csrf_token: string }>('auth/login.php', {
      method: 'POST',
      body: { identifier, password },
    });
    setCsrfToken(res.csrf_token);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string, passwordConfirmation: string) => {
      const res = await apiFetch<{ user: User; csrf_token: string }>('auth/register.php', {
        method: 'POST',
        body: { username, email, password, password_confirmation: passwordConfirmation },
      });
      setCsrfToken(res.csrf_token);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(async () => {
    await apiFetch('auth/logout.php', { method: 'POST' });
    setCsrfToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (loading) return <div className="page-loading">{t('common.loading')}</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
}
