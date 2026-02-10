import apiClient, { setAuthTokens } from "./apiClient";
import { handleApiError } from "./errors";

// Resolved auth base (from env, falls back to FEUD_API base)
const resolvedBase = (process.env.REACT_APP_XANO_AUTH_BASE_URL || process.env.REACT_APP_FEUD_API_BASE_URL || "").replace(/\/$/, "");
// Optional email API base (used when forgot_password lives in Email group)
const resolvedEmailBase = (process.env.REACT_APP_XANO_EMAIL_BASE_URL || "").replace(/\/$/, "");

// Login
export async function authenticationAuthLoginPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/login";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "POST", params: query, data, headers });

    const payload = res.data;
    const token = payload?.authToken || payload?.accessToken || payload?.token;

    if (token) setAuthTokens({ accessToken: token });

    let user = null;
    try {
      if (token) user = await authenticationAuthMeGET();
    } catch (_) {}

    return { ...payload, user };
  } catch (e) {
    return handleApiError(e);
  }
}

// Current user
export async function authenticationAuthMeGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/me";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Signup
export async function authenticationAuthSignupPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/signup";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const body = { ...data };
    if (body && body.referral && !body.referral_code) body.referral_code = body.referral;

    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "POST", params: query, data: body, headers });

    const payload = res.data;
    const token = payload?.authToken || payload?.accessToken || payload?.token;

    if (token) setAuthTokens({ accessToken: token });

    let user = null;
    try {
      if (token) user = await authenticationAuthMeGET();
    } catch (_) {}

    return { ...payload, user };
  } catch (e) {
    return handleApiError(e);
  }
}

// Google login/signup
export async function authenticationAuthGooglePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/google";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "POST", params: query, data, headers });

    const payload = res.data;
    const token = payload?.authToken || payload?.accessToken || payload?.token;

    if (token) setAuthTokens({ accessToken: token });

    let user = null;
    try {
      if (token) user = await authenticationAuthMeGET();
    } catch (_) {}

    return { ...payload, user };
  } catch (e) {
    return handleApiError(e);
  }
}

// Forgot password (request reset link)
export async function authenticationAuthForgotPasswordPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/forgot_password";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const baseURL = resolvedEmailBase || resolvedBase || undefined;
    const res = await apiClient.request({ baseURL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Reset password (token + new password)
export async function authenticationAuthResetPasswordPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/auth/reset_password";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Update profile (route lives in the Authentication API group)
export async function authenticationUserUpdateProfilePATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/update_profile";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: resolvedBase || undefined, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const authenticationService = {
  authenticationAuthLoginPOST,
  authenticationAuthMeGET,
  authenticationUserUpdateProfilePATCH,
  authenticationAuthSignupPOST,
  authenticationAuthGooglePOST,
  authenticationAuthForgotPasswordPOST,
  authenticationAuthResetPasswordPOST,
};

export default authenticationService;
