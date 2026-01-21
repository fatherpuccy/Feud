import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Pencil, X, ChevronLeft, ChevronRight } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetById,
  feudGetLeaderboard,
  feudTrackVisit,
  feudValidateReferral,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { cn } from "../lib/utils";
import { useAuth } from "../hooks/useAuth";
import { getPlayUrl } from "../lib/gamePlayUrl";
import { Footer } from "../components/ui/footer";
import AuroraBackground from "../components/AuroraBackground";
import { HoverBorderGradient } from "../components/ui/hover-border-gradient";

const formatDateTime = (value) => {
  if (!value) return "TBA";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString();
};

const formatTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const seconds = n / 1000;
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return `${minutes}m ${rem.toFixed(2)}s`;
  }
  return `${seconds.toFixed(2)}s`;
};

const isVideoAttachment = (attachment) => {
  if (!attachment) return false;
  const t = attachment.type || attachment.mime || "";
  return t.startsWith("video/");
};

const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path);
};


const VISIT_SESSION_KEY = "feud_visit_session_id";

const getVisitSessionId = () => {
  try {
    const existing = localStorage.getItem(VISIT_SESSION_KEY);
    if (existing) return existing;
    const generated = (typeof crypto !== "undefined" && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(VISIT_SESSION_KEY, generated);
    return generated;
  } catch (_) {
    return null;
  }
};

export default function FeudPublic() {
  const { slug } = useParams();
  const { user, refresh } = useAuth();
  const [feud, setFeud] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardMeta, setLeaderboardMeta] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [game, setGame] = useState(null);
  const [gameLoading, setGameLoading] = useState(false);
  const [gameError, setGameError] = useState(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [registration, setRegistration] = useState({
    name: "",
    email: "",
    address: "",
    phone: "",
    username: "",
    referral_code: "",
  });
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationSummary, setRegistrationSummary] = useState(null);
  const [chatEmail, setChatEmail] = useState("");
  const registrationSectionRef = useRef(null);
  const [playNotice, setPlayNotice] = useState("");
  const registrationInputRefs = useRef({});
  const [editingField, setEditingField] = useState(null);
  const editFieldRef = useRef(null);
  const [playVisible, setPlayVisible] = useState(false);
  const [playError, setPlayError] = useState(false);
  const [visitRecorded, setVisitRecorded] = useState(false);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const canPlayGame = Boolean(registrationSummary);

  // Dark-mode detection removed (not used by current overlay)

  useEffect(() => {
    const root = document.documentElement;
    if (root?.classList) root.classList.remove("dark-mode");
    try {
      localStorage.setItem("theme", "light");
    } catch (_) {
      // ignore storage issues
    }
  }, []);

  useEffect(() => {
    if (user?.email && !chatEmail) {
      setChatEmail(user.email);
    }
  }, [user?.email, chatEmail]);

  useEffect(() => {
    // Reset summary when navigating to a different feud
    setRegistrationSummary(null);
    setPlayNotice("");
    setVisitRecorded(false);
  }, [slug]);

  useEffect(() => {
    if (registrationSummary) {
      setPlayNotice("");
    }
  }, [registrationSummary]);

  useEffect(() => {
    if (editingField && editFieldRef.current) {
      editFieldRef.current.focus();
      editFieldRef.current.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [editingField]);

  const fetchFeud = useCallback(async () => {
    const data = await feudGetById(slug);
    setFeud(data);
    return data;
  }, [slug]);

  const fetchLeaderboard = useCallback(async (refOverride) => {
    setLeaderboardLoading(true);
    const ref = refOverride ?? slug;
    try {
      const res = await feudGetLeaderboard(ref, { page: 1, per_page: 25 });
      const list = Array.isArray(res) ? res : res?.items ?? [];
      setLeaderboard(list);
      const total =
        typeof res?.total_count === "number"
          ? res.total_count
          : typeof res?.total === "number"
          ? res.total
          : list.length;
      setLeaderboardMeta({ total });
    } finally {
      setLeaderboardLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const feudData = await fetchFeud();
        await fetchLeaderboard(feudData?.id ?? slug);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [fetchFeud, fetchLeaderboard, slug]);

  useEffect(() => {
    if (!feud || feud.status !== "active") return undefined;
    const ref = feud.id ?? slug;
    const intervalId = setInterval(() => {
      fetchLeaderboard(ref).catch(() => {});
    }, 15000);
    return () => clearInterval(intervalId);
  }, [feud, fetchLeaderboard, slug]);

  useEffect(() => {
    if (!feud?.game_id) {
      setGame(null);
      return;
    }
    let cancelled = false;
    async function loadGame() {
      setGameLoading(true);
      setGameError(null);
      try {
        const data = await gameLibraryGetById(feud.game_id);
        if (!cancelled) setGame(data);
      } catch (e) {
        if (!cancelled) setGameError(e);
      } finally {
        if (!cancelled) setGameLoading(false);
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, [feud?.game_id]);

  useEffect(() => {
    if (feud?.title) {
      document.title = `${feud.title} | Feud`;
    } else {
      document.title = "Feud";
    }
  }, [feud?.title]);

  useEffect(() => {
    if (visitRecorded || loading) return undefined;
    const ref = feud?.id;
    if (!ref) return undefined; // API expects numeric feud id; skip until available
    let cancelled = false;
    const sessionId = getVisitSessionId();
    feudTrackVisit(ref, sessionId ? { session_id: sessionId } : {})
      .then(() => {
        if (!cancelled) setVisitRecorded(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [feud?.id, loading, visitRecorded]);

  const mediaItems = useMemo(() => {
    const items = feud?.item_media;
    if (!items) return [];
    const list = Array.isArray(items) ? items : [items];
    return list
      .map((item, index) => {
        const url = resolveImageUrl(item);
        if (!url) return null;
        return {
          key: item.path || item.url || index,
          url,
          isVideo: isVideoAttachment(item),
        };
      })
      .filter(Boolean);
  }, [feud?.item_media]);

  useEffect(() => {
    if (mediaItems.length === 0) {
      setActiveMediaIndex(0);
      return;
    }
    if (activeMediaIndex >= mediaItems.length) {
      setActiveMediaIndex(0);
    }
  }, [mediaItems, activeMediaIndex]);

  const playersCount = useMemo(() => {
    if (leaderboardMeta.total) return leaderboardMeta.total;
    if (typeof feud?.players_count === "number") return feud.players_count;
    if (typeof feud?.participants_count === "number") return feud.participants_count;
    return leaderboard.length;
  }, [leaderboardMeta.total, leaderboard.length, feud?.players_count, feud?.participants_count]);

  const bestEntry = leaderboard.length ? leaderboard[0] : null;
  const gamePreviewUrl = useMemo(() => resolveVideoUrl(game?.preview_video), [game?.preview_video]);

  const sellerProfile = useMemo(() => {
    const sellerObj =
      feud?.seller_user?.user ||
      feud?.seller_user ||
      feud?.user ||
      (typeof feud?.user_id === "object" ? feud.user_id : null) ||
      {};
    const sellerId = sellerObj?.id ?? (typeof feud?.user_id === "number" ? feud.user_id : null);
    const avatarRaw = sellerObj?.profile_picture;
    const normalizedAvatar =
      Array.isArray(avatarRaw) && avatarRaw.length > 0 ? avatarRaw[0] : avatarRaw;
    const avatar = (normalizedAvatar ? resolveImageUrl(normalizedAvatar) : "") || "/default-avatar.png";
    const usernameRaw = sellerObj?.username || sellerObj?.email || sellerObj?.name || "";
    const username = usernameRaw ? `@${String(usernameRaw).replace(/^@/, "")}` : "";
    const name = sellerObj?.username || sellerObj?.name || "";
    return { avatar, name, username, id: sellerId };
  }, [feud?.seller_user, feud?.user, feud?.user_id]);

  const updateRegistration = (field, value) => {
    setRegistration((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlayNowClick = () => {
    if (!registrationSummary) {
      setPlayNotice("Please register below to take part in this Feud before playing.");
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (!playUrl) {
      setPlayError(true);
      setPlayNotice("Game is missing a playable URL. Please contact support.");
      return;
    }

    setPlayError(false);
    setPlayVisible(true);
  };

  // Removed unused template configuration props

  const validateRegistrationFields = () => {
    const missing = ["name", "email", "address", "phone", "username"].filter(
      (field) => !registration[field]?.trim()
    );
    if (missing.length > 0) {
      setRegistrationError(new Error("Please fill all required fields before continuing."));
      return false;
    }
    return true;
  };

  const handleRegistrationSubmit = async (event) => {
    event.preventDefault();
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) {
      return;
    }
    const referralCode = registration.referral_code?.trim();
    if (!referralCode) {
      setCheckoutOpen(true);
      return;
    }
    setRegistrationSubmitting(true);
    try {
      await feudValidateReferral(slug, { referral_code: referralCode });
      setCheckoutOpen(true);
    } catch (err) {
      const message = err?.message || err?.response?.data?.error || "Code not found";
      setRegistrationError(new Error(message));
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handlePurchaseSuccess = async () => {
    const summary = {
      ...registration,
      referral_code_self: registration.username,
    };
    setRegistrationSummary(summary);
    setCheckoutOpen(false);
    setRegistrationError(null);
    try {
      await refresh();
    } catch (_) {
      // ignore refresh errors; UI will fall back to existing user state
    }
  };

  const handleTestRegistration = async () => {
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) {
      return;
    }
    setRegistrationSubmitting(true);
    try {
      await handlePurchaseSuccess();
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handleEditField = (field) => {
    setRegistrationError(null);
    setCheckoutOpen(false);
    setPlayNotice("");
    if (registrationSummary) {
      setRegistration((prev) => ({ ...prev, ...registrationSummary }));
    }
    setEditingField(field);
  };

  const handleSaveEditedField = () => {
    if (!editingField) return;
    const rawValue = registration[editingField];
    const trimmedValue = typeof rawValue === "string" ? rawValue.trim() : rawValue ?? "";
    const required = ["name", "email", "address", "phone", "username"];
    if (required.includes(editingField) && !trimmedValue) {
      setRegistrationError(new Error("Please fill all required fields before continuing."));
      return;
    }
    setRegistration((prev) => ({ ...prev, [editingField]: trimmedValue }));
    setRegistrationSummary((prev) => {
      if (!prev) return prev;
      return { ...prev, [editingField]: trimmedValue };
    });
    setEditingField(null);
    setRegistrationError(null);
  };

  const handleCancelEdit = () => {
    if (editingField && registrationSummary) {
      setRegistration((prev) => ({ ...prev, [editingField]: registrationSummary[editingField] || "" }));
    }
    setEditingField(null);
    setRegistrationError(null);
  };

  // Handle closed FEUD display
  if (feud?.status === "closed") {
    return (
      <div className="relative overflow-hidden min-h-screen">
        <AuroraBackground className="opacity-70 z-0" />
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen w-full px-4">
          <img src="/feud-logo.png" alt="Feud logo" className="h-32 w-auto mb-8" />
          <h1 className="text-4xl font-bold text-center text-gray-800 dark:text-gray-100">
            This FEUD is Closed
          </h1>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen bg-transparent">
      <AuroraBackground className="opacity-70 z-0" />

      {/* Header */}
      <div className="relative z-10 bg-transparent sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <img src="/feud-logo.png" alt="Feud" className="h-14 w-auto" />
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-gray-600">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Feud
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && feud && (
        <div className="space-y-12">
          {/* Hero Product Section */}
          <div className="relative bg-transparent rounded-3xl shadow-none overflow-hidden">
            <div className="relative grid grid-cols-1 gap-0">
              {/* Left: Media Gallery */}
              <div className="p-8 lg:p-12 bg-transparent max-w-3xl mx-auto">
                {mediaItems.length > 0 ? (
                  <div className="space-y-6">
                    {/* Title above media */}
                    <div className="text-center max-w-3xl mx-auto">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-transparent text-gray-700 mb-3">
                        {feud.status === 'active' ? 'Live Now' : feud.status}
                      </span>
                      <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                        {feud.title}
                      </h1>
                      <p className="mt-3 text-base lg:text-lg text-gray-600 leading-relaxed">
                        {feud.description || "Enter this Feud for a chance to win this incredible prize!"}
                      </p>
                    </div>
                    <div className="relative overflow-hidden rounded-2xl bg-transparent shadow-none transition-shadow max-w-2xl mx-auto">
                      {mediaItems[activeMediaIndex]?.isVideo ? (
                        <video
                          key={mediaItems[activeMediaIndex].key}
                          src={mediaItems[activeMediaIndex].url}
                          className="w-full aspect-square object-contain bg-transparent"
                          muted
                          loop
                          autoPlay
                          playsInline
                          controls
                        />
                      ) : (
                        <img
                          key={mediaItems[activeMediaIndex].key}
                          src={mediaItems[activeMediaIndex].url}
                          alt="Prize item"
                          className="w-full aspect-square object-contain bg-transparent"
                        />
                      )}
                      {mediaItems.length > 1 && (
                        <div className="absolute inset-0 flex items-center justify-between p-4">
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMediaIndex(
                                activeMediaIndex === 0
                                  ? mediaItems.length - 1
                                  : activeMediaIndex - 1
                              )
                            }
                            className="bg-white/10 hover:bg-white/20 text-gray-900 p-2 rounded-full border border-white/20 transition"
                            aria-label="Previous media"
                          >
                            <ChevronLeft size={24} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setActiveMediaIndex(
                                activeMediaIndex === mediaItems.length - 1
                                  ? 0
                                  : activeMediaIndex + 1
                              )
                            }
                            className="bg-white/10 hover:bg-white/20 text-gray-900 p-2 rounded-full border border-white/20 transition"
                            aria-label="Next media"
                          >
                            <ChevronRight size={24} />
                          </button>
                        </div>
                      )}
                    </div>

                    {mediaItems.length > 1 && (
                      <div className="flex justify-center gap-3 overflow-x-auto pb-2">
                        {mediaItems.map((media, idx) => (
                          <button
                            type="button"
                            key={media.key || idx}
                            onClick={() => setActiveMediaIndex(idx)}
                            className={`relative overflow-hidden rounded-lg flex-shrink-0 w-20 h-20 transition-transform duration-200 ${
                              idx === activeMediaIndex
                                ? "shadow-md"
                                : "hover:scale-105"
                            }`}
                          >
                            {media.isVideo ? (
                              <video
                                src={media.url}
                                className="h-full w-full object-cover"
                                muted
                                loop
                                playsInline
                              />
                            ) : (
                              <img src={media.url} alt="Thumbnail" className="h-full w-full object-cover" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-square rounded-xl bg-transparent border border-white/10 flex items-center justify-center">
                    <div className="text-center">
                      <div className="text-gray-500 text-sm font-medium">No media available</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Product Info */}
              <div className="p-8 lg:p-12 flex flex-col max-w-3xl mx-auto text-center rounded-3xl bg-white/80 backdrop-blur-sm shadow-sm">
                <div className="flex-1 space-y-8">
                  {/* Title & Description (hidden - moved above media) */}
                  <div className="hidden">
                    <div className="mb-4">
                      <div className="flex-1">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-transparent text-gray-700 mb-3 mx-auto">
                          {feud.status === 'active' ? 'Live Now' : feud.status}
                        </span>
                        <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight">
                          {feud.title}
                        </h1>
                      </div>
                    </div>
                    <p className="text-base lg:text-lg text-gray-600 leading-relaxed">
                      {feud.description || "Enter this Feud for a chance to win this incredible prize!"}
                    </p>
                  </div>

                  {/* Specifications */}
                  {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">Specifications</h3>
                      <div className="grid grid-cols-2 gap-4">
                        {feud.item_specifics.map((item, idx) => (
                          <div
                            key={item.id || idx}
                            className="rounded-xl p-4 bg-white/90 backdrop-blur-sm shadow-sm"
                          >
                            <div className="text-xs font-medium text-gray-500 mb-1">{item.label || "Label"}</div>
                            <div className="text-sm font-semibold text-gray-900">{item.value || "--"}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Meta Info */}
                  <div className="grid grid-cols-3 gap-6 py-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">{playersCount || 0}</div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Players</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-500">
                        ${Number(feud?.entry_fee_usd || 0).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Entry Fee</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-semibold text-gray-900">{formatDateTime(feud.end_time)}</div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Ends</div>
                    </div>
                  </div>

                  {/* Trust row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-gray-600">
                    <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gray-400" /> Secure checkout</div>
                    <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gray-400" /> Referral retries available</div>
                    <div className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gray-400" /> Hosted by seller</div>
                  </div>

                  {/* Seller Info */}
                  <div className="flex items-center gap-4 p-4 rounded-xl bg-white/90 backdrop-blur-sm shadow-sm">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                      {(sellerProfile.username || sellerProfile.name || "?")[0].toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="text-xs text-gray-500">Hosted by</div>
                      <div className="text-sm font-semibold text-gray-900">
                        {sellerProfile.username || sellerProfile.name || "Anonymous"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Game Challenge Section */}
          <div className="relative overflow-hidden bg-transparent rounded-3xl border border-transparent p-8 lg:p-12">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-1 w-12 bg-gray-900 rounded-full" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900">The Challenge</h2>
              </div>

              <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8 items-center">
                <div className="space-y-6">
                  <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 leading-tight">
                    {game?.title || "Ultimate Gaming Challenge"}
                  </h3>
                  <p className="text-base lg:text-lg text-gray-600 leading-relaxed">
                    {game?.description || "Compete in this thrilling game challenge for a chance to win the grand prize!"}
                  </p>
                  {gameError && <div className="text-sm text-red-600">Unable to load game details.</div>}
                  {gameLoading && <Loading />}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-transparent rounded-xl p-4 border border-white/10 shadow-none">
                      <div className="text-2xl font-bold text-gray-900">{playersCount || 0}</div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Active Players</div>
                    </div>
                    <div className="bg-transparent rounded-xl p-4 border border-white/10 shadow-none">
                      <div className="text-2xl font-bold text-gray-900">
                        {bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Best Score</div>
                    </div>
                    <div className="bg-transparent rounded-xl p-4 border border-white/10 shadow-none">
                      <div className="text-2xl font-bold text-gray-900">
                        {game?.levels_count ?? game?.level_count ?? "--"}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Levels</div>
                    </div>
                    <div className="bg-transparent rounded-xl p-4 border border-white/10 shadow-none">
                      <div className="text-2xl font-bold text-gray-900">
                        {game?.avg_duration_minutes ?? game?.average_duration_minutes ?? game?.avg_duration ?? "--"}
                      </div>
                      <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Avg Time (min)</div>
                    </div>
                  </div>

                  <HoverBorderGradient
                    as="button"
                    type="button"
                    onClick={handlePlayNowClick}
                    disabled={!canPlayGame}
                    containerClassName={cn(
                      "w-full lg:w-auto",
                      !canPlayGame && "opacity-60 pointer-events-none"
                    )}
                    className={cn(
                      "px-8 py-4 text-base font-semibold rounded-[inherit]",
                      canPlayGame ? "bg-gray-900 text-white" : "bg-gray-200 text-gray-500"
                    )}
                  >
                    {canPlayGame ? "Play Now" : "Register to Unlock"}
                  </HoverBorderGradient>
                  {!canPlayGame && (
                    <p className="text-sm text-gray-500">Complete registration below to access the game</p>
                  )}
                </div>

                <div className="relative">
                      <div className="relative overflow-hidden rounded-xl bg-transparent">
                    {gamePreviewUrl ? (
                      <video
                        src={gamePreviewUrl}
                        className="w-full aspect-video object-contain bg-transparent"
                        muted
                        autoPlay
                        loop
                        playsInline
                      />
                    ) : (
                      <div className="aspect-video bg-transparent flex items-center justify-center">
                        <div className="text-gray-500 text-sm">Game preview unavailable</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Registration Section */}
          <div className="bg-transparent rounded-3xl border border-transparent overflow-hidden" ref={registrationSectionRef}>
            <div className="p-8 border-b border-transparent">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h3 className="text-2xl lg:text-3xl font-bold mb-1 text-gray-900">
                    {registrationSummary ? "You're Registered!" : "Join the Feud"}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {registrationSummary
                      ? "Your entry is confirmed. Review your details below."
                      : "Register now to compete for this amazing prize"}
                  </p>
                </div>
                {!registrationSummary && (
                  <div className="rounded-xl px-6 py-4 text-center border border-white/10 bg-transparent">
                    <div className="text-xs font-medium text-gray-600">Entry Fee</div>
                    <div className="text-3xl font-bold mt-1 text-gray-900">
                      ${Number(feud?.entry_fee_usd || 0).toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 lg:p-12">
              {!registrationSummary && playNotice && (
                <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
                  {playNotice}
                </div>
              )}

              {!registrationSummary && (
                <form className="grid gap-6 md:grid-cols-2" onSubmit={handleRegistrationSubmit}>
                  <input
                    ref={(el) => (registrationInputRefs.current.name = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
                    placeholder="Full name"
                    value={registration.name}
                    onChange={(e) => updateRegistration("name", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.email = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
                    placeholder="Email address"
                    type="email"
                    value={registration.email}
                    onChange={(e) => updateRegistration("email", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.address = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400 md:col-span-2"
                    placeholder="Address"
                    value={registration.address}
                    onChange={(e) => updateRegistration("address", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.phone = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
                    placeholder="Phone number"
                    value={registration.phone}
                    onChange={(e) => updateRegistration("phone", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.username = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400"
                    placeholder="Username"
                    value={registration.username}
                    onChange={(e) => updateRegistration("username", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.referral_code = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400 md:col-span-2"
                    placeholder="Referral code (optional; enter exact code including numbers and capital letters)"
                    value={registration.referral_code}
                    onChange={(e) => updateRegistration("referral_code", e.target.value)}
                  />
                  {registrationError && (
                    <div className="md:col-span-2">
                      <ErrorAlert error={registrationError} />
                    </div>
                  )}
                  <div className="md:col-span-2 flex flex-wrap gap-3">
                    <HoverBorderGradient
                      as="button"
                      type="submit"
                      disabled={registrationSubmitting}
                      containerClassName={cn(
                        "inline-flex",
                        registrationSubmitting && "opacity-60 pointer-events-none"
                      )}
                      className="bg-gray-900 text-white px-4 py-2 text-sm font-semibold rounded-[inherit]"
                    >
                      {registrationSubmitting ? "Validating..." : "Continue to payment"}
                    </HoverBorderGradient>
                    <HoverBorderGradient
                      as="button"
                      type="button"
                      onClick={handleTestRegistration}
                      disabled={registrationSubmitting}
                      containerClassName={cn(
                        "inline-flex",
                        registrationSubmitting && "opacity-60 pointer-events-none"
                      )}
                      className="bg-white/90 text-gray-700 px-4 py-2 text-sm font-semibold border border-gray-200 rounded-[inherit]"
                    >
                      {registrationSubmitting ? "Applying..." : "Register (test - bypass payment)"}
                    </HoverBorderGradient>
                  </div>
                </form>
              )}

              {registrationSummary && (
                <>
                  {registrationError && (
                    <div className="mt-3">
                      <ErrorAlert error={registrationError} />
                    </div>
                  )}
                  <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
                    <div className="rounded-lg p-4 shadow-sm space-y-2">
                      <div className="text-sm text-gray-500 uppercase tracking-[0.18em]">Details</div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-gray-500">Full name</div>
                          {editingField === "name" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "name" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                value={registration.name}
                                onChange={(e) => updateRegistration("name", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">{registrationSummary.name}</div>
                          )}
                        </div>
                        {editingField !== "name" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("name")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit full name</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-gray-500">Email</div>
                          {editingField === "email" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "email" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                type="email"
                                value={registration.email}
                                onChange={(e) => updateRegistration("email", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">{registrationSummary.email}</div>
                          )}
                        </div>
                        {editingField !== "email" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("email")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit email</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2 sm:col-span-2">
                        <div>
                          <div className="text-xs text-gray-500">Address</div>
                          {editingField === "address" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "address" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                value={registration.address}
                                onChange={(e) => updateRegistration("address", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">{registrationSummary.address}</div>
                          )}
                        </div>
                        {editingField !== "address" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("address")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit address</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-gray-500">Phone</div>
                          {editingField === "phone" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "phone" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                value={registration.phone}
                                onChange={(e) => updateRegistration("phone", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">{registrationSummary.phone}</div>
                          )}
                        </div>
                        {editingField !== "phone" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("phone")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit phone</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-gray-500">Username</div>
                          {editingField === "username" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "username" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                value={registration.username}
                                onChange={(e) => updateRegistration("username", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">{registrationSummary.username}</div>
                          )}
                        </div>
                        {editingField !== "username" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("username")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit username</span>
                          </button>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2 sm:col-span-2">
                        <div>
                          <div className="text-xs text-gray-500">Referral code used</div>
                          {editingField === "referral_code" ? (
                            <div className="flex flex-col gap-2">
                              <input
                                ref={editingField === "referral_code" ? editFieldRef : null}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                value={registration.referral_code}
                                onChange={(e) => updateRegistration("referral_code", e.target.value)}
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={handleSaveEditedField}
                                  className="rounded-md bg-orange-500 px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  className="rounded-md border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="text-sm font-semibold text-gray-900">
                              {registrationSummary.referral_code ? registrationSummary.referral_code : "None"}
                            </div>
                          )}
                        </div>
                        {editingField !== "referral_code" && (
                          <button
                            type="button"
                            onClick={() => handleEditField("referral_code")}
                            className="p-1 text-gray-500 hover:text-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span className="sr-only">Edit referral code</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      You can go ahead and start your attempt in the section above !
                    </p>
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 uppercase tracking-[0.2em]">Your referral code</div>
                      <div className="mt-2 text-xl font-bold text-emerald-600">
                        {registrationSummary.username || "Not set"}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        Share this code with friends, when someone uses it for their first purchased feud, you earn a free retry to play again without another entry fee. You can retry as many times as you want during the active time window of the Feud and only the best score among all attempts is considered.
                      </div>
                    </div>
                    <div className="rounded-lg p-4 shadow-sm">
                      <div className="text-xs text-gray-500 uppercase tracking-[0.2em]">Retries available</div>
                      <div className="mt-2 text-3xl font-bold text-gray-900">{user?.retries_available ?? 0}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        Earned when someone pays their first feud using your code.
                      </div>
                    </div>
                  </div>
                </div>
              </>
              )}
            </div>
          </div>

          {/* Leaderboard Section */}
          <div className="bg-transparent rounded-3xl border border-transparent overflow-hidden">
            <div className="flex items-center gap-3 text-gray-700 uppercase text-xs tracking-wide px-8 pt-8">
              <span className="text-gray-700">Leaderboard</span>
              <div className="flex-1 border-t border-white/10" />
            </div>

            <section className="p-6 lg:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Top attempts</h3>
                </div>
                <div className="text-sm text-gray-500">Showing latest {leaderboard.length} of {playersCount} players</div>
              </div>
              {bestEntry && (
                <div className="mt-3 rounded-lg border border-white/10 bg-transparent px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-600">Live best score</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {bestEntry.username || `User #${bestEntry.user_id}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-600">Best time</p>
                    <p className="text-2xl font-bold text-gray-900">{formatTimeMs(bestEntry.best_time_ms)}</p>
                  </div>
                </div>
              )}
              {leaderboardLoading && <div className="mt-4"><Loading /></div>}
              {!leaderboardLoading && (
                <div className="mt-4">
                  <div className="grid grid-cols-3 px-4 py-3 text-xs font-semibold text-gray-600 border-b border-white/10 bg-transparent">
                    <div>Rank</div>
                    <div>Username</div>
                    <div>Score</div>
                  </div>
                  {leaderboard.length === 0 ? (
                    <div className="p-4 text-sm text-gray-600">No attempts yet.</div>
                  ) : (
                    leaderboard.slice(0, 10).map((entry, idx) => (
                      <div key={entry.id || idx} className="grid grid-cols-3 px-4 py-3 text-sm text-gray-900 border-b border-white/10 last:border-b-0">
                        <div>#{idx + 1}</div>
                        <div>{entry.username || `User #${entry.user_id}`}</div>
                        <div>{formatTimeMs(entry.best_time_ms)}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        entryFee={feud?.entry_fee_usd}
        registrationDetails={registration}
        onPurchased={handlePurchaseSuccess}
      />

      {playVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="relative w-full h-full max-w-6xl max-h-screen flex flex-col">
            <button
              type="button"
              onClick={() => setPlayVisible(false)}
              className="absolute top-4 right-4 z-10 bg-white/10 hover:bg-white/20 text-gray-900 rounded-full p-2 transition"
              aria-label="Close game"
            >
              <X size={24} />
            </button>
            {playUrl && !playError ? (
              <iframe
                title="feud-game-fullscreen"
                src={playUrl}
                className="w-full h-full border-0 rounded-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-transparent rounded-lg">
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  Game URL is missing or invalid. Please contact support.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-16 pb-8">
        <Footer
          logo={<img src="/favicon.ico" alt="Feud" className="h-16 w-auto" />}
          brandName="FEUD"
          socialLinks={[]}
          mainLinks={user ? [] : [{ href: "/", label: "Want to start a Feud ?" }]}
          legalLinks={[]}
          copyright={{
            text: "© 2026 FEUD",
            license: "All rights reserved",
          }}
        />
      </div>
      </div>
    </div>
  );
}





