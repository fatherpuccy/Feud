import apiClient from "./apiClient";

import { handleApiError } from "./errors";

export const SERVICE_BASE_URL =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_XANO_APP_BASE_URL) ||
  "https://xjis-hj9i-gafl.n7e.xano.io/api:8plt-Tpu";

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

export async function feudGamingPlatformFeudFeudIdPlayerGooglePOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/player/google";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Xano validates a stored image by its file name, so the server names the file
// with the extension we send for its type.
const PROFILE_PICTURE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Uploads the player's profile picture as multipart. Resolves to
// `{ success, profile_picture }`, where profile_picture is the Xano image object.
export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdProfilePicturePOST({ feudId, playerId, playerToken, file } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/player/${encodeURIComponent(playerId ?? "")}/profile_picture`;
  const form = new FormData();
  form.append("player_token", String(playerToken || ""));
  form.append("extension", PROFILE_PICTURE_EXTENSIONS[file?.type] || "");
  form.append("profile_picture", file);
  try {
    // No automatic retries: a rejected upload fails the same way every time,
    // and each attempt counts against the player's hourly upload limit.
    const res = await apiClient.request({
      baseURL: SERVICE_BASE_URL,
      url,
      method: "POST",
      data: form,
      "axios-retry": { retries: 0 },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Files a bug report from the footer's "Report a bug" dialog. Public. The page
// URL, browser and window size are attached so the team can reproduce it.
// `website` is the form's hidden honeypot and must stay empty.
export async function bugReportSubmit({ description, contactEmail, website } = {}) {
  const data = {
    description,
    contact_email: contactEmail || undefined,
    website: website || undefined,
  };
  if (typeof window !== "undefined") {
    data.page_url = window.location.href;
    data.viewport = `${window.innerWidth}x${window.innerHeight}`;
  }
  if (typeof navigator !== "undefined") data.user_agent = navigator.userAgent;
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url: "/bug_report", method: "POST", data });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Every registered (not disqualified) player in a feud, alphabetically:
// `[{ id, username, profile_picture }]`. Feeds the referral-code suggestions.
export async function feudGamingPlatformFeudFeudIdPlayerDirectoryGET({ feudId } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/player_directory`;
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET" });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Whether a referral code (a player's username) belongs to a player in this feud.
// Resolves to `{ valid }`.
export async function feudGamingPlatformFeudFeudIdCheckReferralCodePOST({ feudId, code } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/check_referral_code`;
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", data: { code } });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Emails a 6-digit code to someone signing up for this feud. Throws with the
// server's message for a throwaway inbox, an email already registered here, or
// too many requests. Resolves to `{ sent, expires_in_seconds }`.
export async function feudGamingPlatformFeudFeudIdEmailSendCodePOST({ feudId, email } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/email/send_code`;
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", data: { email } });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Checks the emailed code. Resolves to `{ verified, verification_token }`; the
// token goes to register_player as `email_verification_token`.
export async function feudGamingPlatformFeudFeudIdEmailVerifyCodePOST({ feudId, email, code } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/email/verify_code`;
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", data: { email, code } });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// Today's exchange rates from 1 USD, for showing boost prices in a visitor's own
// currency (display only). Resolves to `{ base, date, rates }`, `rates` keyed
// by lowercase currency code; `rates` is null when none are available yet.
export async function feudGamingPlatformFxUsdRatesGET() {
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url: "/fx/usd_rates", method: "GET" });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

// A registered player rates the feud's game 1–5 stars (rating again replaces it).
// Resolves to `{ stars, rating_avg, rating_count }` for the game.
export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdRateGamePOST({ feudId, playerId, playerToken, stars } = {}) {
  const url = `/feud/${encodeURIComponent(feudId ?? "")}/player/${encodeURIComponent(playerId ?? "")}/rate_game`;
  try {
    const res = await apiClient.request({
      baseURL: SERVICE_BASE_URL,
      url,
      method: "POST",
      data: { player_token: playerToken || "", stars },
    });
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

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptStartPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}/attempt_start";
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

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}/comments";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdPlayerPlayerIdVerifySessionPOST(options = {}) {
  const { pathParams = {}, data, headers } = options;
  let url = "/feud/{feud_id}/player/{player_id}/verify_session";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/comments/{comment_id}/reply";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudIdCommentsCommentIdFollowupPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_id}/comments/{comment_id}/followup";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformFeudFeudRefCommentsGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/{feud_ref}/comments";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function feudGamingPlatformHostCommentNotificationsGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/host/comment_notifications";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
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

export async function feudGamingPlatformFeudPlayerResetPasswordPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/feud/player/reset_password";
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
  feudGamingPlatformFeudFeudIdAttemptPOST,
  feudGamingPlatformFeudFeudIdCancelPOST,
  feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST,
  feudGamingPlatformFeudFeudIdCommentsCommentIdFollowupPOST,
  feudGamingPlatformFeudFeudIdConfirmReceiptPOST,
  feudGamingPlatformFeudFeudIdDisputePOST,
  feudGamingPlatformFeudFeudIdJoinPOST,
  feudGamingPlatformFeudFeudIdLeaderboardGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST,
  feudGamingPlatformFeudFeudIdResolveWinnerPOST,
  feudGamingPlatformFeudFeudIdGET,
  feudGamingPlatformFeudFeudIdPATCH,
  feudGamingPlatformFeudFeudRefCommentsGET,
  feudGamingPlatformFeudGET,
  feudGamingPlatformFeudPOST,
  feudGamingPlatformGameLibraryGameIdGET,
  feudGamingPlatformGameLibraryGET,
  feudGamingPlatformGetLoggedInUserGET,
  feudGamingPlatformGetWinnerResultsGET,
  feudGamingPlatformHostCommentNotificationsGET,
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
  feudGamingPlatformWinnerWinnerIdDELETE,
  feudGamingPlatformWinnerWinnerIdGET,
  feudGamingPlatformWinnerWinnerIdPATCH,
  feudGamingPlatformWinnerGET,
  feudGamingPlatformWinnerPOST,
};

export default feudGamingPlatformService;
