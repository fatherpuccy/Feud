import { useCallback, useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import resolveImageUrl from "../lib/resolveImageUrl";

import {
  feudGetList,
  feudGetMyCompletedWinners,
  feudGetPlayer,
  feudGetTopPlayers,
  feudResolveWinner,
  feudUpdate,
  feudDelete,
} from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";

// Fetch these statuses, but only render completed/disputed
const FETCH_STATUSES = ["completed", "disputed", "cancelled"];
const DISPLAY_STATUSES = ["completed", "disputed"];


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
        // Auto-resolve: find active feuds whose end_time has passed and resolve their winner
        try {
          const { items: activeItems } = await fetchUserFeuds(["active"]);
          const nowMs = Date.now();
          const endedActive = activeItems.filter((f) => {
            if (!f?.end_time) return false;
            try { return new Date(f.end_time).getTime() <= nowMs; } catch (_) { return false; }
          });
          if (endedActive.length > 0) {
            await Promise.allSettled(
              endedActive.map((f) => feudResolveWinner(String(f.slug ?? f.id)))
            );
          }
        } catch (_) {
          // Auto-resolve is best-effort; don't block the page
        }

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

        // Also auto-resolve any completed feuds that still have no winner
        // (covers feuds that were manually set to completed before resolve ran)
        try {
          const completedNoWinner = nextFeuds.filter(
            (f) => normalizeStatus(f.status) === "completed" && !f.winner_feud_player_id
          );
          if (completedNoWinner.length > 0) {
            const resolveResults = await Promise.allSettled(
              completedNoWinner.map((f) => feudResolveWinner(String(f.slug ?? f.id)))
            );
            const anyResolved = resolveResults.some((r) => r.status === "fulfilled");
            if (anyResolved) {
              const refetchedRes = await feudGetMyCompletedWinners().catch(() => null);
              const refetchedItems = Array.isArray(refetchedRes)
                ? refetchedRes
                : refetchedRes?.items ?? refetchedRes?.data ?? [];
              if (Array.isArray(refetchedItems) && refetchedItems.length > 0) {
                nextFeuds = refetchedItems.filter(
                  (item) => item && FETCH_STATUSES.includes(normalizeStatus(item.status))
                );
              } else {
                // Fallback: re-fetch with the same method used for initial load so that
                // the newly-set winner_feud_player_id is picked up from the database.
                try {
                  const { items: freshItems } = await fetchUserFeuds(FETCH_STATUSES);
                  if (freshItems.length > 0) nextFeuds = freshItems;
                } catch (_) {
                  // best-effort
                }
              }
            }
          }
        } catch (_) {
          // Silent — best-effort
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

        // For feuds with a winner_feud_player_id but no actual contact details,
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

        // Final fallback: for any displayed feud that still has no usable
        // winner (e.g. resolve_winner never ran, or ran but didn't write
        // winner_feud_player_id back to the feud row), derive the winner from
        // the public top_players leaderboard. The fastest player with a valid
        // score_time_ms is treated as the winner so the dashboard can show
        // their contact details to the seller.
        const feudsNeedingLeaderboardFallback = sorted.filter((feud) => {
          const feudId = Number(feud?.id);
          if (!Number.isFinite(feudId)) return false;
          const existing = winnersLookup[`feud:${feudId}`];
          return !existing || !hasContactDetails(existing);
        });

        if (feudsNeedingLeaderboardFallback.length) {
          const leaderboardResults = await Promise.allSettled(
            feudsNeedingLeaderboardFallback.map((feud) =>
              feudGetTopPlayers(String(feud.slug ?? feud.id), { limit: 1 })
            )
          );
          // The public top_players leaderboard intentionally omits contact
          // details (email/phone) for privacy. Identify the fastest player here,
          // then fetch their full contact record via the per-player endpoint so
          // the seller dashboard can still display winner contact info.
          const leaderboardWinners = [];
          leaderboardResults.forEach((result, index) => {
            if (result.status !== "fulfilled" || !result.value) return;
            const feud = feudsNeedingLeaderboardFallback[index];
            const payload = result.value;
            const players = Array.isArray(payload)
              ? payload
              : payload?.items ?? payload?.data ?? [];
            const topPlayer = Array.isArray(players) ? players[0] : null;
            if (!topPlayer || typeof topPlayer !== "object") return;
            const feudId = Number(feud.id);
            const pid = Number(topPlayer.id ?? topPlayer.feud_player_id);
            const enriched = {
              feud_player_id: Number.isFinite(pid) && pid > 0 ? pid : null,
              full_name: topPlayer.full_name ?? null,
              username: topPlayer.username ?? null,
              email: topPlayer.email ?? null,
              phone: topPlayer.phone ?? null,
              address: topPlayer.address ?? null,
              best_time_ms:
                topPlayer.score_time_ms ?? topPlayer.best_time_ms ?? null,
            };
            if (!hasMeaningfulWinnerData(enriched)) return;
            winnersLookup[`feud:${feudId}`] = enriched;
            if (Number.isFinite(pid) && pid > 0) {
              winnersLookup[`${feudId}:${pid}`] = enriched;
              leaderboardWinners.push({ feudId, pid });
            }
          });

          // Backfill contact details (email/phone) for the leaderboard-derived
          // winners, since the public leaderboard no longer returns them.
          if (leaderboardWinners.length) {
            const contactResults = await Promise.allSettled(
              leaderboardWinners.map(({ feudId, pid }) =>
                feudGetPlayer(feudId, pid)
              )
            );
            contactResults.forEach((result, index) => {
              if (result.status !== "fulfilled" || !result.value) return;
              const { feudId, pid } = leaderboardWinners[index];
              const player = result.value?.data ?? result.value;
              if (!player || typeof player !== "object") return;
              const existing =
                winnersLookup[`${feudId}:${pid}`] ??
                winnersLookup[`feud:${feudId}`] ??
                {};
              const merged = {
                ...existing,
                full_name: player.full_name ?? existing.full_name ?? null,
                username: player.username ?? existing.username ?? null,
                email: player.email ?? existing.email ?? null,
                phone: player.phone ?? existing.phone ?? null,
                address: player.address ?? existing.address ?? null,
                best_time_ms:
                  player.score_time_ms ??
                  player.best_time_ms ??
                  existing.best_time_ms ??
                  null,
              };
              winnersLookup[`feud:${feudId}`] = merged;
              winnersLookup[`${feudId}:${pid}`] = merged;
            });
          }
        }

        if (!cancelled) {
          setFeuds(sorted);
          setWinnersMap(winnersLookup);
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
  }, [fetchUserFeuds, hideId, user?.id]);

  if (!user) return <Loading />;

  return (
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
          const hasWinner = Boolean(winner);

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

                    </div>
                    <div className="mt-1 flex flex-wrap gap-4 text-xs font-medium">
                      <span className="text-blue-700">Players: {getFeudPlayerCount(feud)}</span>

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
  );
}




