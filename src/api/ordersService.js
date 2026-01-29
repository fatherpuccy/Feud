import apiClient from "./apiClient";

import { SERVICE_BASE_URL } from "./feudgamingplatformService";

const BASE_URL = SERVICE_BASE_URL;

export async function ordersSubmitTrackingPOST(orderId, data = {}, options = {}) {
  const { query = {}, headers = {} } = options;
  const url = `/orders/${encodeURIComponent(orderId)}/submit_tracking`;
  const res = await apiClient.request({ baseURL: BASE_URL, url, method: "POST", params: query, data, headers });
  return res.data;
}

export async function ordersCreateFromFeudEndPOST(data = {}, options = {}) {
  const { query = {}, headers = {} } = options;
  const url = "/orders/create_from_feud_end";
  const res = await apiClient.request({ baseURL: BASE_URL, url, method: "POST", params: query, data, headers });
  return res.data;
}

export async function ordersConfirmReceiptGET(options = {}) {
  const { query = {}, headers = {} } = options; // expects { token }
  const url = "/confirm-receipt";
  const res = await apiClient.request({ baseURL: BASE_URL, url, method: "GET", params: query, headers });
  return res.data;
}

export async function ordersConfirmReceiptPOST(data = {}, options = {}) {
  const { query = {}, headers = {} } = options; // expects { token, full_name }
  const url = "/confirm-receipt";
  const res = await apiClient.request({ baseURL: BASE_URL, url, method: "POST", params: query, data, headers });
  return res.data;
}

export async function ordersOpenDisputePOST(data = {}, options = {}) {
  const { query = {}, headers = {} } = options; // expects { token? or order_id?, reason, message? }
  const url = "/open-dispute";
  const res = await apiClient.request({ baseURL: BASE_URL, url, method: "POST", params: query, data, headers });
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
