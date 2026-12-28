"use client";

import * as React from "react";
import {
  ADMIN_TOKEN_KEY,
  ADMIN_USER_KEY,
  ApiError,
  AuthUser,
  authApi,
  setUnauthorizedHandler,
} from "@/lib/api";

interface LoginResult {
  success: boolean;
  error?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isChecking: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [token, setToken] = React.useState<string | null>(null);
  const [isChecking, setIsChecking] = React.useState(true);
  const verifiedTokenRef = React.useRef<string | null>(null);

  const clearSession = React.useCallback(() => {
    verifiedTokenRef.current = null;
    setToken(null);
    setUser(null);
    try {
      window.localStorage.removeItem(ADMIN_TOKEN_KEY);
      window.localStorage.removeItem(ADMIN_USER_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSession = React.useCallback((nextToken: string, nextUser: AuthUser) => {
    verifiedTokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    try {
      window.localStorage.setItem(ADMIN_TOKEN_KEY, nextToken);
      window.localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore storage errors
    }
  }, []);

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  React.useEffect(() => {
    let cancelled = false;

    async function validate() {
      let storedToken: string | null = null;
      try {
        storedToken = window.localStorage.getItem(ADMIN_TOKEN_KEY);
      } catch {
        storedToken = null;
      }

      if (!storedToken || verifiedTokenRef.current === storedToken) {
        await Promise.resolve();
        if (!cancelled) setIsChecking(false);
        return;
      }

      try {
        const res = await authApi.me(storedToken);
        if (cancelled) return;
        if (res.user?.role !== "ADMIN") {
          await authApi.logout(storedToken);
          clearSession();
        } else {
          persistSession(storedToken, res.user);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearSession();
        } else {
          clearSession();
        }
      } finally {
        if (!cancelled) {
          setIsChecking(false);
        }
      }
    }

    void validate();
    return () => {
      cancelled = true;
    };
  }, [clearSession, persistSession]);

  const login = React.useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      try {
        const res = await authApi.login(email.trim(), password);
        if (!res.token || !res.user) {
          return { success: false, error: "Invalid server response during sign in." };
        }
        if (res.user.role !== "ADMIN") {
          await authApi.logout(res.token);
          return {
            success: false,
            error: "Access denied. This account does not have ADMIN privileges.",
          };
        }
        persistSession(res.token, res.user);
        return { success: true };
      } catch (err) {
        if (err instanceof ApiError) {
          return { success: false, error: err.message };
        }
        return {
          success: false,
          error: "Unable to reach backend server (http://localhost:8080).",
        };
      }
    },
    [persistSession]
  );

  const logout = React.useCallback(async () => {
    const activeToken = token;
    clearSession();
    if (activeToken) {
      await authApi.logout(activeToken);
    }
  }, [token, clearSession]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token && user.role === "ADMIN"),
      isChecking,
      login,
      logout,
    }),
    [user, token, isChecking, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
