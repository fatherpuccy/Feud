import apiClient from "./apiClient";
import { handleApiError } from "./errors";

const resolvedBase = (
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  ""
).replace(/\/$/, "");

export async function utilsWaitlistPOST(options = {}) {
  const { data, headers } = options;

  try {
    const res = await apiClient.request({
      baseURL: resolvedBase || undefined,
      url: "/utils/waitlist",
      method: "POST",
      data,
      headers,
    });
    return res.data;
  } catch (e) {
    return handleApiError(e);
  }
}
