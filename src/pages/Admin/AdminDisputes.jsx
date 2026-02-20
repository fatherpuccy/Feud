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

  const resolveDisputeToPlatform = async (disputeId) => {
    const confirmed = window.confirm(
      "Resolve this dispute by releasing 100% to platform and permanently closing the seller account?"
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setActionLoading((prev) => ({ ...prev, [disputeId]: true }));

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes/${disputeId}/release_to_platform`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Dispute resolution failed.");
      }
      updateItemStatus(disputeId, "platform_takeover_pending");
      setSuccess("Dispute moved to platform fulfillment queue. Seller account was closed.");
    } catch (err) {
      setError(err?.message || "Dispute resolution failed.");
    } finally {
      setActionLoading((prev) => ({ ...prev, [disputeId]: false }));
    }
  };

  const releasePayoutToSeller = async (disputeId) => {
    const confirmed = window.confirm(
      "Resolve this dispute by releasing payout to seller (standard 90/10 split)?"
    );
    if (!confirmed) return;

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
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Seller payout release failed.");
      }
      updateItemStatus(disputeId, "resolved_release");
      setSuccess("Dispute resolved. Payout released to seller.");
    } catch (err) {
      setError(err?.message || "Seller payout release failed.");
    } finally {
      setActionLoading((prev) => ({ ...prev, [disputeId]: false }));
    }
  };

  const isResolved = (item) => {
    const status = item?.dispute?.status || item?.status || "";
    return (
      status === "platform_takeover_pending" ||
      status === "resolved_platform_takeover" ||
      status === "resolved_release" ||
      status === "resolved_refund"
    );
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
        <div className="text-sm text-gray-600">Loading...</div>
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
                  <div>Seller: {seller.email || "-"} {seller.phone ? ` - ${seller.phone}` : ""}</div>
                  <div>Winner: {winner.email || "-"} {winner.phone ? ` - ${winner.phone}` : ""}</div>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => releasePayoutToSeller(dispute.id)}
                    className="text-xs px-3 py-1 rounded border border-gray-300"
                    disabled={resolved || busy}
                  >
                    Release payout to seller
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveDisputeToPlatform(dispute.id)}
                    className="text-xs px-3 py-1 rounded border border-red-300 text-red-700"
                    disabled={resolved || busy}
                  >
                    Resolve to platform & ban seller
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
