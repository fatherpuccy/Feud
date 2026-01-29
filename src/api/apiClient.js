import axios from "axios";

function env(name) {
  return typeof process !== "undefined" && process.env ? process.env[name] : undefined;
}

const withCreds = String(env("REACT_APP_API_WITH_CREDENTIALS") || "false").toLowerCase() === "true";

// ✅ Your 4 Xano API group base URLs (must include /api:XXXX)
const AUTH_BASE = env("REACT_APP_XANO_AUTH_BASE_URL");
const APP_BASE = env("REACT_APP_XANO_APP_BASE_URL");
const ORDERS_BASE = env("REACT_APP_XANO_ORDERS_BASE_URL");
const PAYMENTS_BASE = env("REACT_APP_XANO_PAYMENTS_BASE_URL");

// Backwards compatible default baseURL (some old code may still use apiClient)
const defaultBaseURL =
  APP_BASE ||
  env("REACT_APP_API_BASE_URL") ||
  env("REACT_APP_API_URL") ||
  (typeof window !== "undefined" && (window.__API_BASE_URL__ || window.__API_URL__)) ||
  "/";

// --- Token helpers (unchanged) ---
function getAccessToken() {
  try {
    return localStorage.getItem("accessToken");
  } catch (_) {
    return null;
  }
}

function getRefreshToken() {
  try {
    return localStorage.getItem("refreshToken");
  } catch (_) {
    return null;
  }
}

export function setAuthTokens({ accessToken, refreshToken } = {}) {
  try {
    if (accessToken) localStorage.setItem("accessToken", accessToken);
    if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
  } catch (_) {}
}

export function clearAuthTokens() {
  try {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  } catch (_) {}
}

// --- Create clients ---
function makeClient(baseURL) {
  return axios.create({
    baseURL: baseURL || "/",
    withCredentials: withCreds,
    timeout: 20000,
  });
}

// ✅ Export 4 dedicated clients
export const authApi = makeClient(AUTH_BASE);
export const appApi = makeClient(APP_BASE);
export const ordersApi = makeClient(ORDERS_BASE);
export const paymentsApi = makeClient(PAYMENTS_BASE);

// ✅ Default export stays for old code (points to APP by default)
const apiClient = makeClient(defaultBaseURL);

// --- Shared interceptors applied to ALL clients ---
function attachInterceptors(client) {
  client.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    config.headers = config.headers || {};
    if (!config.headers["Accept"]) config.headers["Accept"] = "application/json";
    const isFormData = typeof FormData !== "undefined" && config.data instanceof FormData;
    if (config.data && !isFormData && !config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }
    return config;
  });

  let isRefreshing = false;
  let refreshPromise = null;
  const queuedRequests = [];

  async function performTokenRefresh(baseUrlHint) {
    if (isRefreshing) return refreshPromise;
    isRefreshing = true;

    const rt = getRefreshToken();
    // IMPORTANT: refresh should hit the AUTH API group if available
    const base = AUTH_BASE || baseUrlHint || client.defaults.baseURL || "/";
    const url = String(base).replace(/\/$/, "") + "/auth/refresh";

    refreshPromise = axios
      .post(url, rt ? { refreshToken: rt } : undefined, { withCredentials: withCreds })
      .then((res) => {
        const newAccess = res?.data?.accessToken || res?.data?.token;
        const newRefresh = res?.data?.refreshToken;
        if (newAccess) setAuthTokens({ accessToken: newAccess, refreshToken: newRefresh });
        return newAccess;
      })
      .finally(() => {
        isRefreshing = false;
      });

    return refreshPromise;
  }

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config || {};
      const status = error?.response?.status;
      const baseForRefresh = originalRequest.baseURL || client.defaults.baseURL;

      if ((status === 401 || status === 403) && !originalRequest.__isRetryRequest) {
        try {
          const newToken = await performTokenRefresh(baseForRefresh);
          if (!newToken) throw error;

          return new Promise((resolve, reject) => {
            queuedRequests.push({ resolve, reject, config: originalRequest });

            if (!isRefreshing) {
              performTokenRefresh(baseForRefresh)
                .then(() => {
                  const t = getAccessToken();
                  while (queuedRequests.length) {
                    const { resolve: res, reject: rej, config } = queuedRequests.shift();
                    const cfg = { ...config, __isRetryRequest: true };
                    cfg.headers = cfg.headers || {};
                    if (t) cfg.headers.Authorization = `Bearer ${t}`;
                    client.request(cfg).then(res).catch(rej);
                  }
                })
                .catch((e) => {
                  while (queuedRequests.length) {
                    const { reject: rej } = queuedRequests.shift();
                    rej(e);
                  }
                });
            }
          });
        } catch (e) {
          clearAuthTokens();
          return Promise.reject(e);
        }
      }

      if (!error.response) {
        const target =
          (originalRequest && (originalRequest.baseURL || "")) +
          (originalRequest && originalRequest.url ? originalRequest.url : "");
        const wrapped = new Error(
          `Network/CORS error contacting ${target || "API"}. Check baseURL and CORS settings.`
        );
        wrapped.cause = error;
        return Promise.reject(wrapped);
      }

      return Promise.reject(error);
    }
  );
}

// Attach to all clients
[apiClient, authApi, appApi, ordersApi, paymentsApi].forEach(attachInterceptors);

export default apiClient;

