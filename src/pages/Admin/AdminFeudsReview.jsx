import { useCallback, useEffect, useMemo, useState } from "react";

const adminBaseUrl =
  process.env.REACT_APP_XANO_ADMIN_MODERATION_BASE_URL ||
  process.env.REACT_APP_XANO_ADMIN_BASE_URL ||
  process.env.REACT_APP_XANO_APP_BASE_URL ||
  process.env.REACT_APP_FEUD_API_BASE_URL ||
  "";

function normalizeBase(url) {
  if (!url) return "";
  return String(url).replace(/\/$/, "");
}

function getAdminToken() {
  try {
    return localStorage.getItem("adminAuthToken");
  } catch (_) {
    return null;
  }
}

export default function AdminFeudsReview() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const base = useMemo(() => normalizeBase(adminBaseUrl), []);

  const loadFeuds = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/feuds/pending?page=1&per_page=100`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Failed to load feuds.");
      }

      const list = data?.data?.items || data?.items || [];
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || "Failed to load feuds.");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    loadFeuds();
  }, [loadFeuds]);

  const approveFeud = async (feudId) => {
    setError("");
    setSuccess("");
    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/feuds/${feudId}/approve`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.error || "Approve failed.");
      setItems((prev) => prev.filter((f) => f.feud_id !== feudId));
      setSuccess("Feud approved.");
    } catch (err) {
      setError(err?.message || "Approve failed.");
    }
  };

  const removeAndFlag = async (feudId) => {
    setError("");
    setSuccess("");
    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/feuds/${feudId}/remove_and_flag`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.error || "Remove failed.");
      setItems((prev) => prev.filter((f) => f.feud_id !== feudId));
      setSuccess("Feud removed and user flagged.");
    } catch (err) {
      setError(err?.message || "Remove failed.");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Feuds Review</h2>
        <button
          type="button"
          onClick={loadFeuds}
          className="text-xs px-3 py-1 rounded border border-gray-300"
        >
          Refresh
        </button>
      </div>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      {success && <div className="text-sm text-emerald-600 mb-3">{success}</div>}

      {loading ? (
        <div className="text-sm text-gray-600">Loading…</div>
      ) : items.length === 0 ? (
        <div className="text-sm text-gray-600">No pending feuds.</div>
      ) : (
        <div className="space-y-3">
          {items.map((feud) => (
            <div key={feud.feud_id} className="border border-gray-200 rounded-md p-3">
              <div className="text-sm font-medium text-gray-900">{feud.title}</div>
              <div className="text-xs text-gray-600 mt-1">Seller User ID: {feud.seller_user_id}</div>
              <div className="text-xs mt-1">
                <a
                  href={feud.public_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 underline"
                >
                  {feud.public_url}
                </a>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => approveFeud(feud.feud_id)}
                  className="text-xs px-3 py-1 rounded border border-gray-300"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => removeAndFlag(feud.feud_id)}
                  className="text-xs px-3 py-1 rounded border border-gray-300"
                >
                  Delete & Flag User
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

