import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchCurrentProfile,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '@/src/services/authService';
import type {
  AuthSessionData,
  AuthUser,
  LoginInput,
  PersistenceMode,
  RegisterInput,
} from '@/src/types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  persistenceMode: PersistenceMode | null;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<AuthSessionData>;
  register: (input: RegisterInput) => Promise<AuthSessionData>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Keeps the verified JWT and active user profile strictly in React memory
 * (never written to localStorage or sessionStorage) so browser storage cannot
 * leak bearer tokens across tabs or scripts.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [persistenceMode, setPersistenceMode] = useState<PersistenceMode | null>(null);

  const applySession = useCallback((session: AuthSessionData) => {
    setUser(session.user);
    setToken(session.token);
    setPersistenceMode(session.persistenceMode);
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setToken(null);
    setPersistenceMode(null);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => {
      const session = await loginAccount(input);
      applySession(session);
      return session;
    },
    [applySession],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const session = await registerAccount(input);
      applySession(session);
      return session;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    clearSession();
    await logoutAccount(activeToken);
  }, [token, clearSession]);

  const refreshProfile = useCallback(async () => {
    if (!token) return null;
    try {
      const result = await fetchCurrentProfile(token);
      setUser(result.user);
      setPersistenceMode(result.persistenceMode);
      return result.user;
    } catch {
      clearSession();
      return null;
    }
  }, [token, clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      persistenceMode,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, token, persistenceMode, login, register, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
