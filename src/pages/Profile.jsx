import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreVertical, ExternalLink, Copy, Check, X, Pencil, Trash2, Upload } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";
import { feudCancel, feudGetList, feudGetVisitSummary, feudUpdate, feudDelete, gameLibraryGetById, gameLibraryList, uploadFile } from "../api/feudMarketplaceService";
import { authenticationUserUpdateProfilePATCH } from "../api/authenticationService";
import { feudGamingPlatformUploadPOST, feudGamingPlatformUserUpdateProfilePATCH } from "../api/feudgamingplatformService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { formatMoney, normalizeCurrency } from "../lib/money";

const ACTIVE_STATUSES = ["active"];
const CLOSED_STATUSES = ["completed", "cancelled", "ended"];

const STATUS_FILTERS = [
  { id: "active", label: "Active", statuses: ACTIVE_STATUSES },
  { id: "closed", label: "Closed", statuses: CLOSED_STATUSES },
  { id: "analytics", label: "Analytics", statuses: [] },
];

const parseTimeMs = (value) => {
  if (value == null) return null;
  const numeric = Number(value);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return numeric > 1e12 ? numeric : numeric * 1000;
  }
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? null : parsed;
};

const getEndTimeMs = (feud) => parseTimeMs(feud?.end_time);

const getCreatedTimeMs = (feud) => {
  if (!feud) return 0;
  const candidates = [feud.created_at, feud.start_time, feud.updated_at, feud.published_at, feud.created];
  for (const value of candidates) {
    const parsed = parseTimeMs(value);
    if (parsed != null) return parsed;
  }
  const fallbackId = Number(feud.id);
  return Number.isNaN(fallbackId) ? 0 : fallbackId;
};

const getClosedTimeMs = (feud) => {
  if (!feud) return 0;
  const candidates = [
    feud.completed_at,
    feud.cancelled_at,
    feud.ended_at,
    feud.closed_at,
    feud.completed_time,
    feud.cancelled_time,
  ];
  for (const value of candidates) {
    const parsed = parseTimeMs(value);
    if (parsed != null) return parsed;
  }
  const endMs = getEndTimeMs(feud);
  if (endMs != null) return endMs;
  const updatedMs = parseTimeMs(feud.updated_at);
  if (updatedMs != null) return updatedMs;
  return getCreatedTimeMs(feud);
};

const normalizeStatus = (status) => (status || "").toLowerCase();

