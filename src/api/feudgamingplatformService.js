import apiClient from "./apiClient";
import { handleApiError } from "./errors";

export const SERVICE_BASE_URL = (process.env.REACT_APP_FEUD_API_BASE_URL || "").replace(/\/$/, "") + "/api:8plt-Tpu";

export async function feudGamingPlatformUploadPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/upload";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}










export async function feudGamingPlatformGetReferralGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/get_referral";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGetLoggedInUserGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/get_logged_in_user";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}


export async function feudGamingPlatformGetWinnerResultsGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/get_winner_results";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}


export async function feudGamingPlatformPlatformRevenuePlatformRevenueIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/platform_revenue/{platform_revenue_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformPlatformRevenuePlatformRevenueIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/platform_revenue/{platform_revenue_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformPlatformRevenuePlatformRevenueIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/platform_revenue/{platform_revenue_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformPlatformRevenueGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/platform_revenue";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformPlatformRevenuePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/platform_revenue";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralReferralIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral/{referral_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralReferralIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral/{referral_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralReferralIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral/{referral_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralRedeemPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral_redeem";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformUserPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({
      baseURL: SERVICE_BASE_URL,
      url,
      method: "PATCH",
      params: query,
      data,
      headers
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformUserUpdateProfilePATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/update_profile";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({
      baseURL: SERVICE_BASE_URL,
      url,
      method: "PATCH",
      params: query,
      data,
      headers
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformReferralPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/referral";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformWinnerWinnerIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/winner/{winner_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformWinnerWinnerIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/winner/{winner_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformWinnerWinnerIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/winner/{winner_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformWinnerGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/winner";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformWinnerPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/winner";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const feudGamingPlatformService = {
  feudGamingPlatformUploadPOST,
  feudGamingPlatformGetLoggedInUserGET,
  feudGamingPlatformGetReferralGET,
  feudGamingPlatformGetWinnerResultsGET,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdDELETE,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdGET,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdPATCH,
  feudGamingPlatformPlatformRevenueGET,
  feudGamingPlatformPlatformRevenuePOST,
  feudGamingPlatformReferralReferralIdDELETE,
  feudGamingPlatformReferralReferralIdGET,
  feudGamingPlatformReferralReferralIdPATCH,
  feudGamingPlatformUserPATCH,
  feudGamingPlatformUserUpdateProfilePATCH,
  feudGamingPlatformReferralRedeemPOST,
  feudGamingPlatformReferralGET,
  feudGamingPlatformReferralPOST,
  feudGamingPlatformWinnerWinnerIdDELETE,
  feudGamingPlatformWinnerWinnerIdGET,
  feudGamingPlatformWinnerWinnerIdPATCH,
  feudGamingPlatformWinnerGET,
  feudGamingPlatformWinnerPOST
};

export default feudGamingPlatformService;

