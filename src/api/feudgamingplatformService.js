import apiClient from "./apiClient";

import { handleApiError } from "./errors";

export const SERVICE_BASE_URL = "https://xjis-hj9i-gafl.n7e.xano.io/api:8plt-Tpu";

export async function feudGamingPlatformFeudVisitSummaryGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/visit_summary";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdAttemptPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/attempt";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdCancelPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/cancel";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdConfirmReceiptPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/confirm_receipt";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdDisputeRefundPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/dispute/refund";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdDisputeReleasePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/dispute/release";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdDisputePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/dispute";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdJoinPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/join";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdRegisterPlayerPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/register_player";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPlayerLoginPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/player/login";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdGET(options = {}) {
  const { pathParams = {}, query, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}/attempt";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST(options = {}) {
  const { pathParams = {}, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}/use_retry";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdLeaderboardGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/leaderboard";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdResolveWinnerPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/resolve_winner";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdVisitPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/visit";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const authBase = process.env.REACT_APP_XANO_AUTH_BASE_URL || process.env.REACT_APP_FEUD_API_BASE_URL || SERVICE_BASE_URL;
    const res = await apiClient.request({ baseURL: authBase, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameLibraryGameIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_library/{game_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameLibraryGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_library";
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

export async function feudGamingPlatformGetUserByIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/{user_id}";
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

export async function feudGamingPlatformPostPurchaseLogicPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/post_purchase_logic";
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

export async function feudGamingPlatformCheckUsernamePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/check_username";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformConsumeRetryPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/use_retry";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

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

export async function feudGamingPlatformUserUpdateProfilePATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/user/update_profile";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    // Debug: log payload when updating profile to help trace issues
    try {
      // Use console.debug so it's visible in browser devtools when enabled
      console.debug("feudGamingPlatformUserUpdateProfilePATCH payload:", data);
    } catch (_) {}
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    try {
      console.debug("feudGamingPlatformUserUpdateProfilePATCH response:", res?.data);
    } catch (_) {}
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
  feudGamingPlatformFeudVisitSummaryGET,
  feudGamingPlatformFeudFeudIdAttemptPOST,
  feudGamingPlatformFeudFeudIdCancelPOST,
  feudGamingPlatformFeudFeudIdConfirmReceiptPOST,
  feudGamingPlatformFeudFeudIdDisputeRefundPOST,
  feudGamingPlatformFeudFeudIdDisputeReleasePOST,
  feudGamingPlatformFeudFeudIdDisputePOST,
  feudGamingPlatformFeudFeudIdJoinPOST,
  feudGamingPlatformFeudFeudIdLeaderboardGET,
  feudGamingPlatformFeudFeudIdResolveWinnerPOST,
  feudGamingPlatformFeudFeudIdVisitPOST,
  feudGamingPlatformFeudFeudIdGET,
  feudGamingPlatformFeudFeudIdPATCH,
  feudGamingPlatformFeudGET,
  feudGamingPlatformFeudPOST,
  feudGamingPlatformGameLibraryGameIdGET,
  feudGamingPlatformGameLibraryGET,
  feudGamingPlatformGetLoggedInUserGET,
  feudGamingPlatformGetWinnerResultsGET,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdDELETE,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdGET,
  feudGamingPlatformPlatformRevenuePlatformRevenueIdPATCH,
  feudGamingPlatformPlatformRevenueGET,
  feudGamingPlatformPlatformRevenuePOST,
  feudGamingPlatformPostPurchaseLogicPOST,
  feudGamingPlatformReferralReferralIdDELETE,
  feudGamingPlatformReferralReferralIdGET,
  feudGamingPlatformReferralReferralIdPATCH,
  feudGamingPlatformReferralGET,
  feudGamingPlatformReferralPOST,
  feudGamingPlatformUploadPOST,
  feudGamingPlatformUserUpdateProfilePATCH,
  feudGamingPlatformWinnerWinnerIdDELETE,
  feudGamingPlatformWinnerWinnerIdGET,
  feudGamingPlatformWinnerWinnerIdPATCH,
  feudGamingPlatformWinnerGET,
  feudGamingPlatformWinnerPOST,
};

export default feudGamingPlatformService;
