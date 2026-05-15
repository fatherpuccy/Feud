import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Trophy, Clock3, ArrowLeft, Camera, Pencil, X, Loader2, Store } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { feudGetList, feudGetByRef } from "../api/feudMarketplaceService";
import { feudGamingPlatformUploadPOST } from "../api/feudgamingplatformService";
import { authenticationUserUpdateProfilePATCH } from "../api/authenticationService";
import { useAuth } from "../hooks/useAuth";
import resolveImageUrl from "../lib/resolveImageUrl";
import { BeanheadAvatar } from "../components/BeanheadAvatar";

// ─── helpers ─────────────────────────────────────────────────────────────────

function parseTimestampMs(value) {
  if (value == null) return null;
  if (typeof value === "number") {
    const abs = Math.abs(value);
    if (abs >= 1e18) return Math.round(value / 1e6);
    if (abs >= 1e15) return Math.round(value / 1e3);
    if (abs >= 1e12) return Math.round(value);
    return Math.round(value * 1000);
  }
  if (typeof value === "string") {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return parseTimestampMs(n);
    const d = new Date(value).getTime();
    return Number.isFinite(d) ? d : null;
  }
  return null;
}

function formatMoney(amount, currency = "usd") {
  if (!Number.isFinite(amount) || amount <= 0) return "Free";
  const formatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount / 100);
}

function formatBestTime(ms) {
  if (!ms || !Number.isFinite(Number(ms))) return null;
  const secs = Number(ms) / 1000;
  return `${secs.toFixed(3)}s`;
}

