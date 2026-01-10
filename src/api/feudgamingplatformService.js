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

export async function feudGamingPlatformAutoCloseGamesPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/auto_close_games";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformAutoSelectWinnersGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/auto_select_winners";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformCheckGameStatusGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/check_game_status";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameGameIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game/{game_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameGameIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game/{game_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameGameIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game/{game_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassGamePassIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass/{game_pass_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassGamePassIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass/{game_pass_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassGamePassIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass/{game_pass_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassAccessGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass_access";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePassPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_pass";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameRoomGameRoomIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_room/{game_room_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameRoomGameRoomIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_room/{game_room_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameRoomGameRoomIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_room/{game_room_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameRoomGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_room";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameRoomPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_room";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGamePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGameResultGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/game_result";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformGetActiveGamesGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/get_active_games";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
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

export async function feudGamingPlatformGetUpcomingGamesGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/get_upcoming_games";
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

export async function feudGamingPlatformGrantRetryAccessPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/grant_retry_access";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformJoinGamePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/join_game";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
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

export async function feudGamingPlatformRetryGrantsRetryGrantsIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/retry_grants/{retry_grants_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformRetryGrantsRetryGrantsIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/retry_grants/{retry_grants_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformRetryGrantsRetryGrantsIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/retry_grants/{retry_grants_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformRetryGrantsGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/retry_grants";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformRetryGrantsPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/retry_grants";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformSubmitGameScorePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/submit_game_score";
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
  feudGamingPlatformAutoCloseGamesPATCH,
  feudGamingPlatformAutoSelectWinnersGET,
  feudGamingPlatformCheckGameStatusGET,
  feudGamingPlatformGameGameIdDELETE,
  feudGamingPlatformGameGameIdGET,
  feudGamingPlatformGameGameIdPATCH,
  feudGamingPlatformGamePassGamePassIdDELETE,
  feudGamingPlatformGamePassGamePassIdGET,
  feudGamingPlatformGamePassGamePassIdPATCH,
  feudGamingPlatformGamePassAccessGET,
  feudGamingPlatformGamePassGET,
  feudGamingPlatformGamePassPOST,
  feudGamingPlatformGameRoomGameRoomIdDELETE,
  feudGamingPlatformGameRoomGameRoomIdGET,
  feudGamingPlatformGameRoomGameRoomIdPATCH,
  feudGamingPlatformGameRoomGET,
  feudGamingPlatformGameRoomPOST,
  feudGamingPlatformGameGET,
  feudGamingPlatformGamePOST,
  feudGamingPlatformGameResultGET,
  feudGamingPlatformGetActiveGamesGET,
  feudGamingPlatformGetLoggedInUserGET,
  feudGamingPlatformGetReferralGET,
  feudGamingPlatformGetUpcomingGamesGET,
  feudGamingPlatformGetWinnerResultsGET,
  feudGamingPlatformGrantRetryAccessPOST,
  feudGamingPlatformJoinGamePOST,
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
  feudGamingPlatformRetryGrantsRetryGrantsIdDELETE,
  feudGamingPlatformRetryGrantsRetryGrantsIdGET,
  feudGamingPlatformRetryGrantsRetryGrantsIdPATCH,
  feudGamingPlatformRetryGrantsGET,
  feudGamingPlatformRetryGrantsPOST,
  feudGamingPlatformSubmitGameScorePOST,
  feudGamingPlatformWinnerWinnerIdDELETE,
  feudGamingPlatformWinnerWinnerIdGET,
  feudGamingPlatformWinnerWinnerIdPATCH,
  feudGamingPlatformWinnerGET,
  feudGamingPlatformWinnerPOST
};

export default feudGamingPlatformService;

