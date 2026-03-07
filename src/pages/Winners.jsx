import { useCallback, useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import resolveImageUrl from "../lib/resolveImageUrl";
import { formatMoney } from "../lib/money";
import {
  feudGetList,
  feudUpdate,
  feudDelete,
  feudGetWinnerList,
  orderCreateFromFeudEnd,
  orderSubmitTracking,
  orderGetByFeud,
} from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";

// Fetch these statuses, but only render completed/disputed
const FETCH_STATUSES = ["completed", "disputed", "cancelled"];
const DISPLAY_STATUSES = ["completed", "disputed"];

const ORDER_STATUS_LABELS = {
  awaiting_tracking: "Awaiting tracking",
  awaiting_confirmation: "Awaiting confirmation",
  released: "Released",
  disputed: "Disputed",
};

const ORDER_STATUS_STYLES = {
  awaiting_tracking: "bg-blue-50 text-blue-700 border border-blue-100",
  awaiting_confirmation: "bg-amber-50 text-amber-700 border border-amber-100",
  released: "bg-emerald-50 text-emerald-700 border border-emerald-100",
  disputed: "bg-red-50 text-red-700 border border-red-100",
};

const getEndTimeMs = (feud) => {
  if (!feud?.end_time) return null;
  const numeric = Number(feud.end_time);
  if (!Number.isNaN(numeric) && numeric > 0) return numeric > 1e12 ? numeric : numeric * 1000;
  const parsed = new Date(feud.end_time).getTime();
  return Number.isNaN(parsed) ? null : parsed;
};

const getCreatedTimeMs = (feud) => {
  if (!feud) return 0;
  const candidates = [feud.created_at, feud.start_time, feud.updated_at, feud.published_at, feud.created];
  for (const value of candidates) {
    if (value == null) continue;
    const numeric = Number(value);
    if (!Number.isNaN(numeric) && numeric > 0) return numeric > 1e12 ? numeric : numeric * 1000;
    const parsed = new Date(value).getTime();
    if (!Number.isNaN(parsed)) return parsed;
  }
  const fallbackId = Number(feud.id);
  return Number.isNaN(fallbackId) ? 0 : fallbackId;
};

const normalizeStatus = (status) => (status || "").toLowerCase();

const getFeudPlayerCount = (feud) => {
  const candidates = [
    feud?.players_count,
    feud?.participants_count,
    feud?.player_count,
    feud?.total_players,
    feud?.registrations_count,
    feud?.entries_count,
  ];

  for (const candidate of candidates) {
    const value = Number(candidate);
    if (!Number.isNaN(value) && value >= 0) return value;
  }

  return 0;
};

const formatDuration = (ms) => {
  if (ms == null || Number.isNaN(Number(ms))) return "";
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

export default function Winners() {
  const { user } = useAuth();

  const [feuds, setFeuds] = useState([]);
  const [winnersMap, setWinnersMap] = useState({});
  const [ordersMap, setOrdersMap] = useState({});
  const [shippingModal, setShippingModal] = useState({ open: false, feud: null });
  const [shippingForm, setShippingForm] = useState({
    carrier: "",
    trackingNumber: "",
    shippingType: "domestic",
  });
  const [shippingSubmitting, setShippingSubmitting] = useState(false);
  const [shippingError, setShippingError] = useState(null);
  const [loadingFeuds, setLoadingFeuds] = useState(false);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(Date.now());

  const fetchUserFeuds = useCallback(async (statuses = []) => {
    if (!user?.id) return [];

    const perPage = 100;
    const merged = new Map();

    for (const status of statuses) {
      let page = 1;
      while (true) {
        const payload = await feudGetList({ user_id: user.id, status, page, per_page: perPage });
        const items = Array.isArray(payload) ? payload : payload?.items ?? [];

        items.forEach((item) => {
          if (item?.id == null) return;
          merged.set(String(item.id), item);
        });

        const pagination = Array.isArray(payload) ? null : payload?.pagination;
        const total = Number(pagination?.total);
        const pageSize = Number(pagination?.page_size || perPage);
        const hasMoreFromPagination = pagination
          ? Boolean(pagination?.has_more) || (Number.isFinite(total) && page * pageSize < total)
          : null;
        const hasMore = hasMoreFromPagination == null ? items.length >= perPage : hasMoreFromPagination;

        if (!hasMore || items.length === 0) break;
        page += 1;
      }
    }

    return Array.from(merged.values());
  }, [user?.id]);

  const HIDDEN_KEY = "feud_hidden_ids_v1";
  const readHiddenIds = () => {
    try {
      const raw = localStorage.getItem(HIDDEN_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return new Set();
      return new Set(arr.map((v) => String(v)));
    } catch (_) {
      return new Set();
    }
  };
  const writeHiddenIds = (set) => {
    try {
      const arr = Array.from(set);
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(arr));
    } catch (_) {
      // ignore
    }
  };
  const hideId = useCallback((id) => {
    try {
      const hid = readHiddenIds();
      hid.add(String(id));
      writeHiddenIds(hid);
    } catch (_) {}
  }, []);

  const scheduleDeleteAt = (days = 30) => {
    try {
      return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    } catch (_) {
      return null;
    }
  };

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!user?.id || feuds.length === 0) return undefined;
    const sellerFeuds = feuds.filter(
      (f) => Number(f?.user_id ?? f?.user?.id ?? f?.seller_user_id) === Number(user.id)
    );
    const missing = sellerFeuds.filter((f) => !(String(f.id) in ordersMap));
    if (missing.length === 0) return undefined;
    let cancelled = false;
    async function loadOrders() {
      try {
        const results = await Promise.allSettled(
          missing.map((f) => orderGetByFeud(f.id))
        );
        const next = {};
        results.forEach((res, idx) => {
          const fid = missing[idx]?.id;
          if (!fid) return;
          if (res.status === "fulfilled") {
            const order = res.value?.data ?? res.value ?? null;
            next[fid] = order;
          } else {
            next[fid] = null;
          }
        });
        if (!cancelled && Object.keys(next).length > 0) {
          setOrdersMap((prev) => ({ ...prev, ...next }));
        }
      } catch (_) {
        // ignore; handled per-request above
      }
    }
    loadOrders();
    return () => {
      cancelled = true;
    };
  }, [feuds, user?.id, ordersMap]);

  const extractOrderFromFeud = useCallback((feud) => {
    if (!feud) return null;
    const id = feud.order_id ?? null;
    const status = feud.order_status ?? null;
    const tracking_number = feud.tracking_number ?? null;
    const carrier = feud.carrier ?? null;
    const tracking_submitted_at = feud.tracking_submitted_at ?? null;
    if (id == null && status == null && tracking_number == null && carrier == null) return null;
    return { id, status, tracking_number, carrier, tracking_submitted_at };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    async function loadFeuds() {
      setLoadingFeuds(true);
      setError(null);
      try {
        const merged = await fetchUserFeuds(FETCH_STATUSES);

        let nextFeuds = merged.filter((f) => f && FETCH_STATUSES.includes(normalizeStatus(f.status)));

        // schedule delete_at based on status-specific rules
        try {
          const shouldSchedule = (f) => {
            const status = normalizeStatus(f?.status);
            if (!f || f.id == null) return false;
            if (status === "cancelled") return true;
            const disputeStatus = normalizeStatus(f?.dispute_status);
            const disputeSettled = disputeStatus === "settled" || !!f?.dispute_settled_at;
            const receiptConfirmed =
              !!f?.winner_receipt_confirmed ||
              !!f?.winner_confirmed_receipt ||
              !!f?.receipt_confirmed ||
              !!f?.receipt_confirmed_at;
            if (status === "completed") return receiptConfirmed || disputeSettled;
            if (status === "disputed") return disputeSettled;
            return false;
          };

          const toSchedule = nextFeuds.filter((f) => !f.delete_at && shouldSchedule(f));
          if (toSchedule.length) {
            const date = scheduleDeleteAt(30);
            const resultsSchedule = await Promise.allSettled(
              toSchedule.map((f) => feudUpdate(f.id, { delete_at: date }))
            );
            resultsSchedule.forEach((r, idx) => {
              if (r?.status === "fulfilled") {
                const id = toSchedule[idx]?.id;
                nextFeuds = nextFeuds.map((nf) => (nf.id === id ? { ...nf, delete_at: date } : nf));
              }
            });
          }
        } catch (e) {
          console.error("Error scheduling delete_at for closed feuds", e);
        }

        // Purge past delete_at
        const nowTs = Date.now();
        const toPurge = nextFeuds.filter((f) => {
          try {
            return f && f.delete_at && Date.parse(f.delete_at) <= nowTs;
          } catch (_) {
            return false;
          }
        });
        if (toPurge.length) {
          await Promise.all(
            toPurge.map(async (f) => {
              try {
                await feudDelete(f.id);
                hideId(f.id);
              } catch (e) {
                try {
                  await feudUpdate(f.id, { status: "deleted" });
                  hideId(f.id);
                } catch (e2) {
                  try {
                    await feudUpdate(f.id, { status: "cancelled" });
                    hideId(f.id);
                  } catch (e3) {
                    console.error("Failed to purge feud", f.id, e, e2, e3);
                  }
                }
              }
            })
          );
          const purgeIds = new Set(toPurge.map((p) => p.id));
          nextFeuds = nextFeuds.filter((f) => !purgeIds.has(f.id));
        }

        // Only display completed/disputed, but keep others for purge/scheduling
        const renderable = nextFeuds.filter((f) => DISPLAY_STATUSES.includes(normalizeStatus(f.status)));

        // Hide locally-hidden IDs
        const hidden = readHiddenIds();
        const filtered = renderable.filter((f) => !(f && f.id != null && hidden.has(String(f.id))));

        // Sort by end_time (newly ended first), fallback to created time
        const sorted = [...filtered].sort((a, b) => {
          const endB = getEndTimeMs(b) ?? getCreatedTimeMs(b);
          const endA = getEndTimeMs(a) ?? getCreatedTimeMs(a);
          return endB - endA;
        });

        // Fetch winner rows and map by feud_id + feud_player_id
        let winnersLookup = {};
        try {
          const winRes = await feudGetWinnerList();
          const winItems = Array.isArray(winRes) ? winRes : winRes?.items ?? [];
          const detailResults = winItems.map((w) => {
            const feudId = w.feud_id ?? w.feud_id_int ?? w.feud;
            const playerId = w.feud_player_id ?? w.player_id;
            return {
              feudId,
              playerId,
              winner: w,
            };
          });
          const map = {};
          detailResults.forEach((item) => {
            if (!item) return;
            const key = `${item.feudId}:${item.playerId}`;
            map[key] = item.winner || null;
            map[`feud:${item.feudId}`] = item.winner || null;
          });
          winnersLookup = map;
        } catch (e) {
          console.error("Failed to fetch winner details", e);
        }

        if (!cancelled) {
          const prefilledOrders = {};
          sorted.forEach((f) => {
            const ord = extractOrderFromFeud(f);
            if (ord) {
              const fid = Number(f.id);
              prefilledOrders[fid] = ord;
            }
          });

          setFeuds(sorted);
          setWinnersMap(winnersLookup);
          setOrdersMap((prev) => ({ ...prefilledOrders, ...prev }));
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoadingFeuds(false);
      }
    }

    loadFeuds();
    return () => {
      cancelled = true;
    };
  }, [user?.id, hideId, extractOrderFromFeud, fetchUserFeuds]);

  const isSellerForFeud = useCallback(
    (feud) => {
      if (!user?.id || !feud) return false;
      const sellerId = feud.user_id ?? feud.user?.id ?? feud.seller_user_id;
      return Number(sellerId) === Number(user.id);
    },
    [user?.id]
  );

  const openShippingModal = useCallback(
    (feud) => {
      if (!feud) return;
      const existingOrder = ordersMap[feud.id] || extractOrderFromFeud(feud) || null;
      setShippingForm({
        carrier: existingOrder?.carrier ?? "",
        trackingNumber: existingOrder?.tracking_number ?? "",
        shippingType:
          existingOrder?.shipping_zone === "international" || existingOrder?.is_international
            ? "international"
            : "domestic",
      });
      setShippingError(null);
      setShippingModal({ open: true, feud });
    },
    [ordersMap, extractOrderFromFeud]
  );

  const closeShippingModal = useCallback(() => {
    if (shippingSubmitting) return;
    setShippingModal({ open: false, feud: null });
    setShippingError(null);
  }, [shippingSubmitting]);

  const handleShippingSubmit = async (event) => {
    event?.preventDefault?.();
    if (!shippingModal.feud) return;

    const carrier = shippingForm.carrier.trim();
    const trackingNumber = shippingForm.trackingNumber.trim();
    const shippingType = shippingForm.shippingType || "domestic";

    if (carrier.length < 2 || trackingNumber.length < 6) {
      setShippingError(new Error("Please enter a carrier (min 2 chars) and tracking number (min 6 chars)."));
      return;
    }

    setShippingSubmitting(true);
    setShippingError(null);
    try {
      const feudId = shippingModal.feud.id;
      const existingOrder = ordersMap[feudId] || extractOrderFromFeud(shippingModal.feud) || null;

      let orderId = existingOrder?.id ?? existingOrder?.order_id ?? null;
      let orderRes;
      try {
        orderRes = await orderCreateFromFeudEnd(feudId);
        orderId = orderRes?.data?.id ?? orderRes?.id ?? orderId;
      } catch (err) {
        const message =
          err?.response?.data?.error ||
          err?.message ||
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          "";
        if (!(typeof message === "string" && message.toLowerCase().includes("order already exists"))) {
          throw err;
        }
        // If order already exists, keep existing id or fetch once as fallback
        if (!orderId) {
          const fallback = await orderGetByFeud(feudId);
          orderId = fallback?.data?.id ?? fallback?.id ?? orderId;
        }
      }

      if (!orderId) throw new Error("Unable to create or load order.");

      const submitRes = await orderSubmitTracking(orderId, {
        tracking_number: trackingNumber,
        carrier,
        is_international: shippingType === "international",
        shipping_zone: shippingType,
      });

      const updatedOrder = {
        ...(existingOrder || {}),
        ...(submitRes?.data ?? submitRes ?? {}),
        id: orderId,
        status: submitRes?.data?.status ?? submitRes?.status ?? "awaiting_confirmation",
        carrier,
        tracking_number: trackingNumber,
        tracking_submitted_at:
          submitRes?.data?.tracking_submitted_at ??
          submitRes?.tracking_submitted_at ??
          new Date().toISOString(),
      };

      setOrdersMap((prev) => ({
        ...prev,
        [feudId]: updatedOrder,
      }));
      setFeuds((prev) =>
        prev.map((f) =>
          f.id === feudId
            ? {
                ...f,
                order_id: orderId,
                order_status: updatedOrder.status,
                carrier: updatedOrder.carrier,
                tracking_number: updatedOrder.tracking_number,
              }
            : f
        )
      );
      setShippingModal({ open: false, feud: null });
    } catch (err) {
      setShippingError(err);
    } finally {
      setShippingSubmitting(false);
    }
  };

  if (!user) return <Loading />;

  return (
    <>
    <div className="w-full px-4 sm:px-6 lg:px-10 py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Winners</h1>
        <p className="text-sm text-gray-600">Find your winner&apos;s information below and send order.</p>
      </div>
      {loadingFeuds && <Loading />}
      {!loadingFeuds && error && <ErrorAlert error={error} />}
      {!loadingFeuds && !error && feuds.length === 0 && (
        <div className="rounded-xl bg-white px-6 py-8 text-center text-sm text-gray-600 shadow-sm">
          <p className="text-base text-gray-700">No closed feuds found.</p>
        </div>
      )}

      <div className="grid gap-4">
        {feuds.map((feud) => {
          const media = Array.isArray(feud.item_media) ? feud.item_media : [];
          const firstMedia = media.find(Boolean);
          const mediaUrl = firstMedia ? resolveImageUrl(firstMedia) : null;
          const feudIdNum = Number(feud.id);
          const winnerPidNum = feud.winner_feud_player_id != null ? Number(feud.winner_feud_player_id) : null;
          const winnerKey = `${feudIdNum}:${winnerPidNum ?? ""}`;
          const winner = winnersMap[winnerKey] ?? winnersMap[`feud:${feudIdNum}`] ?? null;
          const remaining = (() => {
            try {
              return feud?.delete_at ? Date.parse(feud.delete_at) - now : null;
            } catch (_) {
              return null;
            }
          })();
          const orderFromFeud = extractOrderFromFeud(feud);
          const order = ordersMap[feudIdNum] ?? orderFromFeud ?? null;
          const orderStatus = order?.status ?? order?.order_status;
          const orderStatusLabel = ORDER_STATUS_LABELS[orderStatus] || orderStatus || null;
          const orderStatusClass =
            ORDER_STATUS_STYLES[orderStatus] || "bg-gray-50 text-gray-700 border border-gray-100";
          const isSeller = isSellerForFeud(feud);
          const hasWinner = Boolean(winner);
          const sendDisabled = !hasWinner || (orderStatus && orderStatus !== "awaiting_tracking");
          const disabledHelper = !hasWinner
            ? "No winner found for this Feud"
            : sendDisabled && orderStatus === "awaiting_confirmation"
            ? "Tracking submitted"
            : sendDisabled
            ? "Order already in progress"
            : "";

          return (
            <div key={feud.id} className="rounded-xl bg-white p-4 shadow-sm hover:shadow-md transition-shadow relative group">
              <div className="flex gap-3 items-start">
                <div className="flex gap-3 items-start flex-1 min-w-0">
                  <div className="h-20 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {mediaUrl ? (
                      <img src={mediaUrl} alt={feud.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">No image</div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-orange-600">{feud.title}</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                      {String(feud.description || "")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-600">
                      {feud.game_title && (
                        <span>
                          <span className="font-semibold text-gray-700">Game:</span> {feud.game_title}
                        </span>
                      )}
                      <span>
                        <span className="font-semibold text-gray-700">Entry:</span>{" "}
                        {formatMoney(feud.entry_fee_amount ?? 0, feud.entry_fee_currency || "usd")}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-4 text-xs font-medium">
                      <span className="text-blue-700">Players: {getFeudPlayerCount(feud)}</span>
                      <span className="text-green-700">
                        Revenue: {formatMoney(feud.revenue_amount ?? 0, feud.revenue_currency || "usd")}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      {remaining != null && remaining > 0
                        ? `Removes in ${formatDuration(remaining)}`
                        : feud?.delete_at
                        ? "Pending removal"
                        : "No removal scheduled"}
                    </div>
                    {feud.winner_feud_player_id != null && (
                      <div className="mt-1 text-xs text-gray-600">
                        Winner Player ID: <span className="font-semibold text-gray-800">{feud.winner_feud_player_id}</span>
                      </div>
                    )}
                    <div className="my-4 border-t border-gray-200" />
                    {winner && (
                      <div className="mt-4 grid gap-3 text-sm text-gray-700 sm:grid-cols-2">
                        <div>
                          <span className="font-semibold text-gray-800">Winner Name:</span>{" "}
                          <span className="text-gray-900">{winner.full_name || "N/A"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Username:</span>{" "}
                          <span className="text-gray-900">{winner.username || "N/A"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Email:</span>{" "}
                          <span className="text-gray-900">{winner.email || "N/A"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Phone:</span>{" "}
                          <span className="text-gray-900">{winner.phone || "N/A"}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="font-semibold text-gray-800">Address:</span>{" "}
                          <span className="text-gray-900">{winner.address || "N/A"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Best Time:</span>{" "}
                          <span className="text-gray-900">{winner.best_time_ms ?? "N/A"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Order ID:</span>{" "}
                          <span className="text-gray-900">
                            {order?.id ?? order?.order_id ?? "null"}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-800">Order Status:</span>{" "}
                          <span className="text-gray-900">
                            {orderStatus || "null"}
                          </span>
                        </div>
                      </div>
                    )}
                    {order && (
                      <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-xs text-gray-700">
                        <div className="flex items-center gap-2 mb-2">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-1 text-[11px] font-semibold ${orderStatusClass}`}
                          >
                            {orderStatusLabel || "Order"}
                          </span>
                          {order.tracking_submitted_at && (
                            <span className="text-gray-500">
                              Updated{" "}
                              {(() => {
                                const d = new Date(order.tracking_submitted_at);
                                return Number.isNaN(d.getTime()) ? "" : d.toLocaleString();
                              })()}
                            </span>
                          )}
                        </div>
                        <div className="grid gap-1 sm:grid-cols-2">
                          <div>
                            <span className="font-semibold text-gray-800">Carrier:</span>{" "}
                            {order.carrier || "--"}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-800">Tracking:</span>{" "}
                            {order.tracking_number || "--"}
                          </div>
                        </div>
                      </div>
                    )}
                    {isSeller && (
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => openShippingModal(feud)}
                          disabled={sendDisabled || shippingSubmitting}
                          className="inline-flex items-center rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          Send order
                        </button>
                        {disabledHelper && (
                          <div className="mt-1 text-xs text-gray-500">{disabledHelper}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

            </div>
          );
        })}
      </div>

    </div>

    {shippingModal.open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
        <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Send order</h2>
              <p className="mt-1 text-sm text-gray-600">
                Enter the shipping information below. Funds will be released only after the winner confirms
                receipt or after the confirmation window ends.
              </p>
            </div>
            <button
              type="button"
              onClick={closeShippingModal}
              className="text-gray-400 hover:text-gray-600"
              aria-label="Close"
            >
              x
            </button>
          </div>

          {shippingError && (
            <div className="mt-3">
              <ErrorAlert error={shippingError} />
            </div>
          )}

          <form onSubmit={handleShippingSubmit} className="mt-4 space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-800">Carrier</label>
              <input
                type="text"
                required
                minLength={2}
                value={shippingForm.carrier}
                onChange={(e) => setShippingForm((prev) => ({ ...prev, carrier: e.target.value }))}
                disabled={shippingSubmitting}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-800">Tracking number</label>
              <input
                type="text"
                required
                minLength={6}
                value={shippingForm.trackingNumber}
                onChange={(e) => setShippingForm((prev) => ({ ...prev, trackingNumber: e.target.value }))}
                disabled={shippingSubmitting}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>

            <div>
              <div className="text-sm font-medium text-gray-800 mb-2">Shipping type</div>
              <div className="flex gap-3">
                {[
                  { value: "domestic", label: "Domestic" },
                  { value: "international", label: "International" },
                ].map((opt) => {
                  const checked = shippingForm.shippingType === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer ${
                        checked ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="shippingType"
                        value={opt.value}
                        checked={checked}
                        onChange={() => setShippingForm((prev) => ({ ...prev, shippingType: opt.value }))}
                        disabled={shippingSubmitting}
                      />
                      {opt.label}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeShippingModal}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                disabled={shippingSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={shippingSubmitting}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
              >
                {shippingSubmitting ? "Submitting..." : "Submit shipping"}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </>
  );
}




