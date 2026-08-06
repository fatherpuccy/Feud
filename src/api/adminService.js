// Admin Moderation calls made outside the /admin panel — the Ask the Host
// answer box on public feud pages. These cannot go through apiClient: it
// injects the seller's user token, and admin endpoints authenticate against
// the separate feud_admin table.
const ADMIN_BASE_URL =
  process.env.REACT_APP_XANO_ADMIN_MODERATION_BASE_URL ||
  process.env.REACT_APP_XANO_ADMIN_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  "";

function normalizeBase(url) {
  return String(url || "").replace(/\/$/, "");
}

export function getAdminToken() {
  try {
    return localStorage.getItem("adminAuthToken");
  } catch (_) {
    return null;
  }
}

export function hasAdminSession() {
  return Boolean(getAdminToken());
}

export function clearAdminToken() {
  try {
    localStorage.removeItem("adminAuthToken");
  } catch (_) {}
}

/**
 * Post the official platform answer on an Ask the Host question, on any feud.
 * The token is only a hint that a panel session exists — the server is what
 * actually decides, so a forged localStorage key buys nothing.
 */
export async function adminReplyToComment({ commentId, message } = {}) {
  const token = getAdminToken();
  if (!token) throw new Error("Not signed in as an admin.");

  const res = await fetch(
    `${normalizeBase(ADMIN_BASE_URL)}/admin/comments/${encodeURIComponent(commentId)}/reply`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ message }),
    }
  );

  const data = await res.json().catch(() => ({}));

  if (res.status === 401 || res.status === 403) {
    clearAdminToken();
    throw new Error("Your admin session has expired. Sign in again at /admin.");
  }

  if (!res.ok) {
    throw new Error(data?.message || data?.error || "Unable to post the reply.");
  }

  return data?.data?.comment || data;
}
