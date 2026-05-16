import { useCallback, useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import resolveImageUrl from "../lib/resolveImageUrl";
import { formatMoney } from "../lib/money";
import {
  feudGetList,
  feudGetMyCompletedWinners,
  feudGetWinnerList,
  feudGetPlayer,
  feudUpdate,
  feudDelete,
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

const hasMeaningfulWinnerData = (winner) => {
  if (!winner || typeof winner !== "object") return false;

  const playerId = Number(winner.feud_player_id ?? winner.player_id ?? null);
  if (Number.isFinite(playerId) && playerId > 0) return true;

  const nameFields = [winner.full_name, winner.username, winner.email, winner.phone, winner.address];
  if (nameFields.some((value) => String(value ?? "").trim() !== "")) return true;

  const bestTime = Number(winner.best_time_ms ?? null);
  if (Number.isFinite(bestTime) && bestTime > 0) return true;

  return false;
};

const extractWinnerFromFeud = (feud) => {
  if (!feud || typeof feud !== "object") return null;

  const directCandidate =
    feud.winner ||
    feud.winner_details ||
    feud.winner_record ||
    feud.winner_data ||
    feud.winner_player ||
    feud.winner_feud_player ||
    null;

  if (directCandidate && typeof directCandidate === "object") {
    return hasMeaningfulWinnerData(directCandidate) ? directCandidate : null;
  }

  const snapshot = {
    feud_player_id: feud.winner_feud_player_id ?? feud.player_id ?? null,
    full_name: feud.winner_full_name ?? feud.full_name ?? null,
    username: feud.winner_username ?? null,
    email: feud.winner_email ?? null,
    phone: feud.winner_phone ?? null,
    address: feud.winner_address ?? null,
    best_time_ms: feud.winner_best_time_ms ?? feud.best_time_ms ?? null,
  };

  return hasMeaningfulWinnerData(snapshot) ? snapshot : null;
};

const buildWinnersLookup = (feuds = []) => {
  const lookup = {};

  feuds.forEach((feud) => {
    const winner = extractWinnerFromFeud(feud);
    const feudId = Number(feud?.id);
    if (!winner || !Number.isFinite(feudId)) return;

    const playerId = Number(winner.feud_player_id ?? winner.player_id ?? feud?.winner_feud_player_id);
    if (Number.isFinite(playerId)) {
      lookup[`${feudId}:${playerId}`] = winner;
    }
    lookup[`feud:${feudId}`] = winner;
  });

  return lookup;
};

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
    if (!user?.id) return { items: [], errors: [] };

    const perPage = 100;
    const merged = new Map();
    const errors = [];

    for (const status of statuses) {
      let page = 1;
      while (true) {
        let payload;
        try {
          payload = await feudGetList({ user_id: user.id, status, page, per_page: perPage });
        } catch (err) {
          errors.push({ status, error: err });
          break;
        }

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

    return { items: Array.from(merged.values()), errors };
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
  const extractOrderFromFeud = useCallback((feud) => {
    if (!feud || typeof feud !== "object") return null;

    const directCandidate =
      feud.order ||
      feud.order_details ||
      feud.order_record ||
      feud.fulfillment_order ||
      null;

    if (directCandidate && typeof directCandidate === "object") {
      return directCandidate;
    }

    const snapshot = {
      id: feud.order_id ?? null,
      order_id: feud.order_id ?? null,
      status: feud.order_status ?? null,
      order_status: feud.order_status ?? null,
      carrier: feud.carrier ?? null,
      tracking_number: feud.tracking_number ?? null,
      tracking_submitted_at: feud.tracking_submitted_at ?? null,
      shipping_zone: feud.shipping_zone ?? null,
      is_international: feud.is_international ?? false,
    };

    const hasSnapshot = Object.values(snapshot).some((value) => value != null && value !== "");
    return hasSnapshot ? snapshot : null;
  }, []);

  const hideId = useCallback((id) => {
    if (id == null) return;
    const hidden = readHiddenIds();
    hidden.add(String(id));
    writeHiddenIds(hidden);
    setFeuds((prev) => prev.filter((item) => String(item?.id) !== String(id)));
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return undefined;

    let cancelled = false;

    async function loadFeuds() {
      setLoadingFeuds(true);
      setError(null);

      try {
        let nextFeuds = [];
        const loadErrors = [];

        try {
          const completedWinnersRes = await feudGetMyCompletedWinners();
          const completedWinnerItems = Array.isArray(completedWinnersRes)
            ? completedWinnersRes
            : completedWinnersRes?.items ?? completedWinnersRes?.data ?? [];

          if (Array.isArray(completedWinnerItems)) {
            nextFeuds = completedWinnerItems.filter(
              (item) => item && FETCH_STATUSES.includes(normalizeStatus(item.status))
            );
          }
        } catch (scopedError) {
          loadErrors.push(scopedError);
          console.error("Failed to fetch my completed winners", scopedError);
        }

        if (nextFeuds.length === 0) {
          const { items: merged, errors: fallbackErrors } = await fetchUserFeuds(FETCH_STATUSES);
          loadErrors.push(...fallbackErrors.map((entry) => entry.error).filter(Boolean));
          nextFeuds = merged.filter((item) => item && FETCH_STATUSES.includes(normalizeStatus(item.status)));
        }

        try {
          const shouldSchedule = (feud) => {
            const status = normalizeStatus(feud?.status);
            if (!feud || feud.id == null) return false;
            if (status === "cancelled") return true;

            const disputeStatus = normalizeStatus(feud?.dispute_status);
            const disputeSettled = disputeStatus === "settled" || !!feud?.dispute_settled_at;
            const receiptConfirmed =
              !!feud?.winner_receipt_confirmed ||
              !!feud?.winner_confirmed_receipt ||
              !!feud?.receipt_confirmed ||
              !!feud?.receipt_confirmed_at;

            if (status === "completed") return receiptConfirmed || disputeSettled;
            if (status === "disputed") return disputeSettled;
            return false;
          };

          const toSchedule = nextFeuds.filter((feud) => !feud.delete_at && shouldSchedule(feud));
          if (toSchedule.length) {
            const deleteAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            const results = await Promise.allSettled(
              toSchedule.map((feud) => feudUpdate(feud.id, { delete_at: deleteAt }))
            );

            results.forEach((result, index) => {
              if (result.status !== "fulfilled") return;
              const feudId = toSchedule[index]?.id;
              nextFeuds = nextFeuds.map((feud) =>
                feud.id === feudId ? { ...feud, delete_at: deleteAt } : feud
              );
            });
          }
        } catch (scheduleError) {
          console.error("Error scheduling delete_at for closed feuds", scheduleError);
        }

        const nowTs = Date.now();
        const toPurge = nextFeuds.filter((feud) => {
          try {
            return feud && feud.delete_at && Date.parse(feud.delete_at) <= nowTs;
          } catch (_) {
            return false;
          }
        });

        if (toPurge.length) {
          await Promise.all(
            toPurge.map(async (feud) => {
              try {
                await feudDelete(feud.id);
                hideId(feud.id);
              } catch (deleteError) {
                try {
                  await feudUpdate(feud.id, { status: "deleted" });
                  hideId(feud.id);
                } catch (markDeletedError) {
                  try {
                    await feudUpdate(feud.id, { status: "cancelled" });
                    hideId(feud.id);
                  } catch (markCancelledError) {
                    console.error(
                      "Failed to purge feud",
                      feud.id,
                      deleteError,
                      markDeletedError,
                      markCancelledError
                    );
                  }
                }
              }
            })
          );

          const purgeIds = new Set(toPurge.map((item) => item.id));
          nextFeuds = nextFeuds.filter((feud) => !purgeIds.has(feud.id));
        }

        const hidden = readHiddenIds();
        const filtered = nextFeuds
          .filter((feud) => feud && DISPLAY_STATUSES.includes(normalizeStatus(feud.status)))
          .filter((feud) => !(feud.id != null && hidden.has(String(feud.id))));

        const sorted = [...filtered].sort((a, b) => {
          const endB = getEndTimeMs(b) ?? getCreatedTimeMs(b);
          const endA = getEndTimeMs(a) ?? getCreatedTimeMs(a);
          return endB - endA;
        });

        const winnersLookup = buildWinnersLookup(sorted);

        // Fetch the separate winner table records which contain actual user details
        // (the feud API only returns winner_feud_player_id, not name/email/phone/address)
        try {
          const winnerRows = await feudGetWinnerList();
          const rows = Array.isArray(winnerRows) ? winnerRows : winnerRows?.items ?? [];
          rows.forEach((row) => {
            if (!row) return;
            const feudId = Number(row.feud_id ?? row.feud_id_int);
            const playerId = Number(row.feud_player_id);
            if (Number.isFinite(feudId) && feudId > 0) {
              const enriched = {
                feud_player_id: playerId || null,
                full_name: row.full_name ?? null,
                username: row.username ?? null,
                email: row.email ?? null,
                phone: row.phone ?? null,
                address: row.address ?? null,
                best_time_ms: row.best_time_ms ?? null,
              };
              winnersLookup[`feud:${feudId}`] = enriched;
              if (Number.isFinite(playerId) && playerId > 0) {
                winnersLookup[`${feudId}:${playerId}`] = enriched;
              }
            }
          });
        } catch (winnerFetchErr) {
          console.warn("Could not fetch winner list:", winnerFetchErr);
        }

        // Fallback: for feuds with a winner_feud_player_id but no actual contact details,
        // fetch the feud_player record directly via GET /feud/{id}/player/{pid}
        const hasContactDetails = (w) => {
          if (!w || typeof w !== "object") return false;
          const fields = [w.full_name, w.username, w.email, w.phone, w.address];
          return fields.some((v) => String(v ?? "").trim() !== "");
        };
        const feudsMissingWinner = sorted.filter((feud) => {
          const feudId = Number(feud.id);
          const pid = Number(feud.winner_feud_player_id);
          if (!Number.isFinite(pid) || pid <= 0) return false;
          const existing = winnersLookup[`${feudId}:${pid}`] ?? winnersLookup[`feud:${feudId}`];
          return !existing || !hasContactDetails(existing);
        });

        if (feudsMissingWinner.length) {
          const playerResults = await Promise.allSettled(
            feudsMissingWinner.map((feud) =>
              feudGetPlayer(feud.id, feud.winner_feud_player_id)
            )
          );
          playerResults.forEach((result, index) => {
            if (result.status !== "fulfilled" || !result.value) return;
            const feud = feudsMissingWinner[index];
            const player = result.value?.data ?? result.value;
            if (!player || typeof player !== "object") return;
            const feudId = Number(feud.id);
            const pid = Number(feud.winner_feud_player_id);
            const enriched = {
              feud_player_id: pid,
              full_name: player.full_name ?? null,
              username: player.username ?? null,
              email: player.email ?? null,
              phone: player.phone ?? null,
              address: player.address ?? null,
              best_time_ms: player.score_time_ms ?? player.best_time_ms ?? null,
            };
            winnersLookup[`feud:${feudId}`] = enriched;
            if (Number.isFinite(pid) && pid > 0) {
              winnersLookup[`${feudId}:${pid}`] = enriched;
            }
          });
        }

        const nextOrdersMap = {};

        sorted.forEach((feud) => {
          const order = extractOrderFromFeud(feud);
          if (order) {
            nextOrdersMap[Number(feud.id)] = order;
          }
        });

        const fetchableFeuds = sorted.filter((feud) => !nextOrdersMap[Number(feud.id)]);
        if (fetchableFeuds.length) {
          const orderResults = await Promise.allSettled(fetchableFeuds.map((feud) => orderGetByFeud(feud.id)));
          orderResults.forEach((result, index) => {
            if (result.status !== "fulfilled") return;
            const feudId = Number(fetchableFeuds[index]?.id);
            const order = result.value?.data ?? result.value ?? null;
            if (!Number.isFinite(feudId) || !order) return;
            nextOrdersMap[feudId] = order;
          });
        }

        if (!cancelled) {
          setFeuds(sorted);
          setWinnersMap(winnersLookup);
          setOrdersMap(nextOrdersMap);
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
  }, [extractOrderFromFeud, fetchUserFeuds, hideId, user?.id]);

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
      <div className="mb-6 text-center lg:text-left">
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
          const sendDisabled = orderStatus && orderStatus !== "awaiting_tracking";
          const disabledHelper = sendDisabled && orderStatus === "awaiting_confirmation"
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
                    {hasWinner && feud.winner_feud_player_id != null && (
                      <div className="mt-1 text-xs text-gray-600">
                        Winner Player ID: <span className="font-semibold text-gray-800">{feud.winner_feud_player_id}</span>
                      </div>
                    )}
                    <div className="my-4 border-t border-gray-200" />
                    {!hasWinner && (
                      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
                        No winner found
                      </div>
                    )}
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
                    {isSeller && hasWinner && !feud.is_free && (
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




