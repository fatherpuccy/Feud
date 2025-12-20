export function handleApiError(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  let message = (data && (data.message || data.error || data.detail)) || error?.message || "Request failed";

  if (!status && !data && /Network\/CORS error/i.test(String(message))) {
    message = `${message} (Likely blocked by browser CORS policy or incorrect baseURL).`;
  }

  const wrapped = new Error(String(message));
  wrapped.status = status;
  wrapped.data = data;
  console.error("API Error:", { status, message, data });
  throw wrapped;
}
