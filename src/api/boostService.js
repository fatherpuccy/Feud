import apiClient from "./apiClient";

import { handleApiError } from "./errors";

// Gameplay endpoints (balance / activate / leaderboard flags) live in the Feud
// Gaming Platform group; money-in endpoints live in the Payment group.
const PLATFORM_BASE_URL =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_XANO_APP_BASE_URL) ||
  "https://xjis-hj9i-gafl.n7e.xano.io/api:8plt-Tpu";

const PAYMENTS_BASE_URL =
  (typeof process !== "undefined" && process.env && process.env.REACT_APP_XANO_PAYMENTS_BASE_URL) ||
  "https://xjis-hj9i-gafl.n7e.xano.io/api:EJJ0vu-B";

/**
 * How many boosts this player is holding, plus the server's current price and
 * effect duration. The duration is deliberately server-owned so the client
 * never gets to decide how long a boost lasts.
 */
export async function boostGetBalance({ feudId, playerId, playerToken } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/balance`,
      method: "POST",
      data: { player_token: playerToken },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Spend one boost. The server debits the wallet before responding, so a
 * successful return is the only proof the effect may be applied to the game.
 */
export async function boostActivate({ feudId, playerId, playerToken, attemptNonce, gameSlug } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/activate`,
      method: "POST",
      data: {
        player_token: playerToken,
        attempt_nonce: attemptNonce || null,
        game_slug: gameSlug || null,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Player ids whose leaderboard best time was set on a boosted run. Public, and
 * computed entirely server-side — see apis/.../405_feud_feud_ref_boost_flags_GET.xs
 */
export async function boostGetLeaderboardFlags(feudRef) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudRef)}/boost_flags`,
      method: "GET",
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Open a Stripe Checkout Session for boosts. Returns a hosted checkout URL to
 * redirect to. Price and currency come from the server, not from here.
 */
export async function boostCreateCheckout({ feudId, playerId, playerToken, quantity = 1, returnPath } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/checkout",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        quantity,
        return_path: returnPath || null,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Settle a checkout session as soon as the player lands back on the feud page,
 * so boosts appear immediately instead of waiting on webhook delivery. The
 * webhook remains the authoritative fallback; both re-verify with Stripe and
 * only one of them can credit.
 */
export async function boostConfirmCheckout({ feudId, playerId, playerToken, sessionId } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/confirm",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        session_id: sessionId,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const boostService = {
  boostGetBalance,
  boostActivate,
  boostGetLeaderboardFlags,
  boostCreateCheckout,
  boostConfirmCheckout,
};

export default boostService;
