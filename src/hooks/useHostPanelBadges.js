import { useEffect, useMemo, useState } from "react";
import { getMissingRequiredSettingsFieldsFromUser } from "../lib/profileCompleteness";
import { feudGetList } from "../api/feudMarketplaceService";
import { feudGamingPlatformHostCommentNotificationsGET } from "../api/feudgamingplatformService";

// Counts shown as badges next to Settings, Winners and Notifications in the host
// panel sidebar and the home page's profile menu.

const WINNER_BADGE_FETCH_STATUSES = ["completed", "disputed", "cancelled"];
const WINNER_BADGE_DISPLAY_STATUSES = new Set(["completed", "disputed"]);

const normalizeStatus = (status) => String(status || "").trim().toLowerCase();

const feudHasWinner = (feud) => {
  if (!feud || typeof feud !== 'object') return false;
  if (feud.winner_feud_player_id != null) return true;
  if (feud.winner && typeof feud.winner === 'object') return true;
  if (feud.winner_details && typeof feud.winner_details === 'object') return true;
  return false;
};

const fetchAllUserFeudsByStatuses = async (userId, statuses = []) => {
  if (!userId) return [];

  const perPage = 100;
  const merged = new Map();

  for (const status of statuses) {
    let page = 1;
    while (true) {
      const payload = await feudGetList({ user_id: userId, status, page, per_page: perPage });
      const items = Array.isArray(payload) ? payload : payload?.items ?? [];

      items.forEach((feud) => {
        if (!feud?.id) return;
        merged.set(String(feud.id), feud);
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
};

export function useHostPanelBadges(user, loading = false) {
  const [pendingWinnerOrdersCount, setPendingWinnerOrdersCount] = useState(0);
  const [commentNotificationCount, setCommentNotificationCount] = useState(0);

  const missingSettingsFieldsCount = useMemo(() => {
    if (loading || !user) return 0;
    return getMissingRequiredSettingsFieldsFromUser(user).length;
  }, [loading, user]);

  useEffect(() => {
    if (loading || !user?.id) {
      setPendingWinnerOrdersCount(0);
      return undefined;
    }

    let cancelled = false;

    const loadPendingWinnerOrdersCount = async () => {
      try {
        const mergedFeuds = await fetchAllUserFeudsByStatuses(user.id, WINNER_BADGE_FETCH_STATUSES);

        const feudsById = new Map();
        mergedFeuds.forEach((feud) => {
          if (!feud?.id) return;
          if (!WINNER_BADGE_DISPLAY_STATUSES.has(normalizeStatus(feud.status))) return;
          feudsById.set(String(feud.id), feud);
        });
        const closedFeuds = Array.from(feudsById.values());

        const pendingCount = closedFeuds.reduce((total, feud) => {
          if (!feudHasWinner(feud)) return total;

          const orderStatus = normalizeStatus(feud?.order_status);
          const orderNotSentYet = orderStatus === "" || orderStatus === "awaiting_tracking";
          return total + (orderNotSentYet ? 1 : 0);
        }, 0);

        if (!cancelled) setPendingWinnerOrdersCount(pendingCount);
      } catch (_) {
        if (!cancelled) setPendingWinnerOrdersCount(0);
      }
    };

    loadPendingWinnerOrdersCount();
    const intervalId = setInterval(loadPendingWinnerOrdersCount, 60000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [loading, user?.id]);

  useEffect(() => {
    if (loading || !user?.id) {
      setCommentNotificationCount(0);
      return undefined;
    }

    let cancelled = false;

    const loadCommentNotificationCount = async () => {
      try {
        const response = await feudGamingPlatformHostCommentNotificationsGET({ query: { page: 1, per_page: 100 } });
        const nextCount = Math.max(0, Number(response?.unaddressed_count || 0));
        if (!cancelled) setCommentNotificationCount(nextCount);
      } catch (_) {
        if (!cancelled) setCommentNotificationCount(0);
      }
    };

    loadCommentNotificationCount();
    const intervalId = setInterval(loadCommentNotificationCount, 30000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [loading, user?.id]);

  return { missingSettingsFieldsCount, pendingWinnerOrdersCount, commentNotificationCount };
}
