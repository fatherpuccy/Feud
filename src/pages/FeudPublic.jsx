import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { motion } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import apiClient from "../api/apiClient";
import { SERVICE_BASE_URL } from "../api/feudgamingplatformService";
import {
  feudGetById,
  feudGetLeaderboard,
  feudSendMessage,
  feudTrackVisit,
  feudValidateReferral,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { cn } from "../lib/utils";
import { useAuth } from "../hooks/useAuth";
import { Footer } from "../components/ui/footer";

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

const formatDateTime = (value) => {
  if (!value) return "TBA";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString();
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

const BASE_TRANSITION = {
  repeat: Infinity,
  ease: "linear",
};

const BASE_ITEM_VARIANTS = {
  hidden: {
    opacity: 1,
  },
  visible: {
    opacity: 1,
  },
};

function SpinningText({
  children = "",
  duration = 10,
  style,
  className,
  reverse = false,
  fontSize = 1,
  radius = 5,
  transition,
  variants,
}) {
  const letters = children.split("");
  const totalLetters = letters.length || 1;

  const finalTransition = {
    ...BASE_TRANSITION,
    ...transition,
    duration: transition?.duration ?? duration,
  };

  const containerVariants = {
    visible: { rotate: reverse ? -360 : 360 },
    ...(variants?.container || {}),
  };

  const itemVariants = {
    ...BASE_ITEM_VARIANTS,
    ...(variants?.item || {}),
  };

  return (
    <motion.div
      className={cn("relative", className)}
      style={{ ...style }}
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      transition={finalTransition}
    >
      {letters.map((letter, index) => (
        <motion.span
          aria-hidden="true"
          key={`${index}-${letter}`}
          variants={itemVariants}
          className="absolute left-1/2 top-1/2 inline-block"
          style={{
            "--index": index,
            "--total": totalLetters,
            "--font-size": fontSize,
            "--radius": radius,
            fontSize: `calc(var(--font-size, 2) * 1rem)`,
            transform: `
                translate(-50%, -50%)
                rotate(calc(360deg / var(--total) * var(--index)))
                translateY(calc(var(--radius, 5) * -1ch))
              `,
            transformOrigin: "center",
          }}
        >
          {letter}
        </motion.span>
      ))}
      <span className="sr-only">{children}</span>
    </motion.div>
  );
}

const AuroraBackground = ({ isDarkMode }) => {
  const lightGradient = `
    radial-gradient(ellipse 85% 65% at 8% 8%, rgba(175, 109, 255, 0.42), transparent 60%),
    radial-gradient(ellipse 75% 60% at 75% 35%, rgba(255, 235, 170, 0.55), transparent 62%),
    radial-gradient(ellipse 70% 60% at 15% 80%, rgba(255, 100, 180, 0.40), transparent 62%),
    radial-gradient(ellipse 70% 60% at 92% 92%, rgba(120, 190, 255, 0.45), transparent 62%),
    linear-gradient(180deg, #f7eaff 0%, #fde2ea 100%)
  `;

  const darkGradient = `
    radial-gradient(ellipse 85% 65% at 8% 8%, rgba(100, 60, 180, 0.35), transparent 60%),
    radial-gradient(ellipse 75% 60% at 75% 35%, rgba(200, 150, 80, 0.30), transparent 62%),
    radial-gradient(ellipse 70% 60% at 15% 80%, rgba(200, 60, 120, 0.28), transparent 62%),
    radial-gradient(ellipse 70% 60% at 92% 92%, rgba(80, 140, 200, 0.32), transparent 62%),
    linear-gradient(180deg, #1a1a2e 0%, #16213e 100%)
  `;

  return (
    <div
      className="absolute inset-0 z-0"
      style={{
        background: isDarkMode ? darkGradient : lightGradient,
      }}
    />
  );
};

const getGameSlug = (game) => {
  if (!game) return "";
  const explicitSlug = game.slug || game.game_slug || game.id || game.uid;
  if (explicitSlug) return String(explicitSlug).toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
  if (game.title) return String(game.title).toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
  return "";
};

const getPlayUrl = (game) => {
  if (!game) return "";
  if (game.play_url) return game.play_url;
  const slug = getGameSlug(game);
  if (!slug) return "";
  return `/games/${slug}/index.html`;
};

export default function FeudPublic() {
  const { id } = useParams();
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
  const [sellerUser, setSellerUser] = useState(null);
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
  const [chatMessage, setChatMessage] = useState("");
  const [chatSubject, setChatSubject] = useState("");
  const [chatEmail, setChatEmail] = useState("");
  const [chatStatus, setChatStatus] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const registrationSectionRef = useRef(null);
  const [playNotice, setPlayNotice] = useState("");
  const registrationInputRefs = useRef({});
  const [editingField, setEditingField] = useState(null);
  const editFieldRef = useRef(null);
  const [gameOverlayOpen, setGameOverlayOpen] = useState(false);
  const [playReady, setPlayReady] = useState(false);
  const [playError, setPlayError] = useState(false);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const canPlayGame = Boolean(registrationSummary);

  useEffect(() => {
    const checkDark = () =>
      typeof document !== 'undefined' &&
      (document.documentElement.classList.contains('dark-mode') ||
        document.documentElement.classList.contains('dark'));

    setIsDarkMode(checkDark());

    const observer =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => setIsDarkMode(checkDark()))
        : null;

    if (observer && typeof document !== 'undefined') {
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }

    return () => observer?.disconnect();
  }, []);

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
  }, [id]);

  useEffect(() => {
    if (registrationSummary) {
      setPlayNotice("");
      setGameOverlayOpen(false);
    }
  }, [registrationSummary]);

  useEffect(() => {
    const body = document.body;
    if (!body) return;
    const previousOverflow = body.style.overflow;
    if (gameOverlayOpen) {
      body.style.overflow = "hidden";
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      body.style.overflow = previousOverflow || "";
    }
    return () => {
      body.style.overflow = previousOverflow || "";
    };
  }, [gameOverlayOpen]);

  useEffect(() => {
    if (!gameOverlayOpen) {
      setPlayReady(false);
      setPlayError(false);
      return;
    }
    if (playUrl) {
      setPlayReady(true);
      setPlayError(false);
    } else {
      setPlayError(true);
      setPlayReady(false);
    }
  }, [gameOverlayOpen, playUrl]);

  useEffect(() => {
    if (editingField && editFieldRef.current) {
      editFieldRef.current.focus();
      editFieldRef.current.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [editingField]);

  const fetchFeud = useCallback(async () => {
    const data = await feudGetById(id);
    setFeud(data);
  }, [id]);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await feudGetLeaderboard(id, { page: 1, per_page: 25 });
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
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        await fetchFeud();
        await fetchLeaderboard();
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
  }, [fetchFeud, fetchLeaderboard]);

  useEffect(() => {
    if (!feud || feud.status !== "active") return undefined;
    const intervalId = setInterval(() => {
      fetchLeaderboard();
    }, 15000);
    return () => clearInterval(intervalId);
  }, [feud, fetchLeaderboard]);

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

  const sellerUserId = useMemo(() => {
    const raw = feud?.seller_user_id;
    if (!raw) return null;
    if (typeof raw === "object") {
      return raw.id ?? raw.user_id ?? raw.uid ?? raw.value ?? null;
    }
    return raw;
  }, [feud?.seller_user_id]);

  useEffect(() => {
    const embedded =
      feud?.seller_user?.user ||
      feud?.seller?.user ||
      feud?.user?.user ||
      feud?.seller_user ||
      feud?.seller ||
      feud?.user;
    if (embedded) {
      setSellerUser(embedded);
    }
  }, [feud?.seller_user, feud?.seller, feud?.user]);

  useEffect(() => {
    if (!sellerUserId) {
      setSellerUser(null);
      return;
    }
    let cancelled = false;
    const hasProfileData =
      Boolean(sellerUser?.profile_picture) || Boolean(sellerUser?.username);
    if (hasProfileData) return undefined;
    async function loadSeller() {
      try {
        const res = await apiClient.request({
          baseURL: SERVICE_BASE_URL,
          url: `/user/${encodeURIComponent(sellerUserId)}`,
          method: "GET",
        });
        if (!cancelled) setSellerUser(res?.data || res);
      } catch (e) {
        if (!cancelled) setSellerUser(null);
      }
    }
    loadSeller();
    return () => {
      cancelled = true;
    };
  }, [sellerUserId, sellerUser?.profile_picture, sellerUser?.username]);

  useEffect(() => {
    if (feud?.title) {
      document.title = `${feud.title} | Feud`;
    } else {
      document.title = "Feud";
    }
  }, [feud?.title]);

  useEffect(() => {
    if (!feud?.id) return undefined;
    // Record a visit immediately and every 10s while the page is open
    feudTrackVisit(feud.id).catch(() => {});
    const intervalId = setInterval(() => {
      feudTrackVisit(feud.id).catch(() => {});
    }, 10000);
    return () => clearInterval(intervalId);
  }, [feud?.id]);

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
  const isWinner = user && feud && String(user.id) === String(feud.winner_user_id);
  const canConfirm = isWinner && ["pending_confirmation", "disputed"].includes(feud?.status);
  const gamePreviewUrl = useMemo(() => resolveVideoUrl(game?.preview_video), [game?.preview_video]);
  const sellerProfile = useMemo(() => {
    const sellerId = feud?.seller_user_id;
    const sellerObj = sellerUser?.user || sellerUser || {};
    const avatarRaw = sellerObj.profile_picture;
    const normalizedAvatar =
      Array.isArray(avatarRaw) && avatarRaw.length > 0 ? avatarRaw[0] : avatarRaw;
    const avatar = (normalizedAvatar ? resolveImageUrl(normalizedAvatar) : "") || "/default-avatar.png";
    const username = sellerObj.username ? `@${String(sellerObj.username).replace(/^@/, "")}` : "";
    const name = sellerObj.username || "";
    return { avatar, name, username, id: sellerId };
  }, [feud?.seller_user_id, sellerUser]);

  const updateRegistration = (field, value) => {
    setRegistration((prev) => ({ ...prev, [field]: value }));
  };

  const handlePlayNowClick = () => {
    if (registrationSummary) {
      setPlayReady(Boolean(playUrl));
      setPlayError(!playUrl);
      setGameOverlayOpen(true);
      return;
    }
    setPlayNotice("Please register below to take part in this Feud before playing.");
    registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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
      await feudValidateReferral(id, { referral_code: referralCode });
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
        <AuroraBackground isDarkMode={isDarkMode} />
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
    <div className="relative overflow-hidden min-h-screen">
      <AuroraBackground isDarkMode={isDarkMode} />
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 py-2">
      <div className="flex flex-col gap-2">
        <div className="flex justify-center relative">
          <img src="/feud-logo.png" alt="Feud logo" className="h-16 w-auto" />
        </div>
        <div className="border-t border-gray-200" />
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && feud && (
        <>
          <div className="mt-6 space-y-10">
            {/* Item listing */}
            <section className="p-6">
              <div className="flex flex-col gap-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-14 overflow-hidden rounded-full border border-gray-200 bg-gray-100">
                        <img
                          src={sellerProfile.avatar || "/default-avatar.png"}
                          alt={sellerProfile.name}
                          onError={(e) => {
                            if (e.currentTarget.src !== "/default-avatar.png") {
                              e.currentTarget.src = "/default-avatar.png";
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {sellerProfile.username && (
                        <div className="text-sm font-semibold text-gray-700">{sellerProfile.username}</div>
                      )}
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{feud.title}</h1>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      <span>Status: {feud.status || "unknown"}</span>
                      <span>Start: {formatDateTime(feud.start_time)}</span>
                      <span>End: {formatDateTime(feud.end_time)}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <SpinningText
                      className="h-16 w-16 text-orange-500"
                      fontSize={0.85}
                      radius={4.5}
                      duration={12}
                    >
                      BEST SCORE WINS IT!
                    </SpinningText>
                    {canConfirm && (
                      <Link
                        to={`/feud/${feud.id}/confirm`}
                        className="inline-flex items-center rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        Confirm receipt
                      </Link>
                    )}
                  </div>
                </div>

                <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="space-y-4">
                    {mediaItems.length > 0 ? (
                      <>
                        <div className="relative overflow-hidden">
                          {mediaItems[activeMediaIndex]?.isVideo ? (
                            <video
                              key={mediaItems[activeMediaIndex].key}
                              src={mediaItems[activeMediaIndex].url}
                              className="w-full h-auto"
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
                              alt="Item media"
                              className="w-full h-auto object-contain"
                            />
                          )}
                          {mediaItems.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveMediaIndex(
                                    activeMediaIndex === 0
                                      ? mediaItems.length - 1
                                      : activeMediaIndex - 1
                                  )
                                }
                                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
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
                                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition"
                                aria-label="Next media"
                              >
                                <ChevronRight size={24} />
                              </button>
                            </>
                          )}
                        </div>
                        {mediaItems.length > 1 && (
                          <div className="grid grid-cols-4 gap-3">
                            {mediaItems.map((media, idx) => (
                              <button
                                type="button"
                                key={media.key || idx}
                                onClick={() => setActiveMediaIndex(idx)}
                                className={`relative overflow-hidden rounded-xl border transition ${
                                  idx === activeMediaIndex
                                    ? "border-orange-400 ring-2 ring-orange-200"
                                    : "border-gray-200 hover:border-orange-300"
                                }`}
                              >
                                {media.isVideo ? (
                                  <video
                                    src={media.url}
                                    className="w-full h-full object-cover"
                                    muted
                                    loop
                                    playsInline
                                  />
                                ) : (
                                  <img src={media.url} alt="Thumbnail" className="w-full h-full object-cover" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="h-60 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-sm text-gray-500">
                        No media uploaded yet.
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">{feud.title}</h2>
                      <p className="mt-3 text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {feud.description || "No description provided."}
                      </p>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <div>
                          <div className="text-xs uppercase tracking-wide text-gray-500">Status</div>
                          <div className="text-sm font-semibold text-gray-900">{feud.status || "unknown"}</div>
                        </div>
                        <div>
                          <div className="text-xs uppercase tracking-wide text-gray-500">Ends</div>
                          <div className="text-sm font-semibold text-gray-900">{formatDateTime(feud.end_time)}</div>
                        </div>
                      </div>
                      <div className="mt-8" />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 mb-2">Item specifics</h3>
                      {Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0 ? (
                        <dl className="grid gap-2 sm:grid-cols-2">
                          {feud.item_specifics.map((item, idx) => (
                            <div key={item.id || idx}>
                              <dt className="text-xs uppercase tracking-wide text-gray-500">{item.label || "Label"}</dt>
                              <dd className="text-sm font-medium text-gray-900">{item.value || "--"}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : (
                        <p className="text-sm text-gray-500">No item specifics provided.</p>
                      )}
                    </div>

                    <div className="pt-2">
                    <div className="relative w-full max-w-[640px]">
                      <button
                        type="button"
                        onClick={() => {
                          setChatOpen((prev) => !prev);
                          setChatStatus(null);
                          }}
                          className="inline-flex items-center rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
                        >
                          Ask the seller
                        </button>
                        {chatOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setChatOpen(false)}
                              aria-label="Close seller chat"
                            />
                            <div
                              className="absolute left-0 right-0 mt-2 w-full max-w-[620px] rounded-lg bg-white p-3 shadow-lg z-20"
                              style={{ minWidth: "24rem" }}
                            >
                              <form
                                className="flex flex-col gap-2"
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  if (!chatEmail.trim() || !chatSubject.trim() || !chatMessage.trim()) {
                                    setChatStatus("Please fill email, subject, and message before sending.");
                                    return;
                                  }
                                  try {
                                    setChatSending(true);
                                    await feudSendMessage(feud.id, {
                                      from_email: chatEmail.trim(),
                                      subject: chatSubject.trim(),
                                      message: chatMessage.trim(),
                                    });
                                    setChatStatus("Message sent to seller.");
                                    setChatEmail(user?.email || "");
                                    setChatSubject("");
                                    setChatMessage("");
                                    setChatOpen(false);
                                  } catch (err) {
                                    setChatStatus("Failed to send. Please try again.");
                                  } finally {
                                    setChatSending(false);
                                  }
                                }}
                              >
                                <input
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                  placeholder="Your email address"
                                  type="email"
                                  value={chatEmail}
                                  onChange={(e) => {
                                    setChatEmail(e.target.value);
                                    setChatStatus(null);
                                  }}
                                  required
                                />
                                <input
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                  placeholder="Subject"
                                  value={chatSubject}
                                  onChange={(e) => {
                                    setChatSubject(e.target.value);
                                    setChatStatus(null);
                                  }}
                                  required
                                />
                                <textarea
                                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                                  placeholder="Message"
                                  rows={3}
                                  value={chatMessage}
                                  onChange={(e) => {
                                    setChatMessage(e.target.value);
                                    setChatStatus(null);
                                  }}
                                  required
                                />
                                <div className="flex items-center gap-2">
                                  <button
                                    type="submit"
                                    disabled={
                                      chatSending ||
                                      !chatEmail.trim() ||
                                      !chatSubject.trim() ||
                                      !chatMessage.trim()
                                    }
                                    className="rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
                                  >
                                    {chatSending ? "Sending..." : "Send"}
                                  </button>
                                  {chatStatus && <div className="text-xs text-gray-600">{chatStatus}</div>}
                                </div>
                              </form>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1">
              <span className="text-gray-500">Game</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            {/* Game */}
            <section className="p-6">
              <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-stretch">
                <div className="flex flex-col h-full gap-4 lg:gap-6">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-gray-900">{game?.title || "Game details"}</h2>
                    <p className="text-gray-700">{game?.description || "Game information not available."}</p>
                    {gameError && <div className="text-sm text-red-600">Unable to load game details.</div>}
                    {gameLoading && <Loading />}
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mt-1 items-start">
                    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="text-xs uppercase text-gray-500">Players</p>
                      <p className="text-lg font-semibold text-gray-900">{playersCount || 0}</p>
                    </div>
                    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="text-xs uppercase text-gray-500">Best score</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="text-xs uppercase text-gray-500">Game</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {game?.title || feud.game_id || "TBD"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="text-xs uppercase text-gray-500">Levels</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {game?.levels_count ?? game?.level_count ?? "--"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                      <p className="text-xs uppercase text-gray-500">Avg duration</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {game?.avg_duration_minutes ??
                        game?.average_duration_minutes ??
                        game?.avg_duration ??
                        "--"}{" "}
                        {game?.avg_duration_minutes || game?.average_duration_minutes || game?.avg_duration ? "min" : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handlePlayNowClick}
                      disabled={!canPlayGame}
                      aria-disabled={!canPlayGame}
                      className={cn(
                        "col-span-2 md:col-span-3 lg:col-span-5 mt-6 inline-flex items-center justify-center rounded-lg px-8 py-4 text-lg font-semibold shadow-sm transition",
                        canPlayGame
                          ? "bg-orange-500 text-white hover:bg-orange-600"
                          : "bg-gray-200 text-gray-500 cursor-not-allowed"
                      )}
                    >
                      {canPlayGame ? "Play now" : "Register to play"}
                    </button>
                    {!canPlayGame && (
                      <p className="col-span-2 md:col-span-3 lg:col-span-5 text-center text-sm text-gray-600">
                        Complete the registration below to unlock the game.
                      </p>
                    )}
                  </div>
                </div>

                <div className="w-full max-w-xl lg:justify-self-end">
                  <div className="w-full h-full overflow-hidden rounded-xl border border-gray-200 bg-black/5">
                    {gamePreviewUrl ? (
                      <video
                        src={gamePreviewUrl}
                        className="w-full h-full object-cover pointer-events-none select-none"
                        muted
                        autoPlay
                        loop
                        playsInline
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-sm text-gray-500">Preview video unavailable</div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1">
              <span className="text-gray-500">Registration</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            {/* Registration */}
            <section className="p-6" ref={registrationSectionRef}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-emerald-600">
                    {registrationSummary ? "Registration summary" : "Join this Feud"}
                  </h3>
                  <p className="text-gray-600">
                    {registrationSummary
                      ? "You're all set. Review your details below."
                      : "Provide your details and complete a secure payment to enter."}
                  </p>
                </div>
                {!registrationSummary && (
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Entry fee</p>
                    <p className="text-3xl font-semibold text-emerald-600">
                      {feud?.entry_fee_usd != null ? `$${Number(feud.entry_fee_usd).toLocaleString()}` : "--"}
                    </p>
                  </div>
                )}
              </div>

              {!registrationSummary && playNotice && (
                <div
                  className="mt-3 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-sm text-orange-800"
                  role="status"
                  aria-live="polite"
                >
                  {playNotice}
                </div>
              )}

              {!registrationSummary && (
                <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={handleRegistrationSubmit}>
                  <input
                    ref={(el) => (registrationInputRefs.current.name = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    placeholder="Full name"
                    value={registration.name}
                    onChange={(e) => updateRegistration("name", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.email = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    placeholder="Email address"
                    type="email"
                    value={registration.email}
                    onChange={(e) => updateRegistration("email", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.address = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 md:col-span-2"
                    placeholder="Address"
                    value={registration.address}
                    onChange={(e) => updateRegistration("address", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.phone = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    placeholder="Phone number"
                    value={registration.phone}
                    onChange={(e) => updateRegistration("phone", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.username = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                    placeholder="Username"
                    value={registration.username}
                    onChange={(e) => updateRegistration("username", e.target.value)}
                    required
                  />
                  <input
                    ref={(el) => (registrationInputRefs.current.referral_code = el)}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 md:col-span-2"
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
                    <button
                      type="submit"
                      disabled={registrationSubmitting}
                      className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60"
                    >
                      {registrationSubmitting ? "Validating..." : "Continue to payment"}
                    </button>
                    <button
                      type="button"
                      onClick={handleTestRegistration}
                      disabled={registrationSubmitting}
                      className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60"
                    >
                      {registrationSubmitting ? "Applying..." : "Register (test - bypass payment)"}
                    </button>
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
            </section>

            <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1">
              <span className="text-gray-500">Leaderboard</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            {/* Leaderboard */}
            <section className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">Top attempts</h3>
                </div>
                <div className="text-sm text-gray-500">Showing latest {leaderboard.length} of {playersCount} players</div>
              </div>
              {bestEntry && (
                <div className="mt-3 rounded-lg border border-gray-200 bg-orange-50 px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-orange-600">Live best score</p>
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
                  <div className="grid grid-cols-3 px-4 py-3 text-xs font-semibold text-gray-500 border-b">
                    <div>Rank</div>
                    <div>Username</div>
                    <div>Score</div>
                  </div>
                  {leaderboard.length === 0 ? (
                    <div className="p-4 text-sm text-gray-600">No attempts yet.</div>
                  ) : (
                    leaderboard.slice(0, 10).map((entry, idx) => (
                      <div key={entry.id || idx} className="grid grid-cols-3 px-4 py-3 text-sm text-gray-900 border-b last:border-b-0">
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
        </>
      )}

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        entryFee={feud?.entry_fee_usd}
        registrationDetails={registration}
        onPurchased={handlePurchaseSuccess}
      />

      {gameOverlayOpen && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col relative">
          <button
            type="button"
            onClick={() => setGameOverlayOpen(false)}
            aria-label="Close game overlay"
            className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/60 text-2xl font-bold text-white transition hover:bg-white/10"
          >
            &times;
          </button>
          <div className="flex-1">
            {playReady && !playError && playUrl ? (
              <iframe
                title="feud-game"
                src={playUrl}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-white text-center px-4">
                Game not found. Ensure the game has a slug and the build is at /games/&lt;slug&gt;/index.html or set play_url.
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-12">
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





