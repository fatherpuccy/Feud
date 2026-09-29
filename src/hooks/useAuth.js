import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authenticationAuthMeGET, authenticationAuthLoginPOST, authenticationAuthSignupPOST, authenticationAuthGooglePOST } from "../api/authenticationService";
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
    let me = null;
    let userTable = null;
    try {
      me = await authenticationAuthMeGET();
    } catch (_) {}
    try {
      userTable = await feudGamingPlatformGetLoggedInUserGET();
    } catch (_) {}
    try {
      const merged = userTable || me || null;

      // Both calls failed. Only clear the session if the token is already gone
      // (meaning the 401 interceptor already handled it). If there is still a
      // token, something transient went wrong — keep the user logged in.
      if (merged === null && hasToken()) {
        return null;
      }

      // If both exist, prefer auth identity fields and app aggregate fields.
      let composed;
      if (userTable && me) {
        composed = { ...userTable, ...me };
        // Preserve profile_picture from userTable even when it is explicitly null.
        if (Object.prototype.hasOwnProperty.call(userTable, "profile_picture")) {
          composed.profile_picture = userTable.profile_picture;
        }
      } else {
        composed = merged;
      }

      const normalizedUser = normalizeUser(composed);
      setUser(normalizedUser);
      return normalizedUser;
    } catch (e) {
      setUser(null);
      return null;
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
    // Fired by the API interceptor on 401 responses in the same tab.
    // Immediately clears user state so the UI reacts without waiting for the next refresh().
    const onUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("auth:unauthorized", onUnauthorized);
    };
  }, [refresh]);

  const login = useCallback(
    async (payload) => {
      setError(null);
      setLoading(true);
      try {
        const res = await authenticationAuthLoginPOST({ data: payload });
        const accessToken = res?.accessToken || res?.token || res?.authToken;
        if (!accessToken) throw new Error("Login did not return an authentication token.");
        setAuthTokens({ accessToken });
        const nextUser = await refresh();
        if (!nextUser) throw new Error("Login succeeded but the account profile could not be loaded.");
        return res;
      } catch (e) {
        console.error("Login failed:", e?.status, e?.message, e?.data || e);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const signup = useCallback(
    async (payload) => {
      setError(null);
      setLoading(true);
      const res = await authenticationAuthSignupPOST({ data: payload });
      const accessToken = res?.accessToken || res?.token || res?.authToken;
      if (!accessToken) throw new Error("Signup did not return an authentication token.");
      setAuthTokens({ accessToken });
      const nextUser = await refresh();
      if (!nextUser) throw new Error("Signup succeeded but the account profile could not be loaded.");
      return res;
    },
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const loginWithGoogle = useCallback(
    async (idToken, referralOptions = {}) => {
      setError(null);
      setLoading(true);
      try {
        const res = await authenticationAuthGooglePOST({
          data: { id_token: idToken, ask_referral: true, ...referralOptions },
        });
        // New Google account: no account is created until the person enters a
        // referral code or skips, so the caller shows the referral prompt.
        if (res?.needs_referral) return res;
        const accessToken = res?.accessToken || res?.token || res?.authToken;
        if (!accessToken) throw new Error("Google sign-in did not return an authentication token.");
        setAuthTokens({ accessToken });
        const nextUser = await refresh();
        if (!nextUser) throw new Error("Google sign-in succeeded but the account profile could not be loaded.");
        return res;
      } catch (e) {
        console.error("Google login failed:", e?.status, e?.message, e?.data || e);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [refresh]
  );

  const logout = useCallback(() => {
    clearAuthTokens();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, error, refresh, login, signup, loginWithGoogle, logout, isAuthenticated: Boolean(user) }),
    [user, setUser, loading, error, refresh, login, signup, loginWithGoogle, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
