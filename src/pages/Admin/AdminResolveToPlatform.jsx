import { useCallback, useEffect, useMemo, useState } from "react";
import resolveImageUrl from "../../lib/resolveImageUrl";
import { formatMoney } from "../../lib/money";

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

function normalizeSpecifics(value) {
  if (Array.isArray(value)) {
    return value
      .map((row) => {
        if (!row || typeof row !== "object") return null;
        const label = String(row.label ?? row.name ?? "").trim();
        const val = String(row.value ?? row.val ?? "").trim();
        if (!label && !val) return null;
        return { label, value: val };
      })
      .filter(Boolean);
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([k, v]) => ({ label: String(k ?? "").trim(), value: String(v ?? "").trim() }))
      .filter((row) => row.label || row.value);
  }

  return [];
}

export default function AdminResolveToPlatform() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [actionLoading, setActionLoading] = useState({});

  const base = useMemo(() => normalizeBase(adminBaseUrl), []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes?status=platform_takeover_pending&page=1&per_page=100`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          Accept: "application/json",
        },
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Failed to load platform queue.");
      }

      const list = data?.items || data?.data?.items || [];
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.message || "Failed to load platform queue.");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const markResolved = async (disputeId) => {
    const confirmed = window.confirm(
      "Mark this platform dispute as resolved after sending the item to the winner?"
    );
    if (!confirmed) return;

    setError("");
    setSuccess("");
    setActionLoading((prev) => ({ ...prev, [disputeId]: true }));

    try {
      const token = getAdminToken();
      const res = await fetch(`${base}/admin/disputes/${disputeId}/resolve_platform`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || "Failed to mark dispute as resolved.");
      }

      setItems((prev) => prev.filter((item) => (item?.dispute?.id || item?.id) !== disputeId));
      setSuccess("Dispute marked as resolved.");
    } catch (err) {
      setError(err?.message || "Failed to mark dispute as resolved.");
    } finally {
      setActionLoading((prev) => ({ ...prev, [disputeId]: false }));
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-gray-900">Resolve to platform</h2>
        <button
          type="button"
          onClick={loadQueue}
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
        <div className="text-sm text-gray-600">No platform disputes pending fulfillment.</div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const dispute = item.dispute || item;
            const feud = item.feud || {};
            const specifics = normalizeSpecifics(feud.item_specifics);
            const imageUrl = resolveImageUrl(feud.item_media) || resolveImageUrl(dispute.item_picture);
            const disputeId = dispute.id;
            const busy = actionLoading[disputeId];
            const totalFund = formatMoney(
              Number(feud.total_fund ?? 0) || 0,
              feud.total_fund_currency || "usd"
            );

            return (
              <div key={disputeId} className="border border-gray-200 rounded-md p-4">
                <div className="flex gap-4">
                  <div className="w-28 h-28 rounded border border-gray-200 overflow-hidden bg-gray-50 flex-shrink-0">
                    {imageUrl ? (
                      <img src={imageUrl} alt={feud.title || "Feud item"} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="text-sm font-semibold text-gray-900">
                      {feud.title || "(Untitled Feud)"}
                    </div>
                    <div className="mt-1 text-xs text-gray-700">
                      Total fund: <span className="font-semibold">{totalFund}</span>
                    </div>
                    <div className="mt-2 text-xs text-gray-700 whitespace-pre-wrap">
                      {feud.description || "-"}
                    </div>

                    <div className="mt-3">
                      <div className="text-xs font-semibold text-gray-900">Item specifics</div>
                      {specifics.length === 0 ? (
                        <div className="text-xs text-gray-600 mt-1">No specifics provided.</div>
                      ) : (
                        <div className="mt-1 grid gap-1">
                          {specifics.map((row, idx) => (
                            <div key={`${disputeId}-spec-${idx}`} className="text-xs text-gray-700">
                              <span className="font-medium text-gray-900">{row.label || "Detail"}:</span>{" "}
                              <span>{row.value || "-"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => markResolved(disputeId)}
                        disabled={busy}
                        className="text-xs px-3 py-1 rounded border border-gray-300 disabled:opacity-60"
                      >
                        {busy ? "Resolving..." : "Resolve"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
