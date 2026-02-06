import { useCallback, useEffect, useMemo, useState } from "react";

const adminBaseUrl =
  process.env.REACT_APP_XANO_ADMIN_DISPUTE_BASE_URL ||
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

export default function AdminDisputes() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState({});

  const base = useMemo(() => normalizeBase(adminBaseUrl), []);

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Failed to load disputes.");
      }

      const list = data?.items || data?.data?.items || [];
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || "Failed to load disputes.");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  const updateItemStatus = (disputeId, status) => {
    setItems((prev) =>
      prev.map((item) => {
        if ((item?.dispute?.id || item?.id) !== disputeId) return item;
        const dispute = item.dispute ? { ...item.dispute, status } : { status };
        return { ...item, dispute };
      })
    );
  };

  const releasePayout = async (disputeId) => {
    setError("");
    setSuccess("");
    setActionLoading((prev) => ({ ...prev, [disputeId]: true }));

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes/${disputeId}/release_payout`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.error || "Release payout failed.");
      updateItemStatus(disputeId, "resolved_release");
      setSuccess("Payout released.");
    } catch (err) {
      setError(err?.message || "Release payout failed.");
    } finally {
      setActionLoading((prev) => ({ ...prev, [disputeId]: false }));
    }
  };

  const refundPlayers = async (disputeId) => {
    setError("");
    setSuccess("");
    setActionLoading((prev) => ({ ...prev, [disputeId]: true }));

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes/${disputeId}/refund_players`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.error || "Refund failed.");
      updateItemStatus(disputeId, "resolved_refund");
      setSuccess("Players refunded.");
    } catch (err) {
      setError(err?.message || "Refund failed.");
    } finally {
      setActionLoading((prev) => ({ ...prev, [disputeId]: false }));
    }
  };

  const isResolved = (item) => {
    const status = item?.dispute?.status || item?.status || "";
    return status === "resolved_release" || status === "resolved_refund";
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Disputes</h2>
        <button
          type="button"
          onClick={loadDisputes}
          className="text-xs px-3 py-1 rounded border border-gray-300"
        >
          Refresh
        </button>
      </div>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      {success && <div className="text-sm text-emerald-600 mb-3">{success}</div>}

      {loading ? (
        <div className="text-sm text-gray-600">LoadingÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦</div>
      ) : items.length === 0 ? (
        <div className="text-sm text-gray-600">No disputes.</div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const dispute = item.dispute || item;
            const feud = item.feud || {};
            const seller = item.seller || {};
            const winner = item.winner || {};
            const resolved = isResolved(item);
            const busy = actionLoading[dispute.id];

            return (
              <div key={dispute.id} className="border border-gray-200 rounded-md p-3">
                <div className="text-sm font-medium text-gray-900">{feud.title || "(Untitled Feud)"}</div>
                <div className="text-xs text-gray-600 mt-1">Dispute Nature: {dispute.dispute_nature || "-"}</div>
                <div className="text-xs text-gray-600 mt-1">Description: {dispute.description || "-"}</div>

                <div className="mt-2 text-xs text-gray-700">
                  <div>Seller: {seller.email || "-"} {seller.phone ? `ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ ${seller.phone}` : ""}</div>
                  <div>Winner: {winner.email || "-"} {winner.phone ? `ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¢ ${winner.phone}` : ""}</div>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => releasePayout(dispute.id)}
                    className="text-xs px-3 py-1 rounded border border-gray-300"
                    disabled={resolved || busy}
                  >
                    Release payout
                  </button>
                  <button
                    type="button"
                    onClick={() => refundPlayers(dispute.id)}
                    className="text-xs px-3 py-1 rounded border border-gray-300"
                    disabled={resolved || busy}
                  >
                    Refund players
                  </button>
                </div>

                {resolved && (
                  <div className="mt-2 text-xs text-emerald-600">Resolved: {dispute.status}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

