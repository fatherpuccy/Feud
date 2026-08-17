export function handleApiError(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  const message = (data && (data.message || data.error || data.detail)) || error?.message || "Request failed";

  const wrapped = new Error(String(message));
  wrapped.status = status;
  wrapped.data = data;
  // apiClient's response interceptor marks a real network/CORS failure (no
  // response at all) with this flag and a friendly, endpoint-URL-free
  // message — carry it through so callers can still tell "connection
  // problem" apart from "the server rejected this" after re-wrapping here.
  wrapped.isNetworkError = Boolean(error?.isNetworkError);
  console.error("API Error:", { status, message, data, isNetworkError: wrapped.isNetworkError });
  throw wrapped;
}
