import axios from "axios";

const defaultBaseURL =
  (typeof process !== "undefined" && process.env && (process.env.REACT_APP_API_BASE_URL || process.env.REACT_APP_API_URL)) ||
  (typeof window !== "undefined" && (window.__API_BASE_URL__ || window.__API_URL__)) ||
  "/";

const withCreds =
  (typeof process !== "undefined" && process.env && String(process.env.REACT_APP_API_WITH_CREDENTIALS).toLowerCase() === "true") ||
  false;

const apiClient = axios.create({ baseURL: defaultBaseURL, withCredentials: withCreds, timeout: 20000 });

let isRefreshing = false;
let refreshPromise = null;
const queuedRequests = [];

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

apiClient.interceptors.request.use((config) => {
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

async function performTokenRefresh(baseUrlHint) {
  if (isRefreshing) return refreshPromise;
  isRefreshing = true;
  const rt = getRefreshToken();
  const base = baseUrlHint || apiClient.defaults.baseURL || "/";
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

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config || {};
    const status = error?.response?.status;
    const baseForRefresh = originalRequest.baseURL || apiClient.defaults.baseURL;

    if ((status === 401 || status === 403) && !originalRequest.__isRetryRequest) {
      try {
        const newToken = await performTokenRefresh(baseForRefresh);
        if (!newToken) throw error;

        // Retry queued requests once token refresh resolves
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
                  apiClient
                    .request(cfg)
                    .then(res)
                    .catch(rej);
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
    // Network or CORS error: provide clearer message
    if (!error.response) {
      const target = (originalRequest && (originalRequest.baseURL || "")) + (originalRequest && originalRequest.url ? originalRequest.url : "");
      const wrapped = new Error(`Network/CORS error contacting ${target || "API"}. Check baseURL and CORS settings.`);
      wrapped.cause = error;
      return Promise.reject(wrapped);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
