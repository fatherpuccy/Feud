import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authenticationAuthMeGET, authenticationAuthLoginPOST, authenticationAuthSignupPOST } from "../api/authenticationService";
import { feudGamingPlatformGetLoggedInUserGET } from "../api/feudgamingplatformService";
import { setAuthTokens, clearAuthTokens } from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const normalizeUser = (u) => {
    if (!u) return null;
    const id = u.id ?? u.user_id ?? u.uid ?? u.sub ?? null;
    const username =
      u.username ??
      u.user_name ??
      u.handle ??
      u.name ??
      (u.email ? String(u.email).split("@")[0] : null);
    return { ...u, id, username };
  };

  const hasToken = () => {
    try {
      return Boolean(localStorage.getItem("accessToken"));
    } catch (_) {
      return false;
    }
  };

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const me = await authenticationAuthMeGET();
      let userTable = null;
      try {
        userTable = await feudGamingPlatformGetLoggedInUserGET();
      } catch (_) {}
      setUser(normalizeUser({ ...(me || {}), ...(userTable || {}) }));
    } catch (e) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (hasToken()) {
      refresh();
    } else {
      setLoading(false);
    }
    const onStorage = (e) => {
      if (e.key === "accessToken") {
        if (e.newValue) {
          refresh();
        } else {
          setUser(null);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  const login = useCallback(
    async (payload) => {
      setError(null);
      const res = await authenticationAuthLoginPOST({ data: payload });
      const accessToken = res?.accessToken || res?.token || res?.authToken;
      const refreshToken = res?.refreshToken;
      if (accessToken) setAuthTokens({ accessToken, refreshToken });
      try {
        let baseUser = res?.user || null;
        if (!baseUser) {
          baseUser = await authenticationAuthMeGET();
        }
        let userTable = null;
        try {
          userTable = await feudGamingPlatformGetLoggedInUserGET();
        } catch (_) {}
        setUser(normalizeUser({ ...(baseUser || {}), ...(userTable || {}) }));
      } finally {
        setLoading(false);
      }
      return res;
    },
    [refresh]
  );

  const signup = useCallback(
    async (payload) => {
      setError(null);
      const res = await authenticationAuthSignupPOST({ data: payload });
      const accessToken = res?.accessToken || res?.token || res?.authToken;
      const refreshToken = res?.refreshToken;
      if (accessToken) setAuthTokens({ accessToken, refreshToken });
      try {
        let baseUser = res?.user || null;
        if (!baseUser) {
          baseUser = await authenticationAuthMeGET();
        }
        let userTable = null;
        try {
          userTable = await feudGamingPlatformGetLoggedInUserGET();
        } catch (_) {}
        setUser(normalizeUser({ ...(baseUser || {}), ...(userTable || {}) }));
      } finally {
        setLoading(false);
      }
      return res;
    },
    [refresh]
  );

  const logout = useCallback(() => {
    clearAuthTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, refresh, login, signup, logout, isAuthenticated: Boolean(user) }),
    [user, loading, error, refresh, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
