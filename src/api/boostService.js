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
 * The boosts this feud's game offers, each with the player's own balance,
 * price and effect duration. Everything is server-owned — the client never
 * gets to decide what a boost costs or how long it lasts.
 *
 * Returns `{ boost_enabled, boosts: [...], combo, unlimited_pass, unlimited }`
 * — the per-boost packs, the combo, and the unlimited pass, plus whether this
 * player currently holds a live one. Each boost's `balance` stays the literal
 * wallet figure even under a live pass; `unlimited.active` is the flag to
 * render against.
 *
 * Players use two boosts at a time: their picks, or the game's two free
 * defaults until they pick. `includeAll` lists every boost the game offers,
 * with `in_loadout` marking those two; without it only the two come back.
 * `loadout` is the two keys, and the combo is named for and credits them.
 */
export async function boostGetBalance({ feudId, playerId, playerToken, includeAll = false } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/balance`,
      method: "POST",
      data: { player_token: playerToken, include_all: includeAll },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Save the two boosts the player picked in "Browse more boosts". Only those
 * two can be fired in their attempts. A boost picked for the first time gets
 * its 2 free 72 hours later.
 */
export async function boostSetLoadout({ feudId, playerId, playerToken, boostKeys } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/loadout`,
      method: "POST",
      data: { player_token: playerToken, boost_keys: boostKeys },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Spend one boost of the given type. The server debits the wallet before
 * responding, so a successful return is the only proof the effect may be
 * applied to the game.
 */
export async function boostActivate({ feudId, playerId, playerToken, boostKey, attemptNonce, gameSlug } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/activate`,
      method: "POST",
      data: {
        player_token: playerToken,
        boost_key: boostKey,
        attempt_nonce: attemptNonce || null,
        game_slug: gameSlug || null,
      },
      // Mid-run, a boost that lands late is worse than one that fails fast:
      // no silent retries, and give up after 8s instead of the default 20s.
      timeout: 8000,
      "axios-retry": { retries: 0 },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Keep-warm ping for the activate endpoint during a run. An endpoint left idle
 * for a minute or two takes about a second longer to answer, and a boost tap
 * is often the first request in a while; pinging every ~25s keeps the tap
 * fast. Spends nothing; failures are ignored.
 */
export async function boostWarm({ feudId, playerId, playerToken } = {}) {
  try {
    await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}/boost/activate`,
      method: "POST",
      data: { player_token: playerToken || "warm", boost_key: "warm", warm: true },
      timeout: 5000,
      "axios-retry": { retries: 0 },
    });
  } catch (_) {
    // A missed ping only means the next tap may be a little slower.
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
 * Open a Stripe Checkout Session for one kind of boost. Boosts sell in fixed
 * bundles, so `bundles` is how many packs to buy, not how many boosts. Bundle
 * size, price and currency all come from the server, not from here.
 */
export async function boostCreateCheckout({ feudId, playerId, playerToken, boostKey, bundles = 1, returnPath } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/checkout",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        boost_key: boostKey,
        bundles,
        return_path: returnPath || null,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Open a Stripe Checkout Session for the game's Boost Combo: one flat price
 * that credits some quantity of every currently-enabled boost the game
 * offers. No boostKey/bundles — a combo purchase is always exactly one unit
 * of the game's one combo, priced and sized entirely by the server.
 */
export async function boostCreateComboCheckout({ feudId, playerId, playerToken, returnPath } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/combo/checkout",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        return_path: returnPath || null,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Open a Stripe Checkout Session for the game's Unlimited Boost Pass: one
 * flat price that lifts the balance cap on every boost the game offers, for a
 * fixed window of hours. Like the combo there is no boostKey/bundles — always
 * exactly one unit of the game's one pass, priced and timed by the server.
 *
 * The pass lifts the cap only. One boost of each kind per attempt still
 * applies, and the server enforces it identically either way.
 */
// `passId` picks which of the game's passes to buy (the timed one or the one
// that lasts until the feud ends); without it the server sells the timed pass.
export async function boostCreateUnlimitedCheckout({ feudId, playerId, playerToken, returnPath, passId } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/unlimited/checkout",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        return_path: returnPath || null,
        ...(passId ? { pass_id: passId } : {}),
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

/**
 * Start a Stripe Checkout to top up the player's prepaid Boost balance
 * (docs/boost_balance_spec.md). `amountCents` is whole dollars from $5 to
 * $200; the server re-checks it. The balance belongs to the player's email
 * and works in every feud.
 */
export async function boostTopupCheckout({ feudId, playerId, playerToken, amountCents, returnPath } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/topup/checkout",
      method: "POST",
      data: {
        feud_id: feudId,
        player_id: playerId,
        player_token: playerToken,
        amount_cents: amountCents,
        return_path: returnPath || null,
      },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

/**
 * Settle a top-up as soon as the player lands back from Checkout
 * (?topup_session=...). The webhook settles it too; only one credit lands.
 * Returns `{ settled, amount_cents, balance }`.
 */
export async function boostTopupConfirm({ feudId, playerId, playerToken, sessionId } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PAYMENTS_BASE_URL,
      url: "/payment/boost/topup/confirm",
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

/**
 * Prove a Boost balance belongs to this player: the password of their player
 * account in the feud where they topped up. Returns `{ linked, balance }`.
 */
export async function boostBalanceLink({ feudId, playerId, playerToken, password } = {}) {
  try {
    const res = await apiClient.request({
      baseURL: PLATFORM_BASE_URL,
      url: `/feud/${feudId}/player/${playerId}/boost/balance_link`,
      method: "POST",
      data: { player_token: playerToken, password },
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const boostService = {
  boostTopupCheckout,
  boostTopupConfirm,
  boostBalanceLink,
  boostGetBalance,
  boostSetLoadout,
  boostActivate,
  boostWarm,
  boostGetLeaderboardFlags,
  boostCreateCheckout,
  boostCreateComboCheckout,
  boostCreateUnlimitedCheckout,
  boostConfirmCheckout,
};

export default boostService;
