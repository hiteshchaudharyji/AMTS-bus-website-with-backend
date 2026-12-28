import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { apiService, TOKEN_STORAGE_KEY } from "../api/apiService";

const USER_STORAGE_KEY = "amtsUser";
const AuthContext = createContext(null);

function readInitialToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function readInitialUser() {
  if (typeof window === "undefined") return null;
  try {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) return null;
    const stored = window.localStorage.getItem(USER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(readInitialToken);
  const [user, setUser] = useState(readInitialUser);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const verifiedTokenRef = useRef(null);

  const clearSession = useCallback(() => {
    verifiedTokenRef.current = null;
    setToken(null);
    setUser(null);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        window.localStorage.removeItem(USER_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    // Mark freshly issued token as verified so the mount effect does not fire a redundant /me call
    verifiedTokenRef.current = nextToken;
    setToken(nextToken);
    setUser(nextUser);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  // Re-validate stored token with the backend on load/token change (skipping freshly issued tokens)
  useEffect(() => {
    if (!token || verifiedTokenRef.current === token) return;
    let cancelled = false;

    async function verifySession() {
      try {
        const data = await apiService.getCurrentUser(token);
        if (!cancelled && data?.user) {
          verifiedTokenRef.current = token;
          setUser(data.user);
          try {
            window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
          } catch {
            // ignore storage errors
          }
        }
      } catch (err) {
        if (!cancelled && (err.status === 401 || err.status === 403)) {
          clearSession();
        }
      }
    }

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  const login = async (email, password) => {
    try {
      const data = await apiService.login(email.trim(), password);
      if (!data?.token || !data?.user) {
        return { success: false, error: "Invalid server response during sign in." };
      }
      persistSession(data.token, data.user);
      setIsAuthModalOpen(false);
      return { success: true, user: data.user };
    } catch (err) {
      const message =
        err.status !== undefined
          ? err.message
          : "Unable to reach authentication server. Please try again later.";
      return { success: false, error: message };
    }
  };

  const signup = async (name, email, password, phone) => {
    try {
      const data = await apiService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone ? phone.trim() : "",
      });
      if (!data?.token || !data?.user) {
        return { success: false, error: "Invalid server response during registration." };
      }
      persistSession(data.token, data.user);
      setIsAuthModalOpen(false);
      return { success: true, user: data.user };
    } catch (err) {
      const message =
        err.status !== undefined
          ? err.message
          : "Unable to reach registration server. Please try again later.";
      return { success: false, error: message };
    }
  };

  const logout = useCallback(() => {
    const activeToken = token;
    clearSession();
    if (activeToken) {
      apiService.logout(activeToken);
    }
  }, [token, clearSession]);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAdmin: Boolean(user && token && user.role === "ADMIN"),
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
