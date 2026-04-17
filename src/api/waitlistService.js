import apiClient from "./apiClient";
import { handleApiError } from "./errors";

const resolvedAppBase = (
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  ""
).replace(/\/$/, "");

const resolvedEmailBase = (process.env.REACT_APP_XANO_EMAIL_BASE_URL || "").replace(/\/$/, "");

export async function utilsWaitlistPOST(options = {}) {
  const { data, headers } = options;

  try {
    const baseURL = resolvedEmailBase || resolvedAppBase || undefined;
    const res = await apiClient.request({
      baseURL,
      url: "/email/waitlist",
      method: "POST",
      data,
      headers,
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}