function timeLeft(endMs) {
  if (!endMs) return null;
  const diff = endMs - Date.now();
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function toFeudItem(raw) {
  if (!raw) return null;
  return {
    id: raw.id,
    slug: raw.slug || raw.ref || raw.id,
    title: raw.title || "Untitled Feud",
    image: resolveImageUrl(raw.primary_image || raw.item_media || raw.image) || "",
    buy: Math.round((raw.entry_fee_amount ?? raw.buy_attempt_price ?? 0) * 100),
    currency: raw.entry_fee_currency || raw.buy_attempt_currency || "usd",
    endTime: parseTimestampMs(raw.end_time),
    status: (raw.status || "active").toLowerCase(),
    best: raw.best_completion_time ?? raw.best_time_ms ?? raw.score_time_ms ?? null,
    players: Math.max(0, Number(raw.players_count ?? raw.participants_count ?? 0)),
    game: raw.game_type || raw.game_library?.title || "",
    sellerPublic: raw.seller_public || null,
  };
}

// ─── FeudCard component ───────────────────────────────────────────────────────

function FeudCard({ item }) {
  const endMs = item.endTime;
  const remaining = timeLeft(endMs);
  const isActive = item.status === "active";
  const best = formatBestTime(item.best);
  const priceLabel = formatMoney(item.buy, item.currency);

  return (
    <Link
      to={`/feud/${encodeURIComponent(item.slug || item.id)}`}
      className="group block focus:outline-none"
    >
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 280, damping: 20 }}
        className="relative flex flex-col overflow-hidden rounded-2xl bg-white border border-neutral-200 shadow-md group-focus-visible:ring-2 group-focus-visible:ring-orange-400"
      >
        {/* Image */}
        <div className="relative h-48 w-full overflow-hidden bg-neutral-100">
          {item.image ? (
            <img
              src={item.image}
              alt={item.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[11px] font-bold uppercase tracking-widest text-neutral-400">
              No image
            </div>
          )}

          {/* Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

          {/* Status badge */}
          <div className="absolute left-3 top-3">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border shadow-sm ${
                isActive
                  ? "bg-emerald-500/90 text-white border-emerald-400/30"
                  : "bg-neutral-800/80 text-white border-white/10"
              }`}
            >
              {isActive ? "Live" : item.status}
            </span>
          </div>

          {/* Time remaining */}
          {remaining && (
            <div className="absolute right-3 top-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                <Clock3 className="h-3 w-3" />
                {remaining}
              </span>
            </div>
          )}

          {/* Title overlay */}
          <div className="absolute bottom-0 left-0 w-full p-4">
            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-white drop-shadow">
              {item.title}
            </h3>
          </div>
        </div>

        {/* Details */}
        <div className="p-4">
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold text-gray-900">{priceLabel}</span>
              <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">
                entry fee
              </span>
            </div>
            {best && (
              <div className="flex flex-col items-end">
                <span className="text-[14px] font-semibold text-gray-900">{best}</span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                  <Trophy className="h-2.5 w-2.5" /> best time
                </span>
              </div>
            )}
            {!best && item.players > 0 && (
              <div className="flex flex-col items-end">
                <span className="text-[14px] font-semibold text-gray-900">{item.players}</span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">
                  players
                </span>
              </div>
            )}
          </div>
        </div>
      </motion.article>
    </Link>
  );
}

// ─── PublicHostProfile page ───────────────────────────────────────────────────

export default function PublicHostProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user: authUser, refresh: refreshAuth } = useAuth();

  const [feuds, setFeuds] = useState([]);
  const [endedFeuds, setEndedFeuds] = useState([]);
  const [hostProfile, setHostProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // edit state
  const [editingBio, setEditingBio] = useState(false);
  const [bioValue, setBioValue] = useState("");
  const [savingBio, setSavingBio] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [editError, setEditError] = useState(null);
  const [avatarError, setAvatarError] = useState(false);

  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  const numericUserId = useMemo(() => parseInt(userId, 10), [userId]);
  const isOwner = authUser?.id != null && String(authUser.id) === String(numericUserId);

  // Force light mode
  useEffect(() => {
    const root = document.documentElement;
    if (root?.classList) root.classList.remove("dark-mode");
    try { localStorage.setItem("theme", "light"); } catch (_) {}
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!Number.isFinite(numericUserId) || numericUserId <= 0) {
        setError("Invalid host ID.");
        return;
      }

      const [activeRes, endedRes, completedRes] = await Promise.all([
        feudGetList({ user_id: numericUserId, status: "active" }),
        feudGetList({ user_id: numericUserId, status: "ended" }),
        feudGetList({ user_id: numericUserId, status: "completed" }),
      ]);
      const listRaw = Array.isArray(activeRes) ? activeRes : (activeRes?.items ?? []);
      const endedRaw = [
        ...(Array.isArray(endedRes) ? endedRes : (endedRes?.items ?? [])),
        ...(Array.isArray(completedRes) ? completedRes : (completedRes?.items ?? [])),
      ];
      const activeItems = listRaw.map(toFeudItem).filter(Boolean);
      const endedItems = endedRaw.map(toFeudItem).filter(Boolean);
      setFeuds(activeItems);
      setEndedFeuds(endedItems);

      // Use first available item for profile info (prefer active feuds)
      const firstRaw = listRaw[0] ?? endedRaw[0] ?? null;
      let avatarResolved = null;
      let coverResolved = null;
      let avatarRaw = null;
      let coverRaw = null;
      let usernameResolved = `Host #${numericUserId}`;
      let verified = false;

      if (firstRaw) {
        const picRaw = firstRaw.seller_profile_picture ?? firstRaw.seller_public?.profile_picture ?? null;
        const normalizedPic = Array.isArray(picRaw) && picRaw.length > 0 ? picRaw[0] : picRaw;
        avatarRaw = normalizedPic ?? null;
        avatarResolved = normalizedPic ? resolveImageUrl(normalizedPic) : null;
        const covRaw = firstRaw.seller_cover_picture ?? null;
        const normalizedCov = Array.isArray(covRaw) && covRaw.length > 0 ? covRaw[0] : covRaw;
        coverRaw = normalizedCov ?? null;
        coverResolved = normalizedCov ? resolveImageUrl(normalizedCov) : null;
        usernameResolved = firstRaw.seller_name || firstRaw.seller_public?.username || `Host #${numericUserId}`;
        verified = Boolean(firstRaw.seller_verified || firstRaw.seller_public?.is_verified);
      }

      let about = "";
      let cover = coverResolved;
      const firstSlug = firstRaw?.slug || firstRaw?.ref || (firstRaw?.id ? String(firstRaw.id) : null);
      if (firstSlug) {
        try {
          const detail = await feudGetByRef(firstSlug);
          const sp = detail?.seller_public ?? detail?.user ?? {};
          // Feud detail has a dedicated db.get for the user — always prefer its values
          const picRaw2 = sp.profile_picture;
          const norm2 = Array.isArray(picRaw2) && picRaw2.length > 0 ? picRaw2[0] : picRaw2;
          if (norm2) {
            avatarRaw = norm2;
            avatarResolved = resolveImageUrl(norm2);
          }
          if (usernameResolved === `Host #${numericUserId}`) {
            usernameResolved = sp.username || sp.name || usernameResolved;
          }
          about = sp.about_me || sp.bio || "";
          const spCovRaw = sp.cover_picture;
          const normCov = Array.isArray(spCovRaw) && spCovRaw.length > 0 ? spCovRaw[0] : spCovRaw;
          if (normCov) {
            coverRaw = normCov;
            cover = resolveImageUrl(normCov);
          }
          verified = verified || Boolean(sp.is_verified || sp.verified);
        } catch (_) {}
      }

      setHostProfile({ id: numericUserId, username: usernameResolved, avatar: avatarResolved, avatarRaw, cover, coverRaw, about, verified });
      setBioValue(about);
    } catch (e) {
      setError(e?.message || "Failed to load host profile.");
    } finally {
      setLoading(false);
    }
  }, [numericUserId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── upload helper ──────────────────────────────────────────────────────────
  const uploadFile = useCallback(async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return await feudGamingPlatformUploadPOST({ data: fd });
  }, []);

  // ── handle avatar change ───────────────────────────────────────────────────
  const handleAvatarChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploadingAvatar(true);
    setEditError(null);
    try {
      const uploaded = await uploadFile(file);
      // Always send both fields so neither is ever accidentally cleared on the server
      await authenticationUserUpdateProfilePATCH({
        data: {
          profile_picture: uploaded,
          cover_picture: hostProfile?.coverRaw ?? null,
        },
      });
      await refreshAuth();
      const newUrl = resolveImageUrl(uploaded) || resolveImageUrl(uploaded?.url) || null;
      setAvatarError(false);
      setHostProfile((prev) => prev ? { ...prev, avatar: newUrl, avatarRaw: uploaded } : prev);
    } catch (err) {
      setEditError(err?.message || "Failed to update profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  }, [uploadFile, refreshAuth, hostProfile]);

  // ── handle cover change ────────────────────────────────────────────────────
  const handleCoverChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setUploadingCover(true);
    setEditError(null);
    try {
      const uploaded = await uploadFile(file);
      // Always send both fields so neither is ever accidentally cleared on the server
      await authenticationUserUpdateProfilePATCH({
        data: {
          cover_picture: uploaded,
          profile_picture: hostProfile?.avatarRaw ?? null,
        },
      });
      const newUrl = resolveImageUrl(uploaded) || resolveImageUrl(uploaded?.url) || null;
      setHostProfile((prev) => prev ? { ...prev, cover: newUrl, coverRaw: uploaded } : prev);
    } catch (err) {
      setEditError(err?.message || "Failed to update cover picture.");
    } finally {
      setUploadingCover(false);
    }
  }, [uploadFile, hostProfile]);

  // ── handle bio save ────────────────────────────────────────────────────────
  const handleBioSave = useCallback(async () => {
    setSavingBio(true);
    setEditError(null);
    try {
      await authenticationUserUpdateProfilePATCH({ data: { about_me: bioValue, bio: bioValue } });
      await refreshAuth();
      setHostProfile((prev) => prev ? { ...prev, about: bioValue } : prev);
      setEditingBio(false);
    } catch (err) {
      setEditError(err?.message || "Failed to save bio.");
    } finally {
      setSavingBio(false);
    }
  }, [bioValue, refreshAuth]);

  // ── derived display values ─────────────────────────────────────────────────
  const avatarUrl = (!avatarError && hostProfile?.avatar) ? hostProfile.avatar : null;
  const coverUrl = hostProfile?.cover || null;
  const username = hostProfile?.username || "";
  const about = hostProfile?.about || "";
  const verified = hostProfile != null; // all hosts on this page are verified hosts on Feud

  const gradientIndex = useMemo(() => (parseInt(userId, 10) || 0) % 6, [userId]);
  const gradients = [
    "from-violet-600 via-purple-500 to-indigo-700",
    "from-orange-500 via-rose-500 to-pink-600",
    "from-emerald-500 via-teal-500 to-cyan-600",
    "from-blue-600 via-sky-500 to-cyan-500",
    "from-amber-500 via-orange-500 to-rose-500",
    "from-slate-600 via-gray-500 to-zinc-700",
  ];
  const gradientClass = gradients[gradientIndex];

  // ── loading / error screens ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f7f4] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-700" />
          <p className="text-sm text-neutral-500 uppercase tracking-widest">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f8f7f4] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-neutral-700 font-medium mb-4">{error}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={fetchData}
              className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-neutral-800 transition-colors"
            >
              Retry
            </button>
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 uppercase tracking-widest">
              <ArrowLeft className="h-4 w-4" /> Back to marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hostProfile) {
    return (
      <div className="min-h-screen bg-[#f8f7f4] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <p className="text-neutral-700 font-medium mb-4">Host not found.</p>
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 uppercase tracking-widest">
            <ArrowLeft className="h-4 w-4" /> Back to marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f7f4]">
      {/* hidden file inputs */}
      <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
      <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />

      {/* ── edit error toast ── */}
      <AnimatePresence>
        {editError && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-xl bg-red-600 px-5 py-3 text-sm font-medium text-white shadow-xl"
          >
            {editError}
            <button onClick={() => setEditError(null)} className="ml-1 opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Hero / Cover ── */}
      <div className="relative w-full">
        <div
          className={`relative w-full overflow-hidden ${coverUrl ? "" : `bg-gradient-to-br ${gradientClass}`}`}
          style={{ height: "240px" }}
        >
          {coverUrl && <img src={coverUrl} alt="Cover" className="h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-black/20" />

          {/* Back link */}
          <div className="absolute top-4 left-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center rounded-full bg-black/40 p-2 text-white backdrop-blur-md hover:bg-black/60 transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          </div>

          {/* Marketplace link — top right of cover */}
          <div className="absolute top-4 right-4">
            <Link
              to="/marketplace"
              aria-label="Browse Marketplace"
              className="inline-flex items-center justify-center rounded-full bg-black/40 p-2 text-white backdrop-blur-md hover:bg-black/60 transition-colors"
            >
              <Store className="h-4 w-4" />
            </Link>
          </div>

          {/* Edit cover button — owner only */}
          {isOwner && (
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white backdrop-blur-md hover:bg-black/70 transition-colors disabled:opacity-60"
            >
              {uploadingCover ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
              {uploadingCover ? "Uploading…" : "Edit Cover"}
            </button>
          )}
        </div>
      </div>

      {/* ── Profile header: avatar + username in one flex row, avatar overlaps cover via -mt ── */}
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between -mt-12">
          {/* Left: avatar + username */}
          <div className="flex items-end gap-4">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={username}
                  className="h-32 w-32 rounded-full object-cover ring-4 ring-white shadow-xl"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <div className="h-32 w-32 rounded-full ring-4 ring-white shadow-xl overflow-hidden bg-neutral-200">
                  <BeanheadAvatar username={username} size={128} />
                </div>
              )}

              {isOwner && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-0 left-0 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white ring-2 ring-white hover:bg-black transition-colors disabled:opacity-60"
                  title="Change profile picture"
                >
                  {uploadingAvatar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                </button>
              )}
            </div>

            {/* Username + subtitle — aligned to bottom of avatar */}
            <div className="pb-2">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-light tracking-tight text-neutral-900">
                  @{username.replace(/^@/, "")}
                </h1>
                {verified && (
                  <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
                    <path d="M11 1.5l2.09 2.91 3.41-.5.5 3.41L20 9.5l-1.5 1.5L20 12.5l-3 1.59-.5 3.41-3.41-.5L11 20.5l-2.09-2.91-3.41.5-.5-3.41L2 13l1.5-1.5L2 10l3-1.59.5-3.41 3.41.5L11 1.5z" fill="#f97316"/>
                    <path d="M11 1.5l2.09 2.91 3.41-.5.5 3.41L20 9.5l-1.5 1.5L20 12.5l-3 1.59-.5 3.41-3.41-.5L11 20.5l-2.09-2.91-3.41.5-.5-3.41L2 13l1.5-1.5L2 10l3-1.59.5-3.41 3.41.5L11 1.5z" fill="url(#og)" fillOpacity="0.15"/>
                    <defs>
                      <linearGradient id="og" x1="2" y1="1.5" x2="20" y2="20.5" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#fff"/>
                      </linearGradient>
                    </defs>
                    <polyline points="7.5,11 10,13.5 14.5,9" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                  </svg>
                )}
              </div>
              <div className="mt-0.5 text-[11px] uppercase tracking-widest text-neutral-400">Host on Feud</div>
            </div>
          </div>

          <div className="pb-2" />
        </div>

        {/* About section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-6 sm:mt-8 max-w-2xl"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">About</span>
            {isOwner && !editingBio && (
              <button
                type="button"
                onClick={() => { setBioValue(about); setEditingBio(true); }}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400 hover:text-neutral-700 transition-colors"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            )}
          </div>

          <AnimatePresence mode="wait">
            {editingBio ? (
              <motion.div
                key="editing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <textarea
                  autoFocus
                  value={bioValue}
                  onChange={(e) => setBioValue(e.target.value)}
                  rows={4}
                  className="w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[15px] text-neutral-800 font-light leading-relaxed focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 resize-none shadow-sm"
                  placeholder="Tell the world about yourself…"
                />
                <div className="mt-2.5 flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingBio(false)}
                    className="rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-400 hover:text-neutral-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={savingBio}
                    onClick={handleBioSave}
                    className="inline-flex items-center gap-1.5 rounded-full bg-black px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-neutral-800 transition-colors disabled:opacity-60"
                  >
                    {savingBio ? <><Loader2 className="h-3 w-3 animate-spin" /> Saving…</> : "Save"}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="display" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {about ? (
                  <p className="text-[15px] leading-[1.75] text-neutral-600 font-light whitespace-pre-wrap">
                    {about}
                  </p>
                ) : (
                  <p className="text-[14px] text-neutral-400 font-light italic">
                    {isOwner ? "Click Edit to add a bio." : "No bio yet."}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Active Feuds */}
        <div className="mt-8 sm:mt-10 pb-16">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-light tracking-tight text-neutral-900 uppercase tracking-widest">Active Feuds</h2>
              {feuds.length > 0 && (
                <p className="mt-0.5 text-[11px] text-neutral-400 uppercase tracking-widest">
                  {feuds.length} active {feuds.length === 1 ? "feud" : "feuds"}
                </p>
              )}
            </div>
          </div>

          {feuds.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-black/8 bg-white/60 p-12 text-center">
              <p className="text-neutral-500 font-light">No active Feuds at the moment.</p>
              <Link to="/" className="mt-4 inline-block text-[11px] font-bold uppercase tracking-widest text-neutral-400 hover:text-neutral-700 transition-colors">
                Browse all Feuds →
              </Link>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {feuds.map((feud, i) => (
                <motion.div key={feud.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.07 }}>
                  <FeudCard item={feud} />
                </motion.div>
              ))}
            </div>
          )}

          {/* Ended Feuds */}
          {endedFeuds.length > 0 && (
            <div className="mt-10">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-light tracking-tight text-neutral-900 uppercase tracking-widest">Ended Feuds</h2>
                  <p className="mt-0.5 text-[11px] text-neutral-400 uppercase tracking-widest">
                    {endedFeuds.length} ended {endedFeuds.length === 1 ? "feud" : "feuds"}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 opacity-80">
                {endedFeuds.map((feud, i) => (
                  <motion.div key={feud.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.07 }}>
                    <FeudCard item={feud} />
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-black/8 bg-white/50 py-8 text-center">
        <p className="text-[10px] uppercase tracking-widest text-neutral-400">© 2026 Feud Platform. All rights reserved.</p>
      </div>
    </div>
  );
}

