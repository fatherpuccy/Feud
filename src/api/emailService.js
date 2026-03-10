import apiClient from "./apiClient";
import { handleApiError } from "./errors";

const resolvedAppBase = (
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  ""
).replace(/\/$/, "");

const resolvedEmailBase = (process.env.REACT_APP_XANO_EMAIL_BASE_URL || "").replace(/\/$/, "");

export async function emailContactFeedbackPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/contact/feedback";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const baseURL = resolvedEmailBase || resolvedAppBase || undefined;
    const res = await apiClient.request({
      baseURL,
      url,
      method: "POST",
      params: query,
      data,
      headers,
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

export async function emailMessageFeudHostPOST(options = {}) {
  const { pathParams = {}, query, data, headers } = options;

  let url = "/message/feud_host";
  url = url.replace(/\{([^}]+)\}/g, (_, key) => encodeURIComponent(pathParams[key] ?? ""));

  try {
    const baseURL = resolvedEmailBase || resolvedAppBase || undefined;
    const res = await apiClient.request({
      baseURL,
      url,
      method: "POST",
      params: query,
      data,
      headers,
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}

const emailService = {
  emailContactFeedbackPOST,
  emailMessageFeudHostPOST,
};

export default emailService;