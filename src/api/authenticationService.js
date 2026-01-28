import apiClient, { setAuthTokens } from "./apiClient";
import { handleApiError } from "./errors";

export const SERVICE_BASE_URL = (process.env.REACT_APP_FEUD_API_BASE_URL || "").replace(/\/$/, "") + "/api:WktSvDzD";

export async function authenticationAuthLoginPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/auth/login";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const resolved = String(SERVICE_BASE_URL).replace(/\/$/, "") + url;
    console.debug("Auth login -> POST", { resolvedUrl: resolved, base: SERVICE_BASE_URL, url, data });
  } catch (e) {
    // ignore logging failures
  }
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    const payload = res.data;
    const token = payload?.authToken || payload?.accessToken || payload?.token;
    if (token) {
      setAuthTokens({ accessToken: token });
    }
    let user = null;
    try {
      if (token) user = await authenticationAuthMeGET();
    } catch (_) {}
    return { ...payload, user };
  } catch (e) {
    return handleApiError(e);
  }
}

export async function authenticationAuthMeGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/auth/me";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function authenticationUserUpdateProfilePATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/update_profile";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function authenticationAuthSignupPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/auth/signup";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const body = { ...data };
    if (body && body.referral && !body.referral_code) body.referral_code = body.referral;
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data: body, headers });
    const payload = res.data;
    const token = payload?.authToken || payload?.accessToken || payload?.token;
    if (token) {
      setAuthTokens({ accessToken: token });
    }
    let user = null;
    try {
      if (token) user = await authenticationAuthMeGET();
    } catch (_) {}
    return { ...payload, user };
  } catch (e) {
    return handleApiError(e);
  }
}

const authenticationService = { authenticationAuthLoginPOST, authenticationAuthMeGET, authenticationUserUpdateProfilePATCH, authenticationAuthSignupPOST };

export default authenticationService;

