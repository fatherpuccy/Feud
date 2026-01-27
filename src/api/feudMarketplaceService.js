import apiClient from "./apiClient";
import { SERVICE_BASE_URL } from "./feudgamingplatformService";

const BASE_URL = SERVICE_BASE_URL;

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

export async function feudResolveWinner(feudRef) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/resolve_winner`,
    method: "POST",
  });
  return res.data;
}

export async function feudGetMyWinners(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud/my_winners",
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudTrackVisit(feudRef, data = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/visit`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudGetVisitSummary(params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/feud/visit_summary",
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudSendMessage(feudRef, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/message`,
    method: "POST",
    data,
  });
  return res.data;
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

export async function feudValidateReferral(feudRef, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}/validate_referral`,
    method: "POST",
    data,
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
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudRef)}`,
    method: "DELETE",
  });
  return res.data;
}