const normalizeAttachment = (attachment) => {
  if (!attachment || typeof attachment !== "object") return null;
  const next = { ...attachment };
  if (next.size != null) {
    const rawSize = String(next.size).replace(/,/g, "").trim();
    const sizeValue = Number(rawSize);
    next.size = Number.isFinite(sizeValue) ? sizeValue : 0;
  }
  return next;
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, loading, refresh, setUser } = useAuth();
  const [filter, setFilter] = useState(STATUS_FILTERS[0]);
  const [feuds, setFeuds] = useState([]);
  const [loadingFeuds, setLoadingFeuds] = useState(false);
  const [games, setGames] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [visitSummary, setVisitSummary] = useState([]);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [viewMode, setViewMode] = useState("monthly");
  const [error, setError] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [canceling, setCanceling] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [deletingAvatar, setDeletingAvatar] = useState(false);
  const avatarInputRef = useRef(null);
  const copyTimeoutRef = useRef(null);
  const [copiedFeudId, setCopiedFeudId] = useState(null);

  const uploadFile = useCallback(async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return await feudGamingPlatformUploadPOST({ data: formData });
  }, []);

  const updateProfile = useCallback(async (payload) => {
    try {
      return await authenticationUserUpdateProfilePATCH({ data: payload });
    } catch (authError) {
      try {
        return await feudGamingPlatformUserUpdateProfilePATCH({ data: payload });
      } catch (_) {
        throw authError;
      }
    }
  }, []);

  const scheduleDeleteAt = (days = 30) => {
    try {
      return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    } catch (_) {
      return null;
    }
  };

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => () => {
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
  }, []);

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

  const buildFeudUrl = useCallback((feudPath) => {
    if (!feudPath) return "";
    const origin = typeof window !== "undefined" && window.location?.origin ? window.location.origin : "";
    const path = `/feud/${feudPath}`;
    return origin ? `${origin}${path}` : path;
  }, []);

  const handleCopyFeudUrl = useCallback(
    async (feudPath, feudId) => {
      const url = buildFeudUrl(feudPath);
      if (!url) return;
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const input = document.createElement("textarea");
          input.value = url;
          document.body.appendChild(input);
          input.select();
          document.execCommand("copy");
          document.body.removeChild(input);
        }
        setCopiedFeudId(feudId);
        if (copyTimeoutRef.current) {
          clearTimeout(copyTimeoutRef.current);
        }
        copyTimeoutRef.current = setTimeout(() => setCopiedFeudId(null), 2000);
      } catch (e) {
        console.error("Failed to copy feud URL", e);
      }
    },
    [buildFeudUrl]
  );

  const buildProfilePayloadFromUser = (u, overrides = {}) => {
    if (!u) return { ...overrides };
    return {
      first_name: u.first_name ?? "",
      last_name: u.last_name ?? "",
      phone: u.phone ?? "",
      country_of_residence: u.country_of_residence ?? "",
      address_line1: u.address_line1 ?? "",
      address_line2: u.address_line2 ?? "",
      city: u.city ?? "",
      state_region: u.state_region ?? "",
      postal_code: u.postal_code ?? "",
      about_me: u.about_me ?? "",
      profile_picture: u.profile_picture ?? null,
      ...overrides,
    };
  };

  const totalFeudsDisplay = useMemo(() => analyticsData?.totalFeuds ?? user?.total_feuds ?? 0, [analyticsData?.totalFeuds, user?.total_feuds]);
  const revenueTotalsByCurrency = useMemo(() => {
    const stored = user?.total_revenue_by_currency;
    if (stored && typeof stored === "object") return stored;
    return {};
  }, [user]);
  const totalRevenueUsd = useMemo(
    () => Number(revenueTotalsByCurrency?.usd ?? 0),
    [revenueTotalsByCurrency]
  );
  const totalPlayersDisplay = useMemo(() => {
    const storedPlayers = user?.total_players != null ? Number(user.total_players) : 0;
    if (analyticsData?.totalPlayers != null) {
      return analyticsData.totalPlayers;
    }
    return storedPlayers;
  }, [analyticsData?.totalPlayers, user?.total_players]);
  const totalVisitsDisplay = useMemo(() => {
    if (visitSummary.length > 0) {
      return visitSummary.reduce((sum, row) => sum + (Number(row.visits || row.count || 0)), 0);
    }
    return 0;
  }, [visitSummary]);

  const renderRevenueTotals = useCallback(
    (totalsMap) => {
      const entries = Object.entries(totalsMap || {}).filter(([, value]) => Number(value) !== 0);
      if (entries.length === 0) {
        return <div className="text-sm text-gray-500">—</div>;
      }
      if (entries.length === 1) {
        const [currency, value] = entries[0];
        return <div className="text-3xl font-bold text-gray-900">{formatMoney(value, currency)}</div>;
      }
      return entries.map(([currency, value]) => (
        <div key={currency} className="text-sm text-gray-900">
          {formatMoney(value, currency)}
        </div>
      ));
    },
    []
  );

  const avgProfitPerFeudDisplay = useMemo(() => {
    const feuds = Number(totalFeudsDisplay) || 0;
    if (!feuds) return 0;
    const revenue = Number(totalRevenueUsd) || 0;
    return revenue / feuds;
  }, [totalFeudsDisplay, totalRevenueUsd]);

  const avgPlayersPerFeudDisplay = useMemo(() => {
    const feuds = Number(totalFeudsDisplay) || 0;
    if (!feuds) return 0;
    const players = Number(totalPlayersDisplay) || 0;
    return players / feuds;
  }, [totalFeudsDisplay, totalPlayersDisplay]);

