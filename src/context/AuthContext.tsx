import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  buildCentralAuthHeaders,
  setCentralSessionToken,
} from '../utils/centralSession';
import { BUILD_ADMIN_USER, MEVO_BUILD_MODE } from '../config/buildMode';

export interface CentralUser {
  id: string;
  email: string;
  fullName: string;
  role: 'user' | 'admin';
  entitledModules: string[];
  createdAt: string;
}

export interface PaidModuleCatalogItem {
  slug: string;
  name: string;
  categoryLabel: string;
  launchPath: string | null;
}

interface AuthContextValue {
  user: CentralUser | null;
  loading: boolean;
  catalog: PaidModuleCatalogItem[];
  hasEntitlement: (moduleSlug: string) => boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string; user?: CentralUser }>;
  register: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: CentralUser }>;
  claimAdmin: (params: {
    fullName: string;
    email: string;
    password: string;
    passcode?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: CentralUser }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<CentralUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CentralUser | null>(MEVO_BUILD_MODE ? BUILD_ADMIN_USER : null);
  const [catalog, setCatalog] = useState<PaidModuleCatalogItem[]>([]);
  const [loading, setLoading] = useState(!MEVO_BUILD_MODE);

  const refreshSession = useCallback(async (): Promise<CentralUser | null> => {
    if (MEVO_BUILD_MODE) {
      setUser(BUILD_ADMIN_USER);
      setLoading(false);
      return BUILD_ADMIN_USER;
    }
    try {
      const boundaryResp = await fetch('/api/v1/account/boundary', {
        credentials: 'include',
        headers: buildCentralAuthHeaders(),
      });
      if (!boundaryResp.ok) {
        setUser(null);
        return null;
      }
      const boundaryData = (await boundaryResp.json()) as {
        authenticated?: boolean;
      };
      if (!boundaryData.authenticated) {
        setUser(null);
        return null;
      }

      const resp = await fetch('/api/v1/account/me', {
        credentials: 'include',
        headers: buildCentralAuthHeaders(),
      });
      if (!resp.ok) {
        setUser(null);
        return null;
      }
      const data = (await resp.json()) as {
        user?: CentralUser;
        token?: string;
        catalog?: PaidModuleCatalogItem[];
      };
      if (Array.isArray(data.catalog)) {
        setCatalog(data.catalog);
      }
      if (data.token) {
        setCentralSessionToken(data.token);
      }
      if (data.user) {
        setUser(data.user);
        return data.user;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (MEVO_BUILD_MODE) {
      setUser(BUILD_ADMIN_USER);
      setLoading(false);
      return;
    }
    void refreshSession();
  }, [refreshSession]);

  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: CentralUser }> => {
      if (MEVO_BUILD_MODE) {
        setUser(BUILD_ADMIN_USER);
        setLoading(false);
        return { ok: true, user: BUILD_ADMIN_USER };
      }
      try {
        const resp = await fetch('/api/v1/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: buildCentralAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ email, password }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          user?: CentralUser;
          token?: string;
          catalog?: PaidModuleCatalogItem[];
          error?: string;
        };
        if (!resp.ok || !data.user) {
          return { ok: false, error: data.error || 'Sign-in failed.' };
        }
        if (data.token) setCentralSessionToken(data.token);
        if (Array.isArray(data.catalog)) setCatalog(data.catalog);
        setUser(data.user);
        setLoading(false);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach central authentication service.' };
      }
    },
    []
  );

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string; user?: CentralUser }> => {
      if (MEVO_BUILD_MODE) {
        setUser(BUILD_ADMIN_USER);
        setLoading(false);
        return { ok: true, user: BUILD_ADMIN_USER };
      }
      try {
        const resp = await fetch('/api/v1/auth/register', {
          method: 'POST',
          credentials: 'include',
          headers: buildCentralAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ fullName, email, password }),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          user?: CentralUser;
          token?: string;
          catalog?: PaidModuleCatalogItem[];
          error?: string;
        };
        if (!resp.ok || !data.user) {
          return { ok: false, error: data.error || 'Registration failed.' };
        }
        if (data.token) setCentralSessionToken(data.token);
        if (Array.isArray(data.catalog)) setCatalog(data.catalog);
        setUser(data.user);
        setLoading(false);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach central authentication service.' };
      }
    },
    []
  );

  const claimAdmin = useCallback(
    async (params: {
      fullName: string;
      email: string;
      password: string;
      passcode?: string;
    }): Promise<{ ok: boolean; error?: string; user?: CentralUser }> => {
      if (MEVO_BUILD_MODE) {
        setUser(BUILD_ADMIN_USER);
        setLoading(false);
        return { ok: true, user: BUILD_ADMIN_USER };
      }
      try {
        const resp = await fetch('/api/v1/auth/claim-admin', {
          method: 'POST',
          credentials: 'include',
          headers: buildCentralAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(params),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          user?: CentralUser;
          token?: string;
          catalog?: PaidModuleCatalogItem[];
          error?: string;
        };
        if (!resp.ok || !data.user) {
          return { ok: false, error: data.error || 'Administrator setup failed.' };
        }
        if (data.token) setCentralSessionToken(data.token);
        if (Array.isArray(data.catalog)) setCatalog(data.catalog);
        setUser(data.user);
        setLoading(false);
        return { ok: true, user: data.user };
      } catch {
        return { ok: false, error: 'Unable to reach administrator setup service.' };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    if (MEVO_BUILD_MODE) {
      setUser(BUILD_ADMIN_USER);
      setLoading(false);
      return;
    }
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: buildCentralAuthHeaders(),
      });
    } finally {
      setCentralSessionToken(null);
      setUser(null);
    }
  }, []);

  const hasEntitlement = useCallback(
    (moduleSlug: string): boolean => {
      if (MEVO_BUILD_MODE) return true;
      if (!user) return false;
      // Administrator role override: full access to all terminals and modules without paywalls
      if (user.role === 'admin') return true;
      return user.entitledModules.includes(moduleSlug.trim().toLowerCase());
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      catalog,
      hasEntitlement,
      login,
      register,
      claimAdmin,
      logout,
      refreshSession,
    }),
    [user, loading, catalog, hasEntitlement, login, register, claimAdmin, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
