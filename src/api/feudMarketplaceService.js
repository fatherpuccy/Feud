import apiClient, { ordersApi } from "./apiClient";

import { SERVICE_BASE_URL } from "./feudgamingplatformService";

const BASE_URL = SERVICE_BASE_URL;
const ORDERS_BASE_URL = process.env.REACT_APP_XANO_ORDERS_BASE_URL || BASE_URL;

export async function feudGetList(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud",
    method: "GET",
    params,
  });
  return res.data;
}

// Fetch by database id (numeric) using dedicated id route
export async function feudGetById(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/id/${encodeURIComponent(feudId)}`,
    method: "GET",
  });
  return res.data;
}

// Fetch by reference (slug or id-as-string) using public ref route
export async function feudGetByRef(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}`,
    method: "GET",
  });
  return res.data;
}

export async function feudGetLeaderboard(feudRef, params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/leaderboard`,
    method: "GET",
    params,
  });
  return res.data;
}

// Record a public FeudPublic page view (impression). Fire-and-forget on the client.
export async function feudTrackImpression(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/impression`,
    method: "POST",
  });
  return res.data;
}

// Lightweight per-feud stats (players, attempts, impressions) for the host dashboard.
export async function feudGetStats(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/stats`,
    method: "GET",
  });
  return res.data;
}

// Hosts the logged-in host referred, with the referrer's 5% of each one's first revenue feud.
export async function hostReferralsGet() {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/host_referrals",
    method: "GET",
  });
  return res.data;
}

export async function feudGetTopPlayers(feudRef, params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/top_players`,
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudResolveWinner(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/resolve_winner`,
    method: "POST",
  });
  return res.data;
}

export async function feudGetMyWinners() {
  // Backend paginates internally; avoid sending page/per_page to prevent numeric casting issues.
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud/my_winners",
    method: "GET",
  });
  return res.data;
}

// Fetch completed/disputed feuds for the creator with their winner attached
export async function feudGetMyCompletedWinners() {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud/my_completed_winners",
    method: "GET",
  });
  return res.data;
}

// Fetch all winner rows (used client-side to join by feud/player)
export async function feudGetWinnerList() {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/winner",
    method: "GET",
  });
  return res.data;
}

export async function feudGetPlayer(feudId, playerId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/player/${encodeURIComponent(playerId)}`,
    method: "GET",
  });
  return res.data;
}

export async function feudSendMessage(feudRef, data) {
  throw new Error("feudSendMessage is not available: backend route /feud/{feud_ref}/message does not exist.");
}

export async function feudSubmitAttempt(feudRef, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/attempt`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudMarketplaceGet(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feuds/marketplace",
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudMarketplaceGetSections(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feuds/marketplace/sections",
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudJoin(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/join`,
    method: "POST",
  });
  return res.data;
}

export async function feudConfirmReceipt(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/confirm_receipt`,
    method: "POST",
  });
  return res.data;
}

export async function feudOpenDispute(feudRef, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/dispute`,
    method: "POST",
    data,
  });
  return res.data;
}

// --- Orders ---
export async function orderCreateFromFeudEnd(feudId) {
  const res = await ordersApi.request({
    baseURL: ORDERS_BASE_URL,
    url: "/orders/create_from_feud_end",
    method: "POST",
    data: { feud_id: feudId },
  });
  return res.data;
}

export async function orderSubmitTracking(orderId, data) {
  const res = await ordersApi.request({
    baseURL: ORDERS_BASE_URL,
    url: `/orders/${encodeURIComponent(orderId)}/submit_tracking`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function orderGetByFeud(feudId) {
  const res = await ordersApi.request({
    baseURL: ORDERS_BASE_URL,
    url: "/orders/by_feud",
    method: "GET",
    params: { feud_id: feudId },
  });
  return res.data;
}

export async function gameLibraryList(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/game_library",
    method: "GET",
    params,
  });
  return res.data;
}

export async function gameLibraryGetById(gameId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/game_library/${encodeURIComponent(gameId)}`,
    method: "GET",
  });
  return res.data;
}

export async function uploadFile(file) {
  const payload = new FormData();
  payload.append("file", file);
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/upload",
    method: "POST",
    data: payload,
    params: {
      path: "uploads",
    },
  });
  return res.data;
}

export async function feudCreate(data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud",
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudCancel(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/cancel`,
    method: "POST",
  });
  return res.data;
}

export async function feudUpdate(feudRef, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}`,
    method: "PATCH",
    data,
  });
  return res.data;
}

export async function feudDelete(feudRef) {
  const id = Number(feudRef);
  if (!Number.isFinite(id)) {
    throw new Error("feudDelete expects a numeric feud id (backend only supports id).");
  }

  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${id}`,
    method: "DELETE",
  });
  return res.data;
}
