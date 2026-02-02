import apiClient from "./apiClient";

import { SERVICE_BASE_URL } from "./feudgamingplatformService";

// Use dedicated Orders base if provided, fall back to main service base.
export const ORDERS_BASE_URL =
  process.env.REACT_APP_XANO_ORDERS_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  SERVICE_BASE_URL;

export async function ordersSubmitTrackingPOST(orderId, data = {}, options = {}) {
  const { query = {}, headers = {} } = options;
  const url = `/orders/${encodeURIComponent(orderId)}/submit_tracking`;
  const res = await apiClient.request({ baseURL: ORDERS_BASE_URL, url, method: "POST", params: query, data, headers });
  return res.data;
}

export async function ordersCreateFromFeudEndPOST(data = {}, options = {}) {
  const { query = {}, headers = {} } = options;
  const url = "/orders/create_from_feud_end";
  const res = await apiClient.request({ baseURL: ORDERS_BASE_URL, url, method: "POST", params: query, data, headers });
  return res.data;
}

export async function ordersConfirmReceiptGET(options = {}) {
  const { query = {}, headers = {} } = options; // expects { token }
  const url = "/confirm-receipt";
  const res = await apiClient.request({ baseURL: ORDERS_BASE_URL, url, method: "GET", params: query, headers });
  return res.data;
}

export async function ordersConfirmReceiptPOST(payload = {}) {
  const url = "/confirm-receipt";
  const res = await apiClient.request({
    baseURL: ORDERS_BASE_URL,
    url,
    method: "POST",
    data: payload,
  });
  return res.data;
}

export async function ordersOpenDisputePOST(data = {}, options = {}) {
  const { query = {}, headers = {} } = options; // expects { token? or order_id?, winner_feud_player_id, description, dispute_nature?, item_picture? }
  const file = data.item_picture;
  const isFile =
    (typeof File !== "undefined" && file instanceof File) ||
    (typeof Blob !== "undefined" && file instanceof Blob);
  const url = "/open-dispute";

  if (isFile) {
    const formData = new FormData();
    formData.append("item_picture", file, file.name || "item_picture");
    if (data.description != null) formData.append("description", data.description);
    if (data.dispute_nature != null) formData.append("dispute_nature", data.dispute_nature);
    if (data.winner_feud_player_id != null) formData.append("winner_feud_player_id", data.winner_feud_player_id);
    if (data.token != null) formData.append("token", data.token);
    if (data.order_id != null) formData.append("order_id", data.order_id);

    const requestHeaders = { ...headers };
    if (requestHeaders["Content-Type"]) delete requestHeaders["Content-Type"];
    if (requestHeaders["content-type"]) delete requestHeaders["content-type"];
    const res = await apiClient.request({
      baseURL: ORDERS_BASE_URL,
      url,
      method: "POST",
      params: query,
      data: formData,
      headers: requestHeaders,
    });
    return res.data;
  }

  const payload = { ...data };
  if (payload.item_picture && !payload.item_picture.path) {
    delete payload.item_picture;
  }
  const res = await apiClient.request({
    baseURL: ORDERS_BASE_URL,
    url,
    method: "POST",
    params: query,
    data: payload,
    headers,
  });
  return res.data;
}

const ordersService = {
  ordersSubmitTrackingPOST,
  ordersCreateFromFeudEndPOST,
  ordersConfirmReceiptGET,
  ordersConfirmReceiptPOST,
  ordersOpenDisputePOST,
};

export default ordersService;
