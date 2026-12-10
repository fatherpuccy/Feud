import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreVertical, ExternalLink, Copy, Check, X, Pencil, Trash2, Upload, ChevronDown, Users, Activity, Eye, Sparkles, DollarSign } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";
import { feudCancel, feudGetList, feudUpdate, feudDelete, feudGetStats, gameLibraryGetById, gameLibraryList } from "../api/feudMarketplaceService";
import { authenticationUserUpdateProfilePATCH } from "../api/authenticationService";
import { feudGamingPlatformUploadPOST } from "../api/feudgamingplatformService";
import resolveImageUrl, { isVideoMedia, photoUrl } from "../lib/resolveImageUrl";
import VideoThumb from "../components/VideoThumb";
import { publicOrigin } from "../lib/nativeApp";
import ReferredHostsTab from "../components/profile/ReferredHostsTab";


const ACTIVE_STATUSES = ["active"];
const CLOSED_STATUSES = ["completed", "cancelled", "ended"];

const STATUS_FILTERS = [
  { id: "active", label: "Active", statuses: ACTIVE_STATUSES },
  { id: "closed", label: "Closed", statuses: CLOSED_STATUSES },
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

export default function Profile() {
  const navigate = useNavigate();
  const { user, loading, refresh, setUser } = useAuth();
  const [filter, setFilter] = useState(STATUS_FILTERS[0]);
  const [showReferrals, setShowReferrals] = useState(false);
  const [feuds, setFeuds] = useState([]);
  const [loadingFeuds, setLoadingFeuds] = useState(false);
  const [games, setGames] = useState([]);
  const [expandedFeudId, setExpandedFeudId] = useState(null);
  const [feudStats, setFeudStats] = useState({});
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
    return await authenticationUserUpdateProfilePATCH({ data: payload });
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
    const origin = publicOrigin();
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

  const referralCode = user?.referral_code || "";
  const [referralCopied, setReferralCopied] = useState(false);

  const handleCopyReferralCode = useCallback(async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      setReferralCopied(true);
      setTimeout(() => setReferralCopied(false), 2000);
    } catch (e) {
      console.error("Failed to copy referral code", e);
    }
  }, [referralCode]);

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

    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

    if (!ALLOWED_TYPES.includes(file.type)) {
      setAvatarError("Unsupported file type. Please use JPEG, PNG, GIF, or WebP.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setAvatarError("File too large. Maximum allowed size is 10 MB.");
      return;
    }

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

      // Send a sparse PATCH payload so avatar updates cannot overwrite profile fields.
      const payload = { profile_picture: attachment };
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
      // Send only the deletion flag to avoid touching unrelated fields.
      const payload = { delete_profile_picture: true };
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
    if (!loading) refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  const fetchUserFeuds = useCallback(async (statuses = null) => {
    if (!user?.id) return [];

    const perPage = 100;
    const merged = new Map();
    const normalizedStatuses = Array.isArray(statuses) && statuses.length ? statuses : [null];
    const requestErrors = [];

    for (const status of normalizedStatuses) {
      try {
        let page = 1;
        while (true) {
          const res = await feudGetList({
            user_id: user.id,
            page,
            per_page: perPage,
            ...(status ? { status } : {}),
          });
          const batch = Array.isArray(res) ? res : res?.items ?? [];
          batch.forEach((item) => {
            if (item?.id != null && !merged.has(item.id)) merged.set(item.id, item);
          });

          const pagination = Array.isArray(res) ? null : res?.pagination;
          const total = Number(pagination?.total);
          const pageSize = Number(pagination?.page_size || perPage);
          const hasMoreFromPagination = pagination
            ? Boolean(pagination?.has_more) || (Number.isFinite(total) && page * pageSize < total)
            : null;
          const hasMore = hasMoreFromPagination == null ? batch.length >= perPage : hasMoreFromPagination;

          if (!hasMore || batch.length === 0) break;
          page += 1;
        }
      } catch (error) {
        requestErrors.push({ status: status || "all", error });
        console.error("Failed to fetch feuds for profile tab status", status || "all", error);
      }
    }

    if (merged.size === 0 && requestErrors.length === normalizedStatuses.length) {
      throw requestErrors[0]?.error || new Error("Failed to load feuds.");
    }

    return Array.from(merged.values());
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadFeuds() {
      setLoadingFeuds(true);
      setError(null);
      try {
        const merged = await fetchUserFeuds(filter.statuses);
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
            if (hadFailures) {
              console.warn(
                "Some feuds could not be closed automatically.",
                resultsClose.filter((r) => r.status === "rejected").map((r) => r.reason)
              );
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

    loadFeuds();

    return () => {
      cancelled = true;
    };
  }, [user, filter, hideId, fetchUserFeuds]);

  // Fetch per-feud analytics (players, attempts, impressions) for a single feud.
  const fetchFeudStats = useCallback(async (feud) => {
    if (!feud || feud.id == null) return;
    const ref = feud.slug || feud.id;
    try {
      const stats = await feudGetStats(ref);
      setFeudStats((prev) => ({ ...prev, [feud.id]: stats }));
    } catch (err) {
      console.error("Failed to load feud stats", feud.id, err);
    }
  }, []);

  // Toggle the analytics dropdown for a feud card.
  const toggleFeudStats = useCallback(
    (feud) => {
      if (!feud || feud.id == null) return;
      setExpandedFeudId((prev) => {
        const next = prev === feud.id ? null : feud.id;
        if (next != null) fetchFeudStats(feud);
        return next;
      });
    },
    [fetchFeudStats]
  );

  // Poll live stats every few seconds while an ACTIVE feud's dropdown is open.
  useEffect(() => {
    if (expandedFeudId == null) return;
    if (filter.id !== "active") return;
    const feud = feuds.find((f) => f.id === expandedFeudId);
    if (!feud) return;
    const intervalId = setInterval(() => {
      fetchFeudStats(feud);
    }, 5000);
    return () => clearInterval(intervalId);
  }, [expandedFeudId, filter.id, feuds, fetchFeudStats]);

  const profileImage = useMemo(() => {
    return resolveImageUrl(user?.profile_picture);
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

  if (loading && !user) return <Loading />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Host payouts reminder, pointing to the payout setup on the Settings
          page. Lives here rather than in a shared layout so it shows on the
          host dashboard only, not across the whole app. */}
      <div className="border-b border-green-200 bg-green-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-center gap-2.5 text-green-900">
            <Sparkles className="h-4 w-4 shrink-0 text-green-600" />
            <p className="text-center text-sm">
              <span className="font-semibold">Get paid from Boost sales!</span> Set up or update your
              payout details on the{" "}
              <Link to="/settings" className="font-semibold text-green-700 underline underline-offset-2 hover:text-green-800">
                Settings page
              </Link>{" "}
              to receive your earnings from the Boosts sold on your feuds.
            </p>
          </div>
        </div>
      </div>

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
                <div className="mt-1 text-sm text-gray-600">Host Dashboard</div>
                {avatarError && <div className="mt-1 text-xs text-red-600">{avatarError}</div>}
              </div>
            </div>
          </div>

          {referralCode && (
            <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50/60 p-4 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-gray-900">Refer a host, earn 5%</div>
                <p className="mt-1 text-sm text-gray-600">
                  Share your code with someone who wants to host feuds. When they enter it at signup, you earn 5% of the
                  Boost revenue from their first feud. It comes out of Feud's share, so they still keep their full 60%.
                </p>
              </div>
              <div className="mt-3 flex shrink-0 items-center gap-2 sm:mt-0">
                <span className="rounded-lg border border-orange-300 bg-white px-3 py-2 font-mono text-sm font-bold tracking-wider text-gray-900">
                  {referralCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyReferralCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {referralCopied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                  {referralCopied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center gap-1 border-b border-gray-200">
            {STATUS_FILTERS.map((option) => {
              const isActive = !showReferrals && option.id === filter.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setShowReferrals(false);
                    setFilter(option);
                  }}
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
            <button
              type="button"
              onClick={() => setShowReferrals(true)}
              className={`px-4 py-3 text-sm font-semibold transition-all border-b-2 ${
                showReferrals
                  ? "border-orange-500 text-orange-600"
                  : "border-transparent text-gray-600 hover:text-gray-900"
              }`}
              aria-current={showReferrals ? "true" : "false"}
            >
              Referrals
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {showReferrals ? (
          <ReferredHostsTab />
        ) : (
          <>
            {error && <ErrorAlert error={error} />}
            {loadingFeuds && <Loading />}
            {!loadingFeuds && feuds.length === 0 && (
              <div className="rounded-xl bg-white px-6 py-8 text-center text-sm text-gray-600 shadow-sm">
                <p className="text-base text-gray-800">No feuds found for this filter.</p>
              </div>
            )}
            <div className="grid gap-4">
              {feuds.map((feud) => {
                const media = Array.isArray(feud.item_media) ? feud.item_media : [];
                const mediaUrl = photoUrl(media) || null;
                // A FEUD with only videos shows a still from its first one.
                const videoMedia = mediaUrl ? null : media.find(isVideoMedia);
    const feudPath = feud.slug || feud.id;
    const feudPublicUrl = buildFeudUrl(feudPath);
                const gameTitle =
                  feud?.game?.title ||
                  feud?.game_title ||
                  feud?.game_name ||
                  gameTitleMap.get(Number(feud.game_id)) ||
                  "Game title unavailable";
                return (
                  <div key={feud.id} className="min-w-0 rounded-xl bg-white p-4 shadow-sm hover:shadow-md transition-shadow relative group">
                    <div className="flex gap-3 items-start">
                      <div className="flex gap-3 items-start flex-1 min-w-0">
                        <div className="h-20 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
                          {mediaUrl ? (
                            <img src={mediaUrl} alt={feud.title} className="h-full w-full object-cover" />
                          ) : videoMedia && resolveImageUrl(videoMedia) ? (
                            <VideoThumb url={resolveImageUrl(videoMedia)} type={videoMedia.type || videoMedia.mime} alt={feud.title} />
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
                          <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                            {String(feud.description || "")}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-600">
                            <span>
                              <span className="font-semibold text-gray-700">Game:</span> {gameTitle}
                            </span>

                          </div>
                          <div className="mt-1 flex flex-wrap gap-4 text-xs font-medium">
                              <span className="text-blue-700">Players: {getFeudPlayerCount(feud)}</span>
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

                    {(() => {
                      const stats = feudStats[feud.id];
                      const isExpanded = expandedFeudId === feud.id;
                      const isLive = filter.id === "active";
                      const playersValue = stats?.players_count ?? getFeudPlayerCount(feud);
                      const attemptsValue = stats?.attempts_count ?? feud.attempts_count ?? 0;
                      const impressionsValue = stats?.impressions_count ?? feud.impressions_count ?? 0;
                      // Host's 60% share, computed server-side in cents: recorded earnings after
                      // Stripe's fee (settlement currency) once payouts are live, else a gross estimate
                      const hostRevenueCents = Number(stats?.revenue_cents ?? stats?.host_revenue_cents ?? 0) || 0;
                      const revenueCurrency = String(stats?.revenue_currency || "usd").toUpperCase();
                      const revenueValue = (hostRevenueCents / 100).toLocaleString("en-US", {
                        style: "currency",
                        currency: revenueCurrency,
                      });
                      return (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => toggleFeudStats(feud)}
                            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                            aria-expanded={isExpanded}
                          >
                            <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                            Analytics
                          </button>
                          {isExpanded && (
                            <div className="mt-2 grid grid-cols-1 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:grid-cols-4">
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-blue-600" />
                                <div>
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Players</div>
                                  <div className="text-sm font-bold text-gray-900">{playersValue}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-orange-600" />
                                <div>
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Attempts</div>
                                  <div className="text-sm font-bold text-gray-900">{attemptsValue}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Eye className="h-4 w-4 text-green-600" />
                                <div>
                                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                                    Impressions
                                    {isLive && (
                                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-green-700">
                                        <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                                        Live
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-sm font-bold text-gray-900">{impressionsValue}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-4 w-4 text-emerald-600" />
                                <div>
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Revenue</div>
                                  <div className="text-sm font-bold text-gray-900">{revenueValue}</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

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
                This action is irreversible.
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
