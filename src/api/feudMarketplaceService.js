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

export async function feudGetById(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}`,
    method: "GET",
  });
  return res.data;
}

export async function feudGetLeaderboard(feudId, params = {}) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/leaderboard`,
    method: "GET",
    params,
  });
  return res.data;
}

export async function feudGetWinnerResults(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: "/get_winner_results",
    method: "GET",
    params: { feud_id: feudId },
  });
  return res.data;
}

export async function feudTrackVisit(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/visit`,
    method: "POST",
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

export async function feudSendMessage(feudId, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/message`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudSubmitAttempt(feudId, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/attempt`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudValidateReferral(feudId, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/validate_referral`,
    method: "POST",
    data,
  });
  return res.data;
}

export async function feudJoin(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/join`,
    method: "POST",
  });
  return res.data;
}

export async function feudConfirmReceipt(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/confirm_receipt`,
    method: "POST",
  });
  return res.data;
}

export async function feudOpenDispute(feudId, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/dispute`,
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

export async function feudCancel(feudId) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}/cancel`,
    method: "POST",
  });
  return res.data;
}

export async function feudUpdate(feudId, data) {
  const res = await apiClient.request({
    baseURL: BASE_URL,
    url: `/feud/${encodeURIComponent(feudId)}`,
    method: "PATCH",
    data,
  });
  return res.data;
}
