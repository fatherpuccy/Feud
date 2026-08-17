import axios from "axios";
import axiosRetry from "axios-retry";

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

export function setAuthTokens({ accessToken } = {}) {
  try {
    if (accessToken) localStorage.setItem("accessToken", accessToken);
    localStorage.removeItem("refreshToken");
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

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error?.config || {};
      const status = error?.response?.status;

      // 401 = token invalid/expired → clear session and notify React immediately.
      // 403 = forbidden (valid token, lacking permission) → do NOT clear tokens.
      if (status === 401) {
        clearAuthTokens();
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      }

      if (!error.response) {
        // No response at all (fetch/XHR never completed) means a real network
        // failure, a CORS block, or a dropped connection — not something a
        // player can act on. The endpoint URL and "CORS" language are useful
        // for us in devtools, so they stay on the wrapped error's console
        // output and .cause, but never in .message, since callers routinely
        // fall back to showing err.message directly to the player.
        const target =
          (originalRequest && (originalRequest.baseURL || "")) +
          (originalRequest && originalRequest.url ? originalRequest.url : "");
        console.error(`Network/CORS error contacting ${target || "API"}. Check baseURL and CORS settings.`, error);
        const wrapped = new Error("Connection problem. Please check your internet and try again.");
        wrapped.isNetworkError = true;
        wrapped.cause = error;
        return Promise.reject(wrapped);
      }

      return Promise.reject(error);
    }
  );
}

// Attach to all clients
[apiClient, authApi, appApi, ordersApi, paymentsApi].forEach(attachInterceptors);

// --- Retry logic: retry transient failures with exponential backoff ---
[apiClient, authApi, appApi, ordersApi, paymentsApi].forEach((client) => {
  axiosRetry(client, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
      // Retry on network errors and 5xx server errors, but NOT on 4xx client errors
      return axiosRetry.isNetworkOrIdempotentRequestError(error) ||
        (error.response && error.response.status >= 500);
    },
  });
});

export default apiClient;

