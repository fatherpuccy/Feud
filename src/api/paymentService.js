import apiClient from "./apiClient";
import { handleApiError } from "./errors";

export const SERVICE_BASE_URL = (process.env.REACT_APP_FEUD_API_BASE_URL || "").replace(/\/$/, "") + "/api:EJJ0vu-B";

export async function paymentFinalizeGamePrizesPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/finalize_game_prizes";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentCheckoutPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payment_checkout";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentsPaymentsIdDELETE(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payments/{payments_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "DELETE", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentsPaymentsIdGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payments/{payments_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentsPaymentsIdPATCH(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payments/{payments_id}";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "PATCH", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentsGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payments";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentPaymentsPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/payments";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentStripePaymentStatusGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/stripe/payment_status";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentStripeWebhookPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/stripe_webhook";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentStripeConnectOnboardingPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/stripe_connect_onboarding";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentStripeConnectStatusGET(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/stripe_connect_status";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "GET", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function paymentWebhookReceiverPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;
  let url = "/webhook_receiver";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));
  try {
    const res = await apiClient.request({ baseURL: SERVICE_BASE_URL, url, method: "POST", params: query, data, headers });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const paymentService = {
  paymentFinalizeGamePrizesPOST,
  paymentPaymentCheckoutPOST,
  paymentPaymentsPaymentsIdDELETE,
  paymentPaymentsPaymentsIdGET,
  paymentPaymentsPaymentsIdPATCH,
  paymentPaymentsGET,
  paymentPaymentsPOST,
  paymentStripePaymentStatusGET,
  paymentStripeWebhookPOST,
  paymentStripeConnectOnboardingPOST,
  paymentStripeConnectStatusGET,
  paymentWebhookReceiverPOST
};

export default paymentService;