const completedFeudsDisplay = useMemo(() => {
  if (analyticsData?.byStatus) {
    const map = analyticsData.byStatus;
    return CLOSED_STATUSES.reduce((sum, status) => sum + (Number(map[status]) || 0), 0);
  }
  return 0;
}, [analyticsData?.byStatus]);

  // Handle clicking on profile picture
  const handleAvatarClick = () => {
    setAvatarError(null);
    if (profileImage) {
      // If there's already a picture, open modal to view it
      setShowAvatarModal(true);
    } else {
      // If no picture, trigger upload
      avatarInputRef.current?.click();
    }
  };

  // Handle uploading a new avatar
  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarError(null);
    setUploadingAvatar(true);

    try {
      const uploaded = await uploadFile(file);
      const rawUpload =
        uploaded?.uploaded ||
        uploaded?.data?.uploaded ||
        uploaded?.data ||
        uploaded?.response?.result ||
        uploaded?.result ||
        uploaded;
      const raw = Array.isArray(rawUpload) ? rawUpload[0] : rawUpload;

      if (!raw || typeof raw !== "object") {
        throw new Error("Upload failed - invalid response format.");
      }

      const resolvedUrl = resolveImageUrl(
        raw?.url ||
          raw?.path ||
          raw?.Location ||
          raw?.signed_url ||
          raw?.signedUrl ||
          raw?.public_url ||
          raw?.publicUrl ||
          raw
      );

      const attachment = normalizeAttachment({
        ...raw,
        path: raw?.path || raw?.url || raw?.Location,
        url: resolvedUrl || raw?.url || raw?.path || raw?.Location,
      });

      if (!attachment || (!attachment.url && !attachment.path)) {
        throw new Error("Upload failed - no URL/path returned.");
      }

      // Update profile with new picture
      const payload = buildProfilePayloadFromUser(user, { profile_picture: attachment });
      const updateResult = await updateProfile(payload);
      if (updateResult?.error) {
        throw new Error(updateResult.error || "Profile update failed");
      }

      // Optimistic update
      if (setUser) {
        setUser((prev) => ({ ...(prev || {}), profile_picture: attachment }));
      }

      setShowAvatarModal(false);
      await refresh();
    } catch (e) {
      console.error("Avatar upload error:", e);
      setAvatarError(e?.message || "Failed to upload profile picture");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = "";
      }
    }
  };

  // Handle deleting the avatar
  const handleAvatarDelete = async () => {
    setAvatarError(null);
    setDeletingAvatar(true);

    try {
      // Update profile with delete flag
      const payload = buildProfilePayloadFromUser(user, { delete_profile_picture: true });
      console.log("Delete profile picture payload:", payload);
      await updateProfile(payload);
      
      // Optimistic update
      if (setUser) {
        setUser((prev) => ({ ...(prev || {}), profile_picture: null }));
      }
      
      setShowAvatarModal(false);
      await refresh();
    } catch (e) {
      console.error("Avatar delete error:", e);
      setAvatarError(e?.message || "Failed to delete profile picture");
    } finally {
      setDeletingAvatar(false);
    }
  };

  // Trigger file input from modal
  const handleEditAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  useEffect(() => {
    if (!user && !loading) refresh();
  }, [user, loading, refresh]);

  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      try {
        const res = await gameLibraryList({ page: 1, per_page: 200 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setGames(list);
      } catch {
        // ignore
      }
    }
    loadGames();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) {
      const found = STATUS_FILTERS.find((f) => f.id === tab);
      if (found) setFilter(found);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadFeuds() {
      setLoadingFeuds(true);
      setError(null);
      try {
        const results = await Promise.allSettled(
          filter.statuses.map((status) => feudGetList({ user_id: user.id, status, page: 1, per_page: 50 }))
        );
        const merged = results
          .filter((r) => r.status === "fulfilled")
          .flatMap((r) => {
            const res = r.value;
            return Array.isArray(res) ? res : res?.items ?? [];
          });
        let nextFeuds = merged;
        const nowMs = Date.now();

        if (filter.id === "active") {
          const expired = merged.filter((f) => {
            const endMs = getEndTimeMs(f);
            const status = normalizeStatus(f?.status);
            return endMs && endMs <= nowMs && (status === "" || status === "active");
          });
          if (expired.length) {
            const resultsClose = await Promise.allSettled(
              expired.map((f) => feudUpdate(f.id, { status: "completed", delete_at: scheduleDeleteAt(30) }))
            );
            const successfullyClosedIds = expired
              .map((f, idx) => (resultsClose[idx]?.status === "fulfilled" ? f.id : null))
              .filter(Boolean);
            const hadFailures = resultsClose.some((r) => r.status === "rejected");
            if (hadFailures && !cancelled) {
              setError((prev) => prev || new Error("Some feuds could not be closed automatically."));
            }
            if (successfullyClosedIds.length) {
              const closedSet = new Set(successfullyClosedIds);
              nextFeuds = merged.filter((f) => !closedSet.has(f.id));
            }
          }
        }

        if (filter.id === "active") {
          nextFeuds = nextFeuds.filter((f) => {
            const status = normalizeStatus(f?.status);
            const endMs = getEndTimeMs(f);
            if (endMs && endMs <= nowMs) return false;
            return ACTIVE_STATUSES.includes(status);
          });
        } else if (filter.id === "closed") {
          nextFeuds = nextFeuds.filter((f) => {
            const status = normalizeStatus(f?.status);
            const endMs = getEndTimeMs(f);
            return CLOSED_STATUSES.includes(status) || (endMs && endMs <= nowMs);
          });
        }

        if (filter.id === "closed") {
          try {
            const toSchedule = nextFeuds.filter((f) => f && !f.delete_at && f.id != null);
            if (toSchedule.length) {
              const date = scheduleDeleteAt(30);
              const results = await Promise.allSettled(
                toSchedule.map((f) => feudUpdate(f.id, { delete_at: date }))
              );
              results.forEach((r, idx) => {
                if (r?.status === "fulfilled") {
                  const id = toSchedule[idx]?.id;
                  nextFeuds = nextFeuds.map((nf) => (nf.id === id ? { ...nf, delete_at: date } : nf));
                } else {
                  console.error("Failed to schedule delete_at for feud", toSchedule[idx]?.id, r?.reason);
                }
              });
            }
          } catch (e) {
            console.error("Error scheduling delete_at for closed feuds", e);
          }
        }

        if (!cancelled) {
          // Purge any feuds whose delete_at has passed: attempt full DELETE, else mark cancelled
          const now = Date.now();
          const toPurge = nextFeuds.filter((f) => {
            try {
              return f && f.delete_at && Date.parse(f.delete_at) <= now;
            } catch (_) {
              return false;
            }
          });
          if (toPurge.length > 0) {
            await Promise.all(
              toPurge.map(async (f) => {
                try {
                  // Try DELETE first (may 404 if unsupported)
                  await feudDelete(f.id);
                  hideId(f.id);
                } catch (e) {
                  try {
                    // Fallback: try marking as deleted (prefer hiding from UI)
                    await feudUpdate(f.id, { status: "deleted" });
                    hideId(f.id);
                  } catch (e2) {
                    try {
                      // Final fallback: mark cancelled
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

          // Filter out any locally-hidden IDs so deleted items remain hidden across reloads
          const hidden = readHiddenIds();
          const filtered = nextFeuds.filter((f) => !(f && f.id != null && hidden.has(String(f.id))));
          const sorted = [...filtered].sort((a, b) => {
            if (filter.id === "closed") return getClosedTimeMs(b) - getClosedTimeMs(a);
            if (filter.id === "active") return getCreatedTimeMs(b) - getCreatedTimeMs(a);
            return 0;
          });
          setFeuds(sorted);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoadingFeuds(false);
      }
    }

    async function loadAnalytics() {
      setLoadingAnalytics(true);
      setError(null);
      try {
        const parseTotalFeuds = (res) => {
          if (!res || Array.isArray(res)) return null;
          const candidates = [res.total, res.total_count, res.total_items, res.totalItems, res.count];
          for (const candidate of candidates) {
            const num = Number(candidate);
            if (!Number.isNaN(num) && num >= 0) return num;
          }
          return null;
        };

        const allStatuses = Array.from(new Set([...ACTIVE_STATUSES, ...CLOSED_STATUSES]));
        // Use Promise.allSettled to avoid failing on individual status query errors
        const statusPromises = allStatuses.map((status) => 
          feudGetList({ user_id: user.id, status, page: 1, per_page: 100 }).catch(() => [])
        );
        const totalCountPromise = feudGetList({ user_id: user.id, page: 1, per_page: 1 }).catch(() => null);

        const [results, totalResponse] = await Promise.all([
          Promise.all(statusPromises),
          totalCountPromise,
        ]);
        const merged = results.flatMap((res) => (Array.isArray(res) ? res : res?.items ?? []));
        const totalFeuds = parseTotalFeuds(totalResponse) ?? merged.length;
        const totalRevenue = merged.reduce((sum, f) => {
          const currency = normalizeCurrency(f.revenue_currency || "usd");
          if (currency !== "usd") return sum;
        return sum + (Number(f.revenue_amount) || 0);
        }, 0);
        const totalPlayers = merged.reduce((sum, f) => sum + (Number(f.players_count) || 0), 0);
        const totalAds = merged.reduce((sum, f) => sum + (Number(f.ads_revenue) || 0), 0);

        const originalPrices = merged
          .map((f) => Number(f.entry_fee_amount || 0))
          .filter(Boolean);
        const avgOriginalPrice = originalPrices.length ? originalPrices.reduce((s, v) => s + v, 0) / originalPrices.length : 0;

        const byStatus = {};
        merged.forEach((f) => {
          const s = f.status || "unknown";
          byStatus[s] = (byStatus[s] || 0) + 1;
        });

        const monthMap = {};
        const weekMap = {};

        const getWeekKey = (d) => {
          const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
          const dayNum = date.getUTCDay() || 7;
          date.setUTCDate(date.getUTCDate() + 4 - dayNum);
          const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
          const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
          return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
        };

        merged.forEach((f) => {
          const created = f.created_at || f.start_time || f.updated_at || f.published_at;
          const d = created ? new Date(created) : null;
          const revenueCurrency = normalizeCurrency(f.revenue_currency || "usd");
          const revenue = revenueCurrency === "usd" ? Number(f.revenue_amount) || 0 : 0;
          const players = Number(f.players_count) || 0;
          const ads = Number(f.ads_revenue) || 0;
          if (d && !Number.isNaN(d.getTime())) {
            const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
            monthMap[monthKey] = monthMap[monthKey] || { revenue: 0, feuds: 0, players: 0, ads: 0, label: d.toLocaleString(undefined, { month: "short", year: "numeric" }) };
            monthMap[monthKey].revenue += revenue;
            monthMap[monthKey].feuds += 1;
            monthMap[monthKey].players += players;
            monthMap[monthKey].ads += ads;

            const weekKey = getWeekKey(d);
            weekMap[weekKey] = weekMap[weekKey] || { revenue: 0, feuds: 0, players: 0, ads: 0, label: weekKey };
            weekMap[weekKey].revenue += revenue;
            weekMap[weekKey].feuds += 1;
            weekMap[weekKey].players += players;
            weekMap[weekKey].ads += ads;
          }
        });

        const monthlySeries = Object.keys(monthMap)
          .sort()
          .map((k) => ({ period: k, label: monthMap[k].label, ...monthMap[k] }));

        const weeklySeries = Object.keys(weekMap)
          .sort()
          .map((k) => ({ period: k, label: weekMap[k].label, ...weekMap[k] }));

        let visits = [];
        try {
          const resVisits = await feudGetVisitSummary({ user_id: user.id });
          const rows = Array.isArray(resVisits) ? resVisits : resVisits?.items ?? [];
          visits = rows.map((row) => {
            const feudId = row.feud_id || row.id;
            const visitsCount = Number(row.visits || row.count || 0);
            const title =
              merged.find((f) => Number(f.id) === Number(feudId))?.title ||
              `Feud #${feudId || row.id || ""}`;
            return { feud_id: feudId, visits: visitsCount, title };
          });
        } catch (visitError) {
          // Silently handle visit summary errors - don't fail the whole analytics
          console.warn("Failed to load visit summary:", visitError);
          visits = [];
        }

        setVisitSummary(visits);

        if (!cancelled)
          setAnalyticsData({ totalFeuds, totalRevenue, totalPlayers, totalAds, byStatus, avgOriginalPrice, monthlySeries, weeklySeries });
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoadingAnalytics(false);
      }
    }

    if (filter.id === "analytics") {
      setFeuds([]);
      loadAnalytics();
    } else {
      setAnalyticsData(null);
      setVisitSummary([]);
      loadFeuds();
    }

    return () => {
      cancelled = true;
    };
  }, [user, filter, hideId]);

  const profileImage = useMemo(() => {
    const resolved = resolveImageUrl(user?.profile_picture);
    console.log("Profile picture data:", user?.profile_picture);
    console.log("Resolved profile image URL:", resolved);
    return resolved;
  }, [user?.profile_picture]);
  const username = useMemo(() => user?.username || user?.email || "", [user]);
  const displayUsername = useMemo(() => {
    if (!user) return "";
    const candidates = [
      user.username,
      user.user_name,
      user.handle,
      user.name,
      user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : null,
      user.email ? String(user.email).split("@")[0] : null,
      user.id ? String(user.id) : null,
    ];
    const pick = candidates.find((c) => c !== undefined && c !== null && String(c).trim() !== "");
    return pick ? String(pick).replace(/^@/, "") : "";
  }, [user]);
  const gameTitleMap = useMemo(() => {
    const map = new Map();
    (games || []).forEach((g) => {
      if (g?.id != null) map.set(Number(g.id), g.title || g.name || "Game");
    });
    return map;
  }, [games]);

  useEffect(() => {
    const missingIds = Array.from(
      new Set(
        feuds
          .map((f) => (f?.game_id != null ? Number(f.game_id) : null))
          .filter((id) => id && !gameTitleMap.has(id))
      )
    );
    if (missingIds.length === 0) return;
    let cancelled = false;
    async function fetchMissingGames() {
      try {
        const results = await Promise.all(
          missingIds.map(async (id) => {
            try {
              return await gameLibraryGetById(id);
            } catch {
              return null;
            }
          })
        );
        if (cancelled) return;
        setGames((prev) => {
          const existing = new Set(prev.map((g) => Number(g.id)));
          const next = [...prev];
          results.forEach((g) => {
            if (g && g.id != null && !existing.has(Number(g.id))) {
              next.push(g);
              existing.add(Number(g.id));
            }
          });
          return next;
        });
      } catch {
        // ignore
      }
    }
    fetchMissingGames();
    return () => {
      cancelled = true;
    };
  }, [feuds, gameTitleMap]);

  const handleEdit = (feudId) => {
    setMenuOpenId(null);
    navigate(`/create/${feudId}`);
  };

  const handleOpenCancel = (feud) => {
    setMenuOpenId(null);
    setCancelTarget(feud);
  };

  const handleClone = (feud) => {
    setMenuOpenId(null);
    navigate(`/create`, { state: { cloneFrom: feud } });
  };

  const handleConfirmDelete = async (feud) => {
    setMenuOpenId(null);
    setError(null);
      try {
        if (!feud || feud.id == null) return;
        try {
          // Attempt backend DELETE first (if supported)
          await feudDelete(feud.id);
          setFeuds((prev) => prev.filter((item) => item.id !== feud.id));
          hideId(feud.id);
          return;
        } catch (delErr) {
          console.error("feudDelete failed, falling back:", delErr);
          // Fallback: try marking as 'deleted' to hide from lists
          try {
            await feudUpdate(feud.id, { status: "deleted", delete_at: new Date().toISOString() });
            setFeuds((prev) => prev.filter((item) => item.id !== feud.id));
            hideId(feud.id);
            return;
          } catch (updErr) {
            console.error("Fallback 'deleted' update failed:", updErr);
            // Final fallback: mark cancelled and schedule purge
            try {
              await feudUpdate(feud.id, { status: "cancelled", delete_at: scheduleDeleteAt(30) });
              setFeuds((prev) => prev.filter((item) => item.id !== feud.id));
              hideId(feud.id);
              return;
            } catch (finalErr) {
              console.error("Final fallback update failed:", finalErr);
              throw finalErr;
            }
          }
        }
      } catch (err) {
        console.error("handleConfirmDelete error:", err);
        setError(err);
      }
  };

  const handleCloseCancel = () => {
    setCancelTarget(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    setError(null);
    try {
      const ref = cancelTarget.slug || cancelTarget.id;
      await feudCancel(ref);
      setFeuds((prev) => prev.filter((item) => item.id !== cancelTarget.id));
      const closedFilter = STATUS_FILTERS.find((f) => f.id === "closed");
      if (closedFilter) setFilter(closedFilter);
      try {
        // schedule backend purge 30 days from now
        await feudUpdate(cancelTarget.id, { delete_at: scheduleDeleteAt(30) });
      } catch (e) {
        // ignore scheduling failures
        console.error("Failed to schedule delete_at for cancelled feud", cancelTarget.id, e);
      }
      setCancelTarget(null);
    } catch (err) {
      console.error("handleConfirmCancel error:", err);
      setError(err);
    } finally {
      setCanceling(false);
    }
  };

  function ChartLine({ data = [], valueKey = "revenue" }) {
    if (!data || data.length === 0) return <div className="text-sm text-gray-500">No data</div>;
    const values = data.map((d) => Number(d[valueKey] || 0));
    const labels = data.map((d) => d.label || d.period);
    const max = Math.max(...values) || 1;
    const w = Math.min(900, Math.max(300, labels.length * 60));
    const h = 180;
    const pad = 30;
    const points = values
      .map((v, i) => {
        const x = pad + (i * (w - pad * 2)) / Math.max(1, labels.length - 1);
        const y = h - pad - (v / max) * (h - pad * 2);
        return `${x},${y}`;
      })
      .join(" ");
    return (
      <div className="overflow-x-auto">
        <svg width={w} height={h} className="w-full">
          <polyline fill="none" stroke="#fb923c" strokeWidth="2" points={points} strokeLinejoin="round" strokeLinecap="round" />
          {values.map((v, i) => {
            const x = pad + (i * (w - pad * 2)) / Math.max(1, labels.length - 1);
            const y = h - pad - (v / max) * (h - pad * 2);
            return <circle key={i} cx={x} cy={y} r={3} fill="#fb923c" />;
          })}
        </svg>
        <div className="mt-2 flex gap-2 overflow-x-auto">
          {labels.map((l, i) => (
            <div key={i} className="text-xs text-gray-500 w-[60px] text-center">
              {l}
            </div>
          ))}
        </div>
      </div>
    );
  }

  function ChartBar({ data = [], valueKey = "players" }) {
    if (!data || data.length === 0) return <div className="text-sm text-gray-500">No data</div>;
    const values = data.map((d) => Number(d[valueKey] || 0));
    const labels = data.map((d) => d.label || d.period);
    const max = Math.max(...values) || 1;
    return (
      <div className="overflow-x-auto">
        <div className="flex items-end gap-2 h-40">
          {values.map((v, i) => {
            const hPct = (v / max) * 100;
            return (
              <div key={i} className="flex-0 w-8 text-center">
                <div className="mx-auto mb-1 h-full flex items-end justify-center">
                  <div style={{ height: `${hPct}%` }} className="w-6 bg-orange-400 rounded-t-md" />
                </div>
                <div className="text-xs text-gray-500 mt-2">{labels[i]}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (loading && !user) return <Loading />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <div className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div
                  className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-orange-200 bg-white shadow-md cursor-pointer group"
                  role="button"
                  tabIndex={0}
                  onClick={handleAvatarClick}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleAvatarClick();
                    }
                  }}
                >
                  {uploadingAvatar ? (
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                    </div>
                  ) : profileImage ? (
                    <img src={profileImage} alt={username || "Profile"} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-gray-400 group-hover:text-orange-500 transition-colors">
                      <Upload className="h-5 w-5 mb-1" />
                      <span className="text-[10px]">Upload</span>
                    </div>
                  )}
                  {profileImage && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="text-white text-xs font-medium">View</span>
                    </div>
                  )}
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">@{displayUsername}</div>
                <div className="mt-1 text-sm text-gray-600">Seller Dashboard</div>
                {avatarError && <div className="mt-1 text-xs text-red-600">{avatarError}</div>}
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-1 border-b border-gray-200">
            {STATUS_FILTERS.map((option) => {
              const isActive = option.id === filter.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 ${
                    isActive
                      ? "border-orange-500 text-orange-600"
                      : "border-transparent text-gray-600 hover:text-gray-900"
                  }`}
                  aria-current={isActive ? "true" : "false"}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {error && <ErrorAlert error={error} />}
        {filter.id === "analytics" ? (
          <div className="space-y-6">
            {loadingAnalytics && <Loading />}
            {!loadingAnalytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total FEUDs</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalFeudsDisplay}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Net Revenue</div>
                        <div className="mt-3">{renderRevenueTotals(revenueTotalsByCurrency)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Players</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalPlayersDisplay}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Visits</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalVisitsDisplay}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-gray-900">FEUD visits</div>
                    <div className="text-2xl font-bold text-gray-900">{totalVisitsDisplay}</div>
                  </div>
                  <div className="mt-1 text-xs text-gray-500">Total visits recorded across all your feuds.</div>
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-2">By listing</div>
                    {visitSummary.length === 0 ? (
                      <div className="text-sm text-gray-500">No visit data yet.</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Feud</th>
                              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Visits</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 bg-white">
                            {visitSummary.map((row) => (
                              <tr key={row.feud_id || row.title}>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.title || `Feud #${row.feud_id}`}</td>
                                <td className="px-4 py-2 text-sm text-gray-900">{row.visits ?? row.count ?? 0}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-semibold text-gray-900">View Period</div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setViewMode("monthly")}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                          viewMode === "monthly"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        onClick={() => setViewMode("weekly")}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                          viewMode === "weekly"
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        Weekly
                      </button>
                    </div>
                  </div>
                  {/* Break-even display removed */}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="mb-4">
                      <div className="text-sm font-bold text-gray-900">Revenue Over Time</div>
                      <div className="text-xs text-gray-500">{viewMode === "monthly" ? "Monthly" : "Weekly"} breakdown</div>
                    </div>
                    <ChartLine
                      data={viewMode === "monthly" ? (analyticsData?.monthlySeries || []) : (analyticsData?.weeklySeries || [])}
                      valueKey="revenue"
                    />
                  </div>

                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="mb-4">
                      <div className="text-sm font-bold text-gray-900">Players per Period</div>
                      <div className="text-xs text-gray-500">{viewMode === "monthly" ? "Monthly" : "Weekly"} breakdown</div>
                    </div>
                    <ChartBar data={viewMode === "monthly" ? (analyticsData?.monthlySeries || []) : (analyticsData?.weeklySeries || [])} valueKey="players" />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Profit per FEUD</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">
                      {formatMoney(avgProfitPerFeudDisplay, "usd")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Players per FEUD</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">{avgPlayersPerFeudDisplay.toFixed(1)}</div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">FEUDs Completed</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">{completedFeudsDisplay}</div>
                  </div>
                </div>
              </div>
            )}

            {!loadingAnalytics && !analyticsData && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total FEUDs</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalFeudsDisplay}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Net Revenue</div>
                        <div className="mt-3">{renderRevenueTotals(revenueTotalsByCurrency)}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Players</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalPlayersDisplay}</div>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Total Visits</div>
                        <div className="mt-3 text-3xl font-bold text-gray-900">{totalVisitsDisplay}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className="text-sm font-semibold text-gray-900">View Period</div>
                    <div className="flex items-center gap-2">
                      <button className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-600">Monthly</button>
                      <button className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-600">Weekly</button>
                    </div>
                  </div>
                  {/* Break-even display removed (no analytics data) */}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-4">
                      <div className="text-sm font-bold text-gray-900">Revenue Over Time</div>
                      <div className="text-xs text-gray-500">No data yet</div>
                    </div>
                    <div className="h-40 flex items-center justify-center text-sm text-gray-400">No revenue data available</div>
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="mb-4">
                      <div className="text-sm font-bold text-gray-900">Players per Period</div>
                      <div className="text-xs text-gray-500">No data yet</div>
                    </div>
                    <div className="h-40 flex items-center justify-center text-sm text-gray-400">No player data available</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Profit per FEUD</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">
                      {formatMoney(avgProfitPerFeudDisplay, "usd")}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Avg Players per FEUD</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">{avgPlayersPerFeudDisplay.toFixed(1)}</div>
                  </div>
                  <div className="rounded-xl bg-white p-6 shadow-sm">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">FEUDs Completed</div>
                    <div className="mt-3 text-2xl font-bold text-gray-900">{completedFeudsDisplay}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            {loadingFeuds && <Loading />}
            {!loadingFeuds && feuds.length === 0 && (
              <div className="rounded-xl bg-white px-6 py-8 text-center text-sm text-gray-600 shadow-sm">
                <p className="text-base text-gray-800">No feuds found for this filter.</p>
              </div>
            )}
            <div className="grid gap-4">
              {feuds.map((feud) => {
                const media = Array.isArray(feud.item_media) ? feud.item_media : [];
                const firstMedia = media.find(Boolean);
                const mediaUrl = firstMedia ? resolveImageUrl(firstMedia) : null;
    const feudPath = feud.slug || feud.id;
    const feudPublicUrl = buildFeudUrl(feudPath);
                const gameTitle =
                  feud?.game?.title ||
                  feud?.game_title ||
                  feud?.game_name ||
                  gameTitleMap.get(Number(feud.game_id)) ||
                  "Game title unavailable";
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
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/feud/${feudPath}`}
                              className="text-sm font-bold text-orange-600 hover:text-orange-700 hover:underline"
                            >
                              {feud.title}
                            </Link>
                            {filter.id === "active" && (
                              <>
                                <a
                                  href={`/feud/${feudPath}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-4 w-4 items-center justify-center text-gray-500 hover:text-gray-700"
                                  aria-label="Open public feud"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700">
                                  <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                                  Live
                                </span>
                              </>
                            )}
                          </div>
                          <div
                            className="mt-1 text-xs text-gray-600 line-clamp-2"
                            dangerouslySetInnerHTML={{ __html: feud.description || "" }}
                          />
                          <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-600">
                            <span>
                              <span className="font-semibold text-gray-700">Game:</span> {gameTitle}
                            </span>
                            <span>
                              <span className="font-semibold text-gray-700">Entry:</span>{" "}
                              {formatMoney(feud.entry_fee_amount ?? 0, feud.entry_fee_currency || "usd")}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-4 text-xs font-medium">
                              <span className="text-blue-700">Players: {feud.players_count ?? 0}</span>
                              <span className="text-green-700">
                                Revenue: {formatMoney(feud.revenue_amount ?? 0, feud.revenue_currency || feud.entry_fee_currency || "usd")}
                              </span>
                            </div>
                          {filter.id === "active" && (
                            <div className="mt-3 flex items-center gap-3">
                              <div className="min-w-0 flex-1 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs leading-snug text-gray-700">
                                <span className="block truncate">{feudPublicUrl}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyFeudUrl(feudPath, feud.id)}
                                className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 transition-colors hover:border-gray-400 hover:bg-gray-50"
                              >
                                {copiedFeudId === feud.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                {copiedFeudId === feud.id ? "Copied" : "Copy"}
                              </button>
                            </div>
                          )}
                            {filter.id === "closed" && (
                              (() => {
                                const resolvedDeleteAt = (() => {
                                  if (feud?.delete_at) return feud.delete_at;
                                  const closedMs = getClosedTimeMs(feud);
                                  if (!closedMs) return null;
                                  return new Date(closedMs + 30 * 24 * 60 * 60 * 1000).toISOString();
                                })();
                                const remaining = (() => {
                                  try {
                                    return resolvedDeleteAt ? Date.parse(resolvedDeleteAt) - now : null;
                                  } catch (_) {
                                    return null;
                                  }
                                })();
                                return (
                                  <div className="mt-2 text-xs text-gray-500">
                                    {remaining != null && remaining > 0
                                      ? `Removes in ${formatDuration(remaining)}`
                                      : resolvedDeleteAt
                                      ? "Pending removal"
                                      : "No removal scheduled"}
                                  </div>
                                );
                              })()
                            )}
                        </div>
                      </div>
                    </div>

                    <div className="absolute top-4 right-4">
                      <button
                        type="button"
                        onClick={() => setMenuOpenId(menuOpenId === feud.id ? null : feud.id)}
                        className="inline-flex items-center justify-center rounded-lg p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                        aria-label="Open feud actions"
                      >
                        <MoreVertical className="h-5 w-5" />
                      </button>
                      {menuOpenId === feud.id && (
                        <>
                          <div className="absolute right-0 top-10 z-20 w-40 rounded-lg bg-white shadow-md">
                            {filter.id === "closed" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleClone(feud)}
                                  className="w-full px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                  Clone
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmDelete(feud)}
                                  className="w-full border-t border-gray-200 px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                                >
                                  Delete
                                </button>
                              </>
                            ) : (
                              <>
                                {feud.status === "active" && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(feud.id)}
                                      className="w-full px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleClone(feud)}
                                      className="w-full border-t border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    >
                                      Clone
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenCancel(feud)}
                                  className={`w-full ${feud.status === "active" ? "border-t border-gray-200" : ""} px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50`}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            className="fixed inset-0 z-10 cursor-default"
                            onClick={() => setMenuOpenId(null)}
                            aria-label="Close feud actions"
                          />
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Avatar View/Edit Modal */}
      {showAvatarModal && profileImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setShowAvatarModal(false)}
            aria-label="Close avatar modal"
          />
          <div className="relative z-50 flex flex-col items-center">
            {/* Large profile image */}
            <div className="relative mb-6">
              <img
                src={profileImage}
                alt={username || "Profile"}
                className="max-h-[70vh] max-w-[90vw] rounded-2xl shadow-2xl object-contain"
              />
              {/* Close button */}
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            {/* Action buttons */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleEditAvatarClick}
                disabled={uploadingAvatar}
                className="flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-lg"
              >
                {uploadingAvatar ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Pencil className="h-4 w-4" />
                    Change Photo
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleAvatarDelete}
                disabled={deletingAvatar || uploadingAvatar}
                className="flex items-center gap-2 rounded-lg bg-red-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-lg"
              >
                {deletingAvatar ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete Photo
                  </>
                )}
              </button>
            </div>
            
            {avatarError && (
              <div className="mt-4 rounded-lg bg-red-100 px-4 py-2 text-sm text-red-700">
                {avatarError}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleCloseCancel}
            aria-label="Close cancel dialog"
          />
          <div className="relative z-50 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Cancel this FEUD?</h2>
              <p className="mt-3 text-sm text-gray-600 leading-relaxed">
                This action is irreversible. All players who purchased a game pass for this FEUD will be refunded immediately.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseCancel}
                className="rounded-lg border border-gray-200 px-6 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Keep FEUD
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={canceling}
                className="rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {canceling ? "Cancelling..." : "Confirm Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
