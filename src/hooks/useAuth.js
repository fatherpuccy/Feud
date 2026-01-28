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

      const merged = userTable || me || null;
      // If both exist, prefer the auth "me" data for identity fields (username/email)
      // but keep userTable fields like profile_picture and aggregates when present.
      let composed;
      if (userTable && me) {
        // Start with userTable so we preserve its profile_picture and aggregate fields,
        // then overlay with `me` so username/email from the auth service win.
        composed = { ...userTable, ...me };
        // Ensure profile_picture from userTable is preserved when present
        if (userTable.profile_picture) composed.profile_picture = userTable.profile_picture;
      } else {
        composed = merged;
      }

      setUser(normalizeUser(composed));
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const login = useCallback(
    async (payload) => {
      setError(null);
      setLoading(true);
      try {
        const res = await authenticationAuthLoginPOST({ data: payload });
        const accessToken = res?.accessToken || res?.token || res?.authToken;
        const refreshToken = res?.refreshToken;
        if (accessToken) setAuthTokens({ accessToken, refreshToken });
        await refresh();
        return res;
      } catch (e) {
        console.error("Login failed:", e?.status, e?.message, e?.data || e);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [refresh]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const signup = useCallback(
    async (payload) => {
      setError(null);
      setLoading(true);
      const res = await authenticationAuthSignupPOST({ data: payload });
      const accessToken = res?.accessToken || res?.token || res?.authToken;
      const refreshToken = res?.refreshToken;
      if (accessToken) setAuthTokens({ accessToken, refreshToken });
      await refresh();
      return res;
    },
    [refresh]
  );

  const logout = useCallback(() => {
    clearAuthTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, error, refresh, login, signup, logout, isAuthenticated: Boolean(user) }),
    [user, setUser, loading, error, refresh, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
