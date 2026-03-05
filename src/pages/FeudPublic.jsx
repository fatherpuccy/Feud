// ...existing code...
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { X, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, Check, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetByRef,
  feudGetTopPlayers,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import {
  feudGamingPlatformReferralPOST,
  feudGamingPlatformCheckUsernamePOST,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerLoginPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST,
} from "../api/feudgamingplatformService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { useAuth } from "../hooks/useAuth";
import { useDominantColor } from "../hooks/useDominantColor";
import { getPlayUrl } from "../lib/gamePlayUrl";
import { formatMoney } from "../lib/money";

const formatTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const seconds = n / 1000;
  return `${seconds.toFixed(3)}s`;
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

const parseCompletionPayload = (payload) => {
  if (payload == null) return { isComplete: false, timeMs: null };

  if (typeof payload === "number") {
    return {
      isComplete: Number.isFinite(payload) && payload > 0,
      timeMs: Number.isFinite(payload) && payload > 0 ? payload : null,
    };
  }

  if (typeof payload === "string") {
    const lower = payload.toLowerCase();
    const hasCompleteSignal =
      lower.includes("complete") ||
      lower.includes("completed") ||
      lower.includes("finish") ||
      lower.includes("finished") ||
      lower.includes("done");
    const keyedTime = payload.match(/(?:time(?:_?ms)?|duration)\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)/i);
    if (keyedTime) {
      const parsed = Number(keyedTime[1]);
      return { isComplete: Number.isFinite(parsed) && parsed > 0, timeMs: Number.isFinite(parsed) && parsed > 0 ? parsed : null };
    }
    const numeric = Number(payload);
    if (Number.isFinite(numeric) && numeric > 0) {
      return { isComplete: true, timeMs: numeric };
    }
    return { isComplete: hasCompleteSignal, timeMs: null };
  }

  if (typeof payload === "object") {
    const signal = String(payload.type || payload.event || payload.action || "").toLowerCase();
    const isCompleteSignal =
      signal.includes("complete") ||
      signal.includes("completed") ||
      signal.includes("finish") ||
      signal.includes("finished") ||
      signal.includes("done");

    const direct = [
      payload.timeMs,
      payload.time_ms,
      payload.duration,
      payload.elapsedMs,
      payload.elapsed_ms,
      payload.totalTime,
      payload.total_time,
      payload.totalTimeMs,
      payload.total_time_ms,
      payload.time,
      payload.score_time_ms,
    ];
    const nested = payload.data && typeof payload.data === "object"
      ? [
          payload.data.timeMs,
          payload.data.time_ms,
          payload.data.duration,
          payload.data.elapsedMs,
          payload.data.elapsed_ms,
          payload.data.totalTime,
          payload.data.total_time,
          payload.data.totalTimeMs,
          payload.data.total_time_ms,
          payload.data.time,
          payload.data.score_time_ms,
        ]
      : [];

    const numeric = [...direct, ...nested].map((v) => Number(v)).find((v) => Number.isFinite(v) && v > 0);
    return {
      isComplete: isCompleteSignal || Number.isFinite(numeric),
      timeMs: Number.isFinite(numeric) ? numeric : null,
    };
  }

  return { isComplete: false, timeMs: null };
};

const mixWithWhite = (channel, amount = 0.18) => {
  const c = Math.max(0, Math.min(255, Number(channel) || 0));
  return Math.round(255 - (255 - c) * amount);
};

function CountdownTimer({ endTime, status }) {
  const endMs = useMemo(() => parseTimestampMs(endTime), [endTime]);
  const [remaining, setRemaining] = useState(() => getTimeLeft(endMs, status));

  useEffect(() => {
    setRemaining(getTimeLeft(endMs, status));
    if (!isStatusActive(status) || endMs == null) return undefined;

    const interval = setInterval(() => {
      // Prevent upward jumps when client clock adjusts backward.
      setRemaining((previous) => {
        const next = getTimeLeft(endMs, status);
        return next.total > previous.total ? previous : next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [endMs, status]);

  if (remaining.total <= 0) {
    return (
      <span className="px-3 py-1 rounded bg-red-700/80 text-white text-xs font-bold tracking-widest border border-red-300/30 ml-4">Ended</span>
    );
  }
  return (
    <span className="px-3 py-1 rounded bg-white/85 text-neutral-900 text-xs font-bold tracking-widest border border-black/10 ml-4 flex items-center gap-1 shadow-sm">
      <span className="hidden sm:inline">Ends in:</span>
      {remaining.days > 0 && <span>{remaining.days}d</span>}
      <span>{String(remaining.hours).padStart(2, '0')}:</span>
      <span>{String(remaining.minutes).padStart(2, '0')}:</span>
      <span>{String(remaining.seconds).padStart(2, '0')}</span>
    </span>
  );
}

const ZERO_TIME_LEFT = { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

function isStatusActive(status) {
  if (status == null || status === "") return true;
  return String(status).trim().toLowerCase() === "active";
}

function normalizeEpochMs(value) {
  if (!Number.isFinite(value) || value <= 0) return null;
  const abs = Math.abs(value);

  // Handle epoch values in seconds, milliseconds, microseconds, or nanoseconds.
  if (abs >= 1e18) return Math.round(value / 1e6);
  if (abs >= 1e15) return Math.round(value / 1e3);
  if (abs >= 1e12) return Math.round(value);
  return Math.round(value * 1000);
}

function parseTimestampMs(value) {
  if (value == null) return null;
  if (value instanceof Date) {
    const asDateMs = value.getTime();
    return Number.isFinite(asDateMs) ? asDateMs : null;
  }

  if (typeof value === "number") {
    return normalizeEpochMs(value);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const numericString = Number(trimmed);
    if (Number.isFinite(numericString) && numericString > 0) {
      return normalizeEpochMs(numericString);
    }

    const parsed = new Date(trimmed).getTime();
    return Number.isFinite(parsed) ? parsed : null;
  }

  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    return normalizeEpochMs(numeric);
  }

  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function getTimeLeft(endMs, status) {
  if (!isStatusActive(status)) return ZERO_TIME_LEFT;
  if (endMs == null) return ZERO_TIME_LEFT;

  const total = Math.max(0, endMs - Date.now());
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));
  return { total, days, hours, minutes, seconds };
}
export default function FeudPublic() {
  const { slug } = useParams();
  const { user } = useAuth();
  const [feud, setFeud] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardMeta, setLeaderboardMeta] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(null);
  // Add state for exit confirmation modal (must be inside component)
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [game, setGame] = useState(null);
  const [registration, setRegistration] = useState({
    name: "",
    email: "",
    address: "",
    phone: "",
    phone_country: "+1",
    username: "",
    password: "",
    referral_code: "",
  });
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationSummary, setRegistrationSummary] = useState(null);
  const [showReturningAccess, setShowReturningAccess] = useState(false);
  const [returningEmail, setReturningEmail] = useState("");
  const [returningPassword, setReturningPassword] = useState("");
  const [returningLoading, setReturningLoading] = useState(false);
  const [returningError, setReturningError] = useState(null);
  const [chatEmail, setChatEmail] = useState("");
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState(null);
  const registrationSectionRef = useRef(null);
  const [playNotice, setPlayNotice] = useState("");
  const registrationInputRefs = useRef({});
  const [playVisible, setPlayVisible] = useState(false);
  const wasPlayVisibleRef = useRef(false);
  const [isTestPlay, setIsTestPlay] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const [isMobilePortraitGame, setIsMobilePortraitGame] = useState(false);
  const [pendingPlayType, setPendingPlayType] = useState(null);
  const [consumingAttempt, setConsumingAttempt] = useState(false);
  const [gameResult, setGameResult] = useState(null);
  const [showGameResult, setShowGameResult] = useState(false);
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [itemSpecificsPage, setItemSpecificsPage] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fetchedPlayerRef = useRef(null);
  const loggedOutRef = useRef(false);
  const gameFrameRef = useRef(null);
  const galleryTouchStartRef = useRef({ x: 0, y: 0 });
  const suppressMediaClickRef = useRef(false);
  const suppressMediaClickTimerRef = useRef(null);
  const [showSpamNotice, setShowSpamNotice] = useState(false);
  const [showLandingNotice, setShowLandingNotice] = useState(false);
  const [bestTimeMs, setBestTimeMs] = useState(null);

  const storageKey = useMemo(() => {
    if (feud?.id) return `feud_player_session_${feud.id}`;
    if (slug) return `feud_player_session_${slug}`;
    return "";
  }, [feud?.id, slug]);

  const attemptsAvailable = Math.max(0, Number(registrationSummary?.attempts_available ?? 0));
  const consumeAttempt = useCallback(async () => {
    const playerId = registrationSummary?.player_id;
    if (!playerId) {
      throw new Error("Player session not found. Please register first.");
    }

    const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST({
      pathParams: { feud_id: feud?.id, player_id: playerId },
    });

    if (!res?.success) {
      throw new Error(res?.message || "Unable to use attempt");
    }

    setRegistrationSummary((prev) => ({
      ...prev,
      attempts_available: Math.max(
        0,
        Number(res?.attempts_remaining ?? ((prev?.attempts_available ?? 1) - 1))
      ),
    }));

    return res;
  }, [feud?.id, registrationSummary?.player_id]);
  const shouldRotateGameForMobile = playVisible && isMobilePortraitGame;
  const gameIframeSrc = useMemo(() => {
    if (!playUrl) return "";
    const params = new URLSearchParams();
    params.set("playerId", String(registrationSummary?.player_id ?? ""));
    params.set("feudId", String(feud?.id ?? ""));
    if (shouldRotateGameForMobile) {
      params.set("mobile_landscape", "1");
    }

    const raw = String(playUrl);
    const hashIndex = raw.indexOf("#");
    const base = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const hash = hashIndex >= 0 ? raw.slice(hashIndex) : "";
    const separator = base.includes("?") ? "&" : "?";
    return `${base}${separator}${params.toString()}${hash}`;
  }, [playUrl, registrationSummary?.player_id, feud?.id, shouldRotateGameForMobile]);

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
    const updateMobilePortraitState = () => {
      if (typeof window === "undefined") return;
      const isPortrait = window.matchMedia("(orientation: portrait)").matches;
      const isPhoneViewport = window.innerWidth <= 900;
      const isTouchDevice =
        window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
      setIsMobilePortraitGame(isPortrait && isPhoneViewport && isTouchDevice);
    };

    updateMobilePortraitState();
    window.addEventListener("resize", updateMobilePortraitState);
    window.addEventListener("orientationchange", updateMobilePortraitState);
    return () => {
      window.removeEventListener("resize", updateMobilePortraitState);
      window.removeEventListener("orientationchange", updateMobilePortraitState);
    };
  }, []);

  useEffect(() => {
    if (user?.email && !chatEmail) {
      setChatEmail(user.email);
    }
  }, [user?.email, chatEmail]);

  useEffect(() => {
    setRegistrationSummary(null);
    setPlayNotice("");
    setPendingPlayType(null);
    setConsumingAttempt(false);
    setShowReturningAccess(false);
    setRegistration({
      name: "",
      email: "",
      address: "",
      phone: "",
      phone_country: "+1",
      username: "",
      password: "",
      referral_code: "",
    });
  }, [slug]);

  useEffect(() => {
    if (!storageKey || registrationSummary || loggedOutRef.current) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.player_id) {
        setRegistrationSummary(parsed);
      }
    } catch (_) {
      // ignore storage issues
    }
  }, [storageKey, registrationSummary]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      if (registrationSummary) {
        localStorage.setItem(storageKey, JSON.stringify(registrationSummary));
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch (_) {
      // ignore storage issues
    }
  }, [storageKey, registrationSummary]);

  useEffect(() => {
    if (!feud?.id) return;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment_status");
    const returnedPlayerId = params.get("player_id");
    if (paymentStatus !== "success" || !returnedPlayerId) return;
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, "", cleanUrl);
    let cancelled = false;
    (async () => {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: returnedPlayerId },
        });
        if (cancelled) return;
        if (res) {
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            name: res.full_name ?? prev?.name ?? "",
            email: res.email ?? prev?.email ?? "",
            username: res.username ?? prev?.username ?? "",
            attempts_available: res.attempts_available ?? ((prev?.attempts_available ?? 0) + 1),
          }));
        } else {
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
        }
        setCheckoutOpen(false);
        setPlayNotice("Attempt purchased! You can now play.");
      } catch (_) {
        if (!cancelled) {
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
          setCheckoutOpen(false);
          setPlayNotice("Attempt purchased! You can now play.");
        }
      }
    })();
    return () => { cancelled = true; };
  }, [feud?.id]);

  useEffect(() => {
    if (!registrationSummary) return undefined;
    setShowLandingNotice(false);
    const spamNoticeTimer = setTimeout(() => {
      setShowSpamNotice(true);
    }, 180);
    return () => clearTimeout(spamNoticeTimer);
  }, [registrationSummary]);

  useEffect(() => {
    setShowLandingNotice(true);
  }, [slug]);

  useEffect(() => {
    if (!feud?.id || !registrationSummary?.player_id) return;
    if (fetchedPlayerRef.current === registrationSummary.player_id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: registrationSummary.player_id },
        });
        if (cancelled || !res) return;
        fetchedPlayerRef.current = registrationSummary.player_id;
        setRegistrationSummary((prev) => ({
          ...prev,
          player_id: res.id ?? prev.player_id,
          username: res.username ?? prev.username,
          email: res.email ?? prev.email,
          name: res.full_name ?? prev.name,
          address: res.address ?? prev.address,
          phone: res.phone ?? prev.phone,
          referral_code_self: res.referral_code ?? prev.referral_code_self,
          referrer_code_used: res.referrer_code_used ?? prev.referrer_code_used,
          attempts_available: res.attempts_available ?? prev.attempts_available,
        }));
        // Initialize best time from player's existing score
        if (res.score_time_ms != null && res.score_time_ms > 0) {
          setBestTimeMs((prev) => prev === null ? res.score_time_ms : Math.min(prev, res.score_time_ms));
        }
      } catch (_) {
        // ignore refresh issues
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [feud?.id, registrationSummary?.player_id]);

  useEffect(() => {
    if (registrationSummary) {
      setPlayNotice("");
    }
  }, [registrationSummary]);

  const fetchFeud = useCallback(async () => {
    const data = await feudGetByRef(slug);
    setFeud(data);
    return data;
  }, [slug]);

  const fetchLeaderboard = useCallback(async (refOverride) => {
    setLeaderboardLoading(true);
    const feudRef = refOverride ?? feud?.slug ?? slug;
    if (!feudRef) {
      setLeaderboardLoading(false);
      return;
    }
    try {
      const res = await feudGetTopPlayers(feudRef, { limit: 10 });
      const list = Array.isArray(res) ? res : [];
      setLeaderboard(list);
      setLeaderboardMeta({ total: list.length });
    } finally {
      setLeaderboardLoading(false);
    }
  }, [feud?.slug, slug]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const feudData = await fetchFeud();
        if (!cancelled) {
          await fetchLeaderboard(feudData?.slug);
        }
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
    if (!feud?.slug || feud.status !== "active") return undefined;
    const intervalId = setInterval(() => {
      fetchLeaderboard(feud.slug).catch(() => {});
    }, 10000);
    return () => clearInterval(intervalId);
  }, [feud?.slug, feud?.status, fetchLeaderboard]);

  useEffect(() => {
    if (!feud?.game_id) {
      setGame(null);
      return;
    }
    let cancelled = false;
    async function loadGame() {
      try {
        const data = await gameLibraryGetById(feud.game_id);
        if (!cancelled) setGame(data);
      } catch (e) {
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, [feud?.game_id]);

  useEffect(() => {
    // Only reset test mode after an already-open game window is closed.
    if (wasPlayVisibleRef.current && !playVisible && isTestPlay) {
      setIsTestPlay(false);
    }
    wasPlayVisibleRef.current = playVisible;
  }, [playVisible, isTestPlay]);

  useEffect(() => {
    if (!playVisible || !playUrl) return;
    const focusTimer = setTimeout(() => {
      const frame = gameFrameRef.current;
      if (!frame) return;
      try {
        frame.focus();
        frame.contentWindow?.focus();
      } catch (_) {
        // Ignore focus errors from cross-origin frames
      }
    }, 0);
    return () => clearTimeout(focusTimer);
  }, [playVisible, playUrl]);

  useEffect(() => {
    if (!playVisible || !playUrl) return undefined;

    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;

    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevHtmlOverscroll = html.style.overscrollBehavior;

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overscrollBehavior = "none";
    html.style.overscrollBehavior = "none";

    const blockedKeys = new Set([
      " ",
      "Spacebar",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ]);

    const preventBackgroundScrollKeys = (event) => {
      if (!blockedKeys.has(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("keydown", preventBackgroundScrollKeys, true);
    return () => {
      window.removeEventListener("keydown", preventBackgroundScrollKeys, true);

      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [playVisible, playUrl]);

  useEffect(() => {
    if (feud?.title) {
      document.title = `${feud.title} | Feud`;
    } else {
      document.title = "Feud";
    }
  }, [feud?.title]);

  useEffect(() => {
    const handleGameMessage = async (event) => {
      const iframeWindow = gameFrameRef.current?.contentWindow;
      if (iframeWindow && event.source !== iframeWindow) return;

      const completion = parseCompletionPayload(event.data);
      if (!completion.isComplete) return;

      if (!Number.isFinite(completion.timeMs) || completion.timeMs <= 0) {
        // Some games only emit a completion signal with no time payload.
        setShowExitConfirm(false);
        setPlayVisible(false);
        return;
      }

      const roundedTime = Math.round(completion.timeMs);

      let isNewBest = false;
      let scoreRecorded = false;
      let resolvedBestTime = bestTimeMs;

      if (!isTestPlay) {
        // Submit attempt to backend (which keeps best time automatically)
        const playerId = registrationSummary?.player_id;
        if (playerId && feud?.id) {
          try {
            const submitRes = await feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST({
              pathParams: { feud_id: feud.id, player_id: playerId },
              data: { time_ms: roundedTime },
            });
            scoreRecorded = true;

            const serverBest = Number(submitRes?.best_time_ms);
            const nextBest = Number.isFinite(serverBest) && serverBest > 0
              ? Math.round(serverBest)
              : roundedTime;
            const priorBest = resolvedBestTime;
            if (priorBest === null || nextBest < priorBest) {
              resolvedBestTime = nextBest;
              setBestTimeMs(nextBest);
            }
            isNewBest = roundedTime === nextBest && (priorBest === null || roundedTime < priorBest);

            fetchLeaderboard(feud?.slug).catch(() => {});
          } catch (_) {
            // Don't block the result modal if submission fails.
            // Keep previous best and mark this run as not recorded.
          }
        }
      }

      const playerRank = leaderboard.findIndex((p) => p.id === registrationSummary?.player_id) + 1;

      // Always close the game overlay once a run is completed.
      setShowExitConfirm(false);
      setPlayVisible(false);

      setGameResult({
        completionTime: roundedTime,
        bestTime: resolvedBestTime,
        isNewBest,
        isTestRun: isTestPlay,
        isRecorded: scoreRecorded,
        rank: playerRank > 0 ? playerRank : null,
        username: registrationSummary?.username,
      });
      setShowGameResult(true);
    };

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [leaderboard, registrationSummary, feud?.id, feud?.slug, bestTimeMs, isTestPlay, fetchLeaderboard]);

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

  const itemSpecificPages = useMemo(() => {
    const specs = Array.isArray(feud?.item_specifics) ? feud.item_specifics : [];
    if (!specs.length) return [];
    const pages = [];
    for (let i = 0; i < specs.length; i += 4) {
      pages.push(specs.slice(i, i + 4));
    }
    return pages;
  }, [feud?.item_specifics]);

  const handleNextItemSpecificsPage = useCallback(() => {
    setItemSpecificsPage((prev) => {
      if (itemSpecificPages.length <= 1) return 0;
      return (prev + 1) % itemSpecificPages.length;
    });
  }, [itemSpecificPages.length]);

  useEffect(() => {
    setItemSpecificsPage(0);
  }, [feud?.id]);

  useEffect(() => {
    setItemSpecificsPage((prev) => {
      const lastPageIndex = Math.max(0, itemSpecificPages.length - 1);
      return Math.min(prev, lastPageIndex);
    });
  }, [itemSpecificPages.length]);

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
      feud?.seller_public ||
      feud?.seller_user?.user ||
      feud?.seller_user ||
      feud?.user ||
      (typeof feud?.user_id === "object" ? feud.user_id : null) ||
      {};
    const sellerId = sellerObj?.id ?? (typeof feud?.user_id === "number" ? feud.user_id : null);

    const avatarRaw = sellerObj?.profile_picture;
    const normalizedAvatar = Array.isArray(avatarRaw) && avatarRaw.length > 0 ? avatarRaw[0] : avatarRaw;
    const avatar = (normalizedAvatar ? resolveImageUrl(normalizedAvatar) : "") || "/default-avatar.png";
    const usernameRaw = sellerObj?.username || sellerObj?.name || sellerObj?.email || "";
    const username = usernameRaw ? `@${String(usernameRaw).replace(/^@/, "")}` : "@seller";
    const name = sellerObj?.username || sellerObj?.name || "seller";
    const about = sellerObj?.about_me || sellerObj?.bio || "";

    return { avatar, name, username, id: sellerId, about };
  }, [feud?.seller_public, feud?.seller_user, feud?.user, feud?.user_id]);

  const [showGameWarning, setShowGameWarning] = useState(false);
  const [pendingPlay, setPendingPlay] = useState(false);
  const openWarningForRecordedPlay = () => {
    if (!registrationSummary) {
      setPlayNotice("Please register below to take part in this Feud before playing.");
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (attemptsAvailable <= 0) {
      setPlayNotice("You need to purchase an attempt or earn one through referrals to play.");
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (!playUrl) {
      setPlayNotice("Game is missing a playable URL. Please contact support.");
      return;
    }

    setPlayNotice("");
    setIsTestPlay(false);
    setPendingPlayType("attempt");
    setShowGameWarning(true);
    setPendingPlay(true);
  };

  const openWarningForTestPlay = () => {
    if (!playUrl) {
      setPlayNotice("Game is missing a playable URL. Please contact support.");
      return;
    }

    setPlayNotice("");
    setIsTestPlay(true);
    setPendingPlayType("test");
    setShowGameWarning(true);
    setPendingPlay(true);
  };

  const handlePlayNowClick = () => {
    openWarningForRecordedPlay();
  };

  const handleConfirmStartGame = async () => {
    if (pendingPlayType === "attempt") {
      if (consumingAttempt) return;
      setConsumingAttempt(true);
      try {
        setPlayNotice("");
        await consumeAttempt();
        setIsTestPlay(false);
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
        setPlayVisible(true);
      } catch (err) {
        setPlayNotice(err?.message || "Unable to use attempt");
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
      } finally {
        setConsumingAttempt(false);
      }
      return;
    }

    setShowGameWarning(false);
    setPendingPlay(false);
    setPendingPlayType(null);
    setPlayVisible(true);
  };
  // Show warning modal before starting game
  useEffect(() => {
    if (!showGameWarning || !pendingPlay) return;
    // Focus modal or do nothing
  }, [showGameWarning, pendingPlay]);

  const validateRegistrationFields = () => {
    const missing = ["name", "email", "address", "phone", "password"].filter((field) => !registration[field]?.trim());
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
    if (!validateRegistrationFields()) return;
    const referralCode = String(registration.referral_code || "").trim();

    // Client-side uniqueness check
    const desired = String(registration.username || "").trim().toLowerCase();
    if (desired) {
      const conflict = leaderboard.some((e) => String(e.username || "").toLowerCase() === desired);
      if (conflict) {
        setRegistrationError(new Error("Username already taken. Please choose another."));
        return;
      }
    }

    try {
      const desiredUsername = String(registration.username || "").trim();
      if (desiredUsername) {
        const res = await feudGamingPlatformCheckUsernamePOST({ data: { username: desiredUsername } });
        if (res && res.available === false) {
          setRegistrationError(new Error("Username already taken. Please choose another."));
          return;
        }
      }
    } catch (err) {
      // Fallback
    }

    setRegistrationSubmitting(true);
    try {
      const playerRes = await feudGamingPlatformFeudFeudIdRegisterPlayerPOST({
        pathParams: { feud_id: feud?.id },
        data: {
          full_name: registration.name,
          email: registration.email,
          address: registration.address,
          phone: registration.phone,
          username: registration.username,
          password: registration.password,
          referral_code: referralCode || null,
        },
      });
      
      const playerId = playerRes?.id || playerRes?.result?.id || playerRes?.player?.id;
      
      // Registration is free; set summary immediately
      const summary = {
        ...registration,
        referral_code_self: registration.username,
        player_id: playerId,
        attempts_available: 0,
        referrer_code_used: referralCode || null,
        password: undefined,
      };
      loggedOutRef.current = false;
      setRegistrationSummary(summary);
      setRegistrationError(null);
      
      // Process referral if provided
      try {
        if (referralCode) {
          await feudGamingPlatformReferralPOST({
            data: { referral_code: referralCode, referred_username: registration.username, feud_id: feud?.id },
          });
        }
      } catch (_) {
        // Referral tracking is optional
      }
    } catch (err) {
      setRegistrationError(new Error(err?.message || "Registration failed. Please try again."));
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handlePurchaseSuccess = async () => {
    const playerId = registrationSummary?.player_id;
    if (playerId && feud?.id) {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: playerId },
        });
        if (res) {
          setRegistrationSummary((prev) => ({
            ...prev,
            attempts_available: res.attempts_available ?? ((prev?.attempts_available ?? 0) + 1),
          }));
        } else {
          setRegistrationSummary((prev) => ({
            ...prev,
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
        }
      } catch (_) {
        setRegistrationSummary((prev) => ({
          ...prev,
          attempts_available: (prev?.attempts_available ?? 0) + 1,
        }));
      }
    } else {
      setRegistrationSummary((prev) => ({
        ...prev,
        attempts_available: (prev?.attempts_available ?? 0) + 1,
      }));
    }
    setCheckoutOpen(false);
    setPlayNotice("Attempt purchased! You can now play.");
  };

  const handlePlayerLogout = () => {
    loggedOutRef.current = true;
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch (_) {}
    }
    setRegistrationSummary(null);
    setPlayVisible(false);
    setPlayNotice("");
    setPendingPlayType(null);
    setConsumingAttempt(false);
    setShowGameWarning(false);
    setPendingPlay(false);
    fetchedPlayerRef.current = null;
    setShowSpamNotice(false);
    setBestTimeMs(null);
  };

  const closeGameWindow = useCallback(() => {
    setShowExitConfirm(false);
    setShowGameResult(false);
    setPlayVisible(false);
    setIsTestPlay(false);
  }, []);

  const handleReturningAccessSubmit = async (e) => {
    e && e.preventDefault();
    setReturningError(null);
    if (!returningEmail) return setReturningError("Please enter your email.");
    if (!returningPassword) return setReturningError("Please enter your password.");
    setReturningLoading(true);
    try {
      const res = await feudGamingPlatformFeudFeudIdPlayerLoginPOST({
        pathParams: { feud_id: feud?.id },
        data: { email: returningEmail, password: returningPassword },
      });
      console.log("Login response:", res);
      if (res?.success === false) throw new Error(res?.message || "Access failed");
      const payload = res?.player || res?.result || res;
      if (!payload?.id) throw new Error(res?.message || payload?.message || "Access failed");
      loggedOutRef.current = false;
      setRegistrationSummary({
        player_id: payload.id,
        username: payload.username,
        email: payload.email || returningEmail,
        name: payload.full_name || "",
        address: payload.address || "",
        phone: payload.phone || "",
        attempts_available: payload.attempts_available ?? 0,
        referral_code_self: payload.referral_code || payload.username,
        referrer_code_used: payload.referrer_code_used,
      });
      // Initialize best time from login response
      if (payload.score_time_ms != null && payload.score_time_ms > 0) {
        setBestTimeMs(payload.score_time_ms);
      }
      setShowReturningAccess(false);
      setReturningEmail("");
      setReturningPassword("");
    } catch (err) {
      console.error("Login error:", err);
      setReturningError(err?.message || "Access failed");
    } finally {
      setReturningLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e && e.preventDefault();
    setForgotPasswordError(null);
    setForgotPasswordSuccess(false);
    if (!forgotPasswordEmail) {
      setForgotPasswordError("Please enter your email.");
      return;
    }
    setForgotPasswordLoading(true);
    try {
      const res = await fetch(`${process.env.REACT_APP_API_BASE_URL || ''}/feud/${feud?.id}/player/forgot_password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail }),
      });
      if (!res.ok) throw new Error('Failed to send reset email');
      setForgotPasswordSuccess(true);
    } catch (err) {
      setForgotPasswordError(err?.message || "Failed to send reset email. Please try again.");
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleNextImage = useCallback((e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => {
      if (!mediaItems.length) return 0;
      return (prev + 1) % mediaItems.length;
    });
  }, [mediaItems.length]);

  const handlePrevImage = useCallback((e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => {
      if (!mediaItems.length) return 0;
      return prev === 0 ? mediaItems.length - 1 : prev - 1;
    });
  }, [mediaItems.length]);

  const setSwipeClickSuppression = useCallback(() => {
    suppressMediaClickRef.current = true;
    if (suppressMediaClickTimerRef.current) {
      clearTimeout(suppressMediaClickTimerRef.current);
    }
    suppressMediaClickTimerRef.current = setTimeout(() => {
      suppressMediaClickRef.current = false;
      suppressMediaClickTimerRef.current = null;
    }, 350);
  }, []);

  const handleGalleryTouchStart = useCallback((event) => {
    if (mediaItems.length <= 1) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    galleryTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, [mediaItems.length]);

  const handleGalleryTouchEnd = useCallback((event) => {
    if (mediaItems.length <= 1) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;

    const deltaX = touch.clientX - galleryTouchStartRef.current.x;
    const deltaY = touch.clientY - galleryTouchStartRef.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (absX < 32 || absX <= absY || absY > 80) return;

    event.preventDefault();
    setSwipeClickSuppression();
    if (deltaX < 0) {
      handleNextImage();
    } else {
      handlePrevImage();
    }
  }, [mediaItems.length, handleNextImage, handlePrevImage, setSwipeClickSuppression]);

  const handleMediaOpen = useCallback(() => {
    if (suppressMediaClickRef.current) return;
    setFullscreenOpen(true);
  }, []);

  useEffect(() => () => {
    if (suppressMediaClickTimerRef.current) {
      clearTimeout(suppressMediaClickTimerRef.current);
    }
  }, []);
  
  useEffect(() => {
    if (!fullscreenOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setFullscreenOpen(false);
      if (e.key === "ArrowLeft") handlePrevImage();
      if (e.key === "ArrowRight") handleNextImage();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenOpen, handleNextImage, handlePrevImage]);
  
  const currentMedia = mediaItems[currentImageIndex];
  const dominantColor = useDominantColor(currentMedia?.isVideo ? null : currentMedia?.url);

  const feudStatus = String(feud?.status || "").toLowerCase();
  const isClosedFeud = feudStatus === "completed" || feudStatus === "cancelled" || feudStatus === "closed";
  if (isClosedFeud) {
    const isCancelled = feudStatus === "cancelled";
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-neutral-900 px-6 py-10">
        <div className="max-w-md w-full text-center space-y-6">
          <img
            src="/images/feud-logo-animation.gif"
            alt="Feud animated logo"
            className="mx-auto h-32 w-32 object-contain"
          />
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">
              {isCancelled ? "This Feud Was Cancelled" : "This Feud Has Ended"}
            </h1>
            <p className="text-sm text-neutral-600">
              {isCancelled
                ? "This event was cancelled by the host and is no longer accepting participants."
                : "This event has ended and is no longer accepting participants."}
            </p>
            <div className="pt-2">
              <a
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-orange-600"
              >
                Want to start a Feud ?
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const bgStyle = {
    backgroundColor: dominantColor
      ? `rgb(${mixWithWhite(dominantColor.r, 0.16)}, ${mixWithWhite(dominantColor.g, 0.16)}, ${mixWithWhite(dominantColor.b, 0.16)})`
      : "#f7f8fa",
    transition: 'background-color 1.5s ease',
    willChange: 'background-color',
  };

  const isDescriptionLong = feud?.description && (feud?.description?.length > 200 || (feud?.description?.match(/\\n/g) || []).length > 5);

  return (
    <div className="relative min-h-screen text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans antialiased">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');
        .relative.min-h-screen, .relative.min-h-screen * {
          font-family: 'Poppins', sans-serif;
        }
      `}</style>
      
      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none" style={bgStyle}>
         <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-white/70 blur-[120px]" />
         <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-black/[0.03] blur-[120px]" />
      </div>

      <div className={`relative z-10 flex flex-col min-h-screen ${playVisible ? "pointer-events-none" : ""}`}>
        
        {/* Navigation */}
        <header className="sticky top-0 z-50 w-full backdrop-blur-xl border-b border-black/10 relative" style={{ backgroundColor: dominantColor ? `rgba(${mixWithWhite(dominantColor.r, 0.16)}, ${mixWithWhite(dominantColor.g, 0.16)}, ${mixWithWhite(dominantColor.b, 0.16)}, 0.86)` : "rgba(255, 255, 255, 0.88)" }}>
           <div className="max-w-screen-2xl mx-auto px-6 h-20 flex items-center justify-between">
             <div className="flex items-center gap-4">
               <a href="/marketplace" className="block group">
                 <img src="/feud-logo.png" alt="FEUD" className="h-16 w-auto opacity-95 group-hover:opacity-100 transition-opacity" />
               </a>
               <div className="h-4 w-px bg-black/10 hidden sm:block" />
               <span className="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase hidden sm:block">Official Event</span>
             </div>
             <div className="flex items-center gap-6">
                 {feud?.status === 'active' && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-black/10">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-neutral-700">Live</span>
                  </div>
                )}
             </div>
           </div>
           {feud?.end_time && (
             <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
               <CountdownTimer endTime={feud.end_time} status={feud?.status} />
             </div>
           )}
          </header>



        {loading ? (
             <div className="flex-1 flex items-center justify-center min-h-[60vh]"><Loading /></div>
        ) : error ? (
             <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-20"><ErrorAlert error={error} /></div>
        ) : feud && (
        <main className="flex-1 w-full">
          
          {/* HERO SECTION */}
          <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-12 lg:pb-20">
             <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-24 items-start">
               
               {/* LEFT: Gallery */}
               <div className="relative group select-none -mx-4 sm:mx-0">
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.98 }}
                   animate={{ opacity: 1, scale: 1 }}
                   transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                   className="relative aspect-square lg:aspect-[4/5] w-full overflow-hidden rounded-none sm:rounded-sm"
                 >
                   <AnimatePresence mode="popLayout">
                     {currentMedia ? (
                       <motion.div
                         key={currentMedia.key}
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       exit={{ opacity: 0 }}
                       transition={{ duration: 0.5 }}
                       className="absolute inset-0 flex items-center justify-center p-0 active:cursor-grabbing cursor-grab"
                       onTouchStart={handleGalleryTouchStart}
                       onTouchEnd={handleGalleryTouchEnd}
                      >
                           {currentMedia.isVideo ? (
                             <video 
                               src={currentMedia.url} 
                               className="w-full h-full object-contain cursor-zoom-in" 
                               autoPlay loop muted playsInline 
                               onClick={handleMediaOpen}
                             />
                           ) : (
                             <img 
                               src={currentMedia.url} 
                               className="w-full h-full object-contain cursor-zoom-in" 
                               alt="Feud Item" 
                               onClick={handleMediaOpen}
                             />
                           )}
                       </motion.div>
                     ) : (
                       <div className="absolute inset-0 flex items-center justify-center text-white/20 text-sm tracking-widest uppercase">No Visuals</div>
                     )}
                   </AnimatePresence>

                   {/* Gallery Controls */}
                   {mediaItems.length > 1 && (
                     <>
                       <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                         <button 
                           onClick={handlePrevImage}
                           className="w-12 h-12 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white border border-white/10 hover:bg-white hover:text-black hover:border-white transition-all pointer-events-auto transform hover:scale-110 active:scale-95"
                         >
                           <ChevronLeft className="w-5 h-5" />
                         </button>
                         <button 
                           onClick={handleNextImage}
                           className="w-12 h-12 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white border border-white/10 hover:bg-white hover:text-black hover:border-white transition-all pointer-events-auto transform hover:scale-110 active:scale-95"
                         >
                           <ChevronRight className="w-5 h-5" />
                         </button>
                       </div>
                       
                        {/* Desktop Thumbnails */}
                         <div className="hidden sm:flex absolute bottom-5 left-1/2 -translate-x-1/2 items-center gap-2">
                          {mediaItems.map((media, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setCurrentImageIndex(idx)}
                              aria-label={`Go to media ${idx + 1}`}
                              aria-current={idx === currentImageIndex}
                              className={`relative w-11 h-11 rounded-md overflow-hidden bg-transparent p-0 transition-all ${
                                idx === currentImageIndex
                                  ? "ring-2 ring-neutral-900 scale-105"
                                  : "ring-1 ring-black/10 opacity-85 hover:opacity-100"
                              }`}
                            >
                              {media.isVideo ? (
                                <div className="relative w-full h-full">
                                  <video src={media.url} muted playsInline preload="metadata" className="block w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <Play className="w-3 h-3 text-white fill-current" />
                                  </div>
                                </div>
                              ) : (
                                <img src={media.url} alt={`Thumbnail ${idx + 1}`} className="block w-full h-full object-cover" />
                              )}
                            </button>
                          ))}
                        </div>
                     </>
                   )}
                 </motion.div>

                  {/* Mobile Thumbnails (below image) */}
                  {mediaItems.length > 1 && (
                    <div className="sm:hidden mt-2 px-1">
                      <div className="overflow-x-auto py-1">
                        <div className="mx-auto flex w-max items-center gap-2">
                          {mediaItems.map((media, idx) => (
                            <button
                              key={`mobile-thumb-${idx}`}
                              type="button"
                              onClick={() => setCurrentImageIndex(idx)}
                              aria-label={`Go to media ${idx + 1}`}
                              aria-current={idx === currentImageIndex}
                              className={`feud-public-mobile-thumb relative shrink-0 w-14 h-14 rounded-md overflow-hidden bg-transparent p-0 appearance-none border-0 transition-all ${
                                idx === currentImageIndex
                                  ? "ring-2 ring-neutral-900"
                                  : "ring-1 ring-black/10 opacity-90"
                              }`}
                            >
                              {media.isVideo ? (
                                <div className="relative w-full h-full">
                                  <video src={media.url} muted playsInline preload="metadata" className="feud-public-mobile-thumb-media block w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <Play className="w-3.5 h-3.5 text-white fill-current" />
                                  </div>
                                </div>
                              ) : (
                                <img src={media.url} alt={`Thumbnail ${idx + 1}`} className="feud-public-mobile-thumb-media block w-full h-full object-cover" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                 )}

                {/* Fullscreen viewer */}
                <AnimatePresence>
                  {fullscreenOpen && currentMedia && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
                      onClick={() => setFullscreenOpen(false)}
                    >
                      <div className="relative max-h-full max-w-full w-full h-full flex items-center justify-center">
                        <button
                          onClick={(e) => { e.stopPropagation(); setFullscreenOpen(false); }}
                          className="absolute top-6 right-6 z-50 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label="Close"
                        >
                          <X className="w-5 h-5" />
                        </button>

                        <button
                          onClick={(e) => { e.stopPropagation(); handlePrevImage(); }}
                          className="absolute left-6 z-40 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label="Previous"
                        >
                          <ChevronLeft className="w-6 h-6" />
                        </button>

                        <div onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center">
                          {currentMedia.isVideo ? (
                            <video src={currentMedia.url} className="max-h-[90vh] max-w-[90vw] object-contain" controls autoPlay playsInline />
                          ) : (
                            <img src={currentMedia.url} alt={`feud-media-${currentImageIndex}`} className="max-h-[90vh] max-w-[90vw] object-contain" />
                          )}
                        </div>

                        <button
                          onClick={(e) => { e.stopPropagation(); handleNextImage(); }}
                          className="absolute right-6 z-40 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label="Next"
                        >
                          <ChevronRight className="w-6 h-6" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
               </div>

               {/* RIGHT: Details */}
               <div className="flex flex-col h-full pt-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-sm border border-black/10 bg-white/72 p-6 sm:p-8 backdrop-blur-md shadow-sm"
                >
                  <div className="flex items-center justify-between mb-8 pb-8 border-b border-black/10">
                      <div className="flex items-start gap-4">
                         <div className="relative">
                          <img
                            src={sellerProfile?.avatar || "/default-avatar.png"}
                            alt={sellerProfile?.username || "@seller"}
                            className="w-16 h-16 rounded-full object-cover ring-2 ring-black"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = "/default-avatar.png";
                            }}
                          />
                           <div className="absolute -bottom-1 -right-1 flex items-center justify-center w-4 h-4 bg-emerald-500 rounded-full ring-2 ring-black text-white">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                           </div>
                         </div>
                         <div className="flex-1">
                           <div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-0.5">Host</div>
                            <div className="text-sm font-medium text-neutral-900">{sellerProfile?.username}</div>
                            {sellerProfile?.about && (
                               <div className="relative group">
                                <p className={`text-lg font-handwriting text-neutral-600 mt-2 max-w-[200px] leading-tight ${!aboutModalOpen ? 'line-clamp-2' : ''}`}>
                                  &ldquo;{sellerProfile.about}&rdquo;
                                </p>
                                {!aboutModalOpen && (sellerProfile.about.length > 50 || (sellerProfile.about.match(/\n/g) || []).length > 1) && (
                                   <button 
                                     type="button"
                                     onClick={() => {
                                       setDescriptionModalOpen(false);
                                       setAboutModalOpen(true);
                                     }}
                                     className="text-[10px] text-neutral-500 uppercase tracking-widest hover:text-neutral-900 mt-1"
                                   >
                                     See more
                                   </button>
                                )}
                              </div>
                           )}
                         </div>
                      </div>
              <div className="text-right flex flex-col items-end justify-start">
                 <div className="flex items-center gap-1.5 px-2 py-1 bg-white/80 rounded-md border border-black/10">
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-[10px] uppercase tracking-widest font-bold text-neutral-700">Verified Seller</span>
                 </div>
              </div>
           </div>

           <h1 className="text-5xl sm:text-6xl lg:text-7xl font-sans font-medium tracking-tight text-neutral-900 leading-[0.9] mb-8">
             {feud.title || "The Event"}
           </h1>

           <div className="grid grid-cols-2 gap-px bg-black/10 rounded-lg overflow-hidden border border-black/10 mb-10">
             <div className="flex flex-col items-center justify-center p-6 text-center bg-white/85 transition-colors hover:bg-white">
               <span className="block w-full text-center text-xs uppercase tracking-widest text-neutral-500 mb-2">Entry Fee</span>
               <span className="block w-full text-center text-3xl font-light text-neutral-900">{formatMoney(feud.entry_fee_amount, feud.entry_fee_currency)}</span>
             </div>
             <div className="flex flex-col items-center justify-center p-6 text-center bg-white/85 transition-colors hover:bg-white">
               <span className="block w-full text-center text-xs uppercase tracking-widest text-neutral-500 mb-2">Top Score</span>
               <span className="block w-full text-center text-3xl font-light text-neutral-900">{bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}</span>
             </div>
           </div>

           <p className={`text-lg text-neutral-700 leading-relaxed font-light mb-8 ${!descriptionModalOpen ? 'line-clamp-4' : ''}`}>
             {feud.description}
           </p>
                    {isDescriptionLong && (
                      <button 
                        type="button"
                        onClick={() => {
                          setAboutModalOpen(false);
                          setDescriptionModalOpen(true);
                        }}
                        className="text-neutral-800 text-xs font-bold uppercase tracking-widest hover:underline decoration-black/30 underline-offset-4 mb-10 block"
                      >
                        Read Full Details
                     </button>
                   )}
                   
                   {/* Specs Checklist */}
                   {itemSpecificPages.length > 0 && (
                     <div className="mb-10 py-8 border-t border-black/10">
                        {itemSpecificPages.length > 1 && (
                          <div className="mb-5 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={handleNextItemSpecificsPage}
                              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-3 py-1.5 text-neutral-700 hover:bg-white hover:text-neutral-900 transition-colors"
                              aria-label="Show next item specifics"
                            >
                              <span className="text-[10px] uppercase tracking-widest">
                                Next
                              </span>
                              <span className="text-[10px] uppercase tracking-widest text-neutral-500">
                                {itemSpecificsPage + 1}/{itemSpecificPages.length}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="relative overflow-hidden">
                          <AnimatePresence initial={false} mode="wait">
                            <motion.div
                              key={itemSpecificsPage}
                              initial={{ x: 32, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: -32, opacity: 0 }}
                              transition={{ duration: 0.25, ease: "easeOut" }}
                              className="grid grid-cols-2 gap-y-4 gap-x-8"
                            >
                              {itemSpecificPages[itemSpecificsPage].map((spec, i) => (
                                <div key={`${spec?.label || "spec"}-${itemSpecificsPage}-${i}`}>
                                  <div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-1">
                                    {spec?.label || "Item"}
                                  </div>
                                  <div className="text-sm text-neutral-900">
                                    {spec?.value == null || spec?.value === "" ? "--" : String(spec.value)}
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          </AnimatePresence>
                        </div>
                     </div>
                   )}

                   <div className="mt-auto">
                     <button
                       onClick={handlePlayNowClick}
                       className="w-full py-5 bg-neutral-900 text-white text-sm font-bold uppercase tracking-[0.15em] hover:bg-neutral-800 transition-colors rounded-sm"
                     >
                       Enter Competition
                     </button>
                     <p className="text-center text-[10px] text-neutral-500 mt-4 uppercase tracking-wider">
                       Secure entry • Instant access
                     </p>
                   </div>
                 </motion.div>
               </div>
             </div>
          </section>

          {/* GAME PREVIEW (Full Width) */}
          <motion.section
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ amount: 0.1, once: false }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="w-full relative bg-[#f4f5f7] overflow-hidden"
          >
             <div className="relative w-full aspect-[4/5] sm:aspect-video lg:aspect-[21/9] max-h-none sm:max-h-[80vh]">
                {gamePreviewUrl ? (
                  <video
                     src={gamePreviewUrl}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                    autoPlay muted loop playsInline
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#edf1f4]">
                     <Gamepad2 className="w-12 h-12 text-neutral-400" />
                  </div>
                )}
                
                {/* Cinematic Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-white/74 via-white/36 to-white/6" />
                <div className="absolute inset-0 bg-gradient-to-r from-white/64 via-transparent to-white/64" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 sm:h-36 md:h-44 bg-gradient-to-t from-[#f7f7f4] via-[#f7f7f4]/90 to-transparent" />
                
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 py-8 sm:p-8 z-10">
                  <span className="px-4 py-1.5 rounded-full border border-black/10 bg-white/85 backdrop-blur text-[10px] font-bold uppercase tracking-widest text-neutral-700 mb-4 sm:mb-6">
                    Active Challenge
                  </span>
                  <h2 className="text-3xl sm:text-6xl font-sans font-medium text-neutral-900 mb-4 sm:mb-6">
                    {game?.title || "The Challenge"}
                  </h2>
                  <p className="max-w-[92%] sm:max-w-xl text-neutral-600 text-sm sm:text-lg font-light leading-relaxed mb-6 sm:mb-10">
                    {game?.description || "Push your limits. Beat the clock. Claim the prize."}
                  </p>
                  
                  <div className="w-full max-w-xs sm:w-auto sm:max-w-none flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
                  {registrationSummary ? (
                    <button
                      onClick={handlePlayNowClick}
                      disabled={attemptsAvailable <= 0 || consumingAttempt}
                      className="group relative inline-flex w-full sm:w-auto justify-center items-center gap-4 px-10 py-4 rounded-full overflow-hidden transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none disabled:bg-neutral-400 bg-orange-500 text-white hover:bg-orange-400 hover:scale-105 hover:shadow-[0_0_28px_6px_rgba(249,115,22,0.55)] active:scale-100"
                    >
                      <span className="relative z-10 text-sm font-bold uppercase tracking-widest">
                        {consumingAttempt ? "Preparing..." : "Start Attempt"}
                      </span>
                      <Play className="w-4 h-4 fill-current relative z-10" />
                   </button>
                  ) : (
                    <button
                      onClick={handlePlayNowClick}
                      className="inline-flex w-full sm:w-auto justify-center items-center gap-3 px-8 py-3 rounded-full bg-white/85 backdrop-blur border border-black/10 text-neutral-700 hover:text-neutral-900 hover:bg-white transition-all text-xs font-bold uppercase tracking-widest cursor-pointer"
                    >
                      <Lock className="w-3 h-3" />
                      Registration Required
                   </button>
                 )}
                 
                  <button 
                     onClick={() => setInstructionsOpen(true)}
                     className="w-full sm:w-auto px-8 py-4 rounded-full border border-black/10 hover:bg-black/5 text-xs font-bold uppercase tracking-widest text-neutral-700 hover:text-neutral-900 transition-colors"
                  >
                     How to Play
                  </button>
                 </div>
               </div>
             </div>
          </motion.section>

          {/* REGISTRATION & LEADERBOARD */}
          <section className="relative z-10 w-full py-24 lg:py-32 bg-[#f7f7f4]">
            <div className="max-w-5xl mx-auto px-6">
              
              <div ref={registrationSectionRef} className="grid lg:grid-cols-[1fr_1.2fr] gap-16 lg:gap-24 mb-24 pb-24 border-b border-black/10">
                
                {/* Left: Motivation */}
                <div className="space-y-8">
                  <div className="inline-block">
                    <h3 className="text-3xl font-light text-neutral-900 mb-2">Registration</h3>
                    <div className="h-0.5 w-12 bg-black/15" />
                  </div>
                  
                  <p className="text-xl text-neutral-600 font-light leading-relaxed">
                     Secure your spot in the competition. All entries are verified and monitored for fair play.
                  </p>

                  <div className="space-y-6 pt-4">
                    {[
                      { title: "Fair Play Verified", desc: "Anti-cheat monitoring active" },
                      { title: "Secure Transactions", desc: "Encrypted payment processing" },
                      { title: "Global Ranking", desc: "Real-time leaderboard updates" },
                      { title: "Free Registration", desc: "Sign up instantly with no fees or hidden costs" },
                      { title: "Unlimited Free Game Trials", desc: "Practice as many times as you want in the free trial mode" },
                      { title: "Referral Rewards", desc: "Refer friends with your code and earn a free attempt when they buy their first attempt" },
                      { title: "1 Free Attempt", desc: "To request a free attempt, send a message to support@feudgames.com, we will reach out within 48 to 72 hours." }
                    ].map((item, i) => (
                        <div key={i} className="flex gap-4">
                           <div className="mt-1 h-1.5 w-1.5 rounded-full bg-black/20" />
                           <div>
                              <div className="text-sm font-medium text-neutral-900 mb-1">{item.title}</div>
                              <div className="text-xs text-neutral-500 uppercase tracking-wider">{item.desc}</div>
                           </div>
                        </div>
                     ))}
                  </div>
                </div>

                {/* Right: Form */}
                <div className="bg-white border border-black/10 p-8 sm:p-10 rounded-sm shadow-sm">
                   {/* Form Header */}
                   <div className="flex items-center justify-between mb-8 pb-8 border-b border-black/10">
                      <span className="text-sm font-medium text-neutral-900">
                         {registrationSummary ? "Status" : "Player Details"}
                      </span>
                      {registrationSummary ? (
                         <span className="text-emerald-600 text-xs font-bold uppercase tracking-widest">Active</span>
                      ) : (
                         <span className="text-neutral-500 text-xs font-bold uppercase tracking-widest">Step 1 of 2</span>
                      )}
                   </div>

                   {/* Error/Notice */}
                   {!registrationSummary && playNotice && (
                      <div className="mb-6 px-4 py-3 bg-amber-100 border border-amber-300 text-amber-800 text-sm">
                         {playNotice}
                      </div>
                   )}

                   {/* Returning User Toggle */}
                   {!registrationSummary && (
                      <div className="mb-6 flex justify-end">
                         <button
                           type="button"
                           onClick={() => setShowReturningAccess((s) => !s)}
                            className="text-xs text-neutral-500 hover:text-neutral-900 transition uppercase tracking-wider font-semibold"
                         >
                           {showReturningAccess ? "Register New Player" : "Already Registered?"}
                         </button>
                      </div>
                   )}

                   {/* Returning Form */}
                   {showReturningAccess && (
                      <form onSubmit={handleReturningAccessSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
                         <div className="space-y-4">
                           <div>
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Your Email</label>
                              <input
                                 type="email"
                                 name="returning_email_noautofill"
                                 autoComplete="off"
                                 value={returningEmail}
                                 onChange={(e) => setReturningEmail(e.target.value)}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div>
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Password</label>
                              <input
                                 type="password"
                                 name="returning_password_noautofill"
                                 autoComplete="new-password"
                                 value={returningPassword}
                                 onChange={(e) => setReturningPassword(e.target.value)}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                         </div>
                         <button type="submit" disabled={returningLoading} className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800">
                           {returningLoading ? "Checking..." : "Access Entry"}
                         </button>
                         {returningError && <div className="text-xs text-red-400 text-center">{String(returningError)}</div>}
                         <button
                           type="button"
                           onClick={() => {
                             setForgotPasswordEmail(returningEmail);
                             setForgotPasswordOpen(true);
                           }}
                            className="w-full text-center text-xs text-neutral-500 hover:text-neutral-900 transition mt-2"
                         >
                           Forgot your password?
                         </button>
                      </form>
                   )}

                   {/* New Registration Form */}
                   {!registrationSummary && !showReturningAccess && (
                      <form onSubmit={handleRegistrationSubmit} className="space-y-6" autoComplete="off">
                         <div className="grid grid-cols-2 gap-4">
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Full Name</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.name = el)}
                                 type="text"
                                 autoComplete="off"
                                 value={registration.name}
                                 onChange={(e) => setRegistration((r) => ({ ...r, name: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Email</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.email = el)}
                                 type="email"
                                 autoComplete="off"
                                 value={registration.email}
                                 onChange={(e) => setRegistration((r) => ({ ...r, email: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Username</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.username = el)}
                                 type="text"
                                 autoComplete="off"
                                  value={registration.username}
                                 onChange={(e) => setRegistration((r) => ({ ...r, username: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Address</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.address = el)}
                                 type="text"
                                 autoComplete="off"
                                 value={registration.address}
                                 onChange={(e) => setRegistration((r) => ({ ...r, address: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                              <p className="mt-2 text-[10px] text-neutral-500">Address is required for delivery purposes.</p>
                           </div>
                           <div className="col-span-2 flex gap-3">
                              <div className="w-24">
                                <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Code</label>
                                <select
                                   value={registration.phone_country}
                                   onChange={(e) => setRegistration((r) => ({ ...r, phone_country: e.target.value }))}
                                   className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none"
                                >
                                   {["+1", "+44", "+33", "+49", "+39", "+34", "+31", "+91", "+61", "+81"].map(c => (
                                      <option key={c} value={c}>{c}</option>
                                   ))}
                                </select>
                              </div>
                              <div className="flex-1">
                                <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Phone</label>
                                <input
                                 ref={(el) => (registrationInputRefs.current.phone = el)}
                                 type="tel"
                                 autoComplete="off"
                                 value={registration.phone}
                                 onChange={(e) => setRegistration((r) => ({ ...r, phone: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                                />
                              </div>
                           </div>
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Password</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.password = el)}
                                 type="password"
                                 autoComplete="new-password"
                                 value={registration.password}
                                 onChange={(e) => setRegistration((r) => ({ ...r, password: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2">
                              <p className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Are you being referred?</p>
                              <input
                                 type="text"
                                 value={registration.referral_code}
                                 onChange={(e) => setRegistration((r) => ({ ...r, referral_code: e.target.value }))}
                                 className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                                 placeholder="Referral code (optional)"
                              />
                           </div>
                         </div>

                         {registrationError && (
                            <div className="px-4 py-3 bg-red-100 border border-red-300 text-red-700 text-xs mt-4">
                               {registrationError.message || String(registrationError)}
                            </div>
                         )}

                         <button
                           type="submit"
                           disabled={registrationSubmitting}
                           className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-50"
                         >
                           {registrationSubmitting ? "Processing..." : "Register"}
                         </button>
                      </form>
                   )}

                   {/* POST-REGISTRATION SUMMARY */}
                   {registrationSummary && (
                      <div className="text-center py-8 space-y-4">
                         <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                           <Trophy className="w-6 h-6" />
                         </div>
                         <h4 className="text-neutral-900 text-lg">You are registered</h4>
                         <p className="text-neutral-600 text-sm">Welcome, <span className="text-neutral-900">{registrationSummary.username}</span>.</p>
                         <div className="mx-auto w-full max-w-xs border-t border-black/10" />
                         {registrationSummary.referral_code_self && (
                           <div className="pt-2">
                              <div className="text-[10px] uppercase tracking-widest text-neutral-500">Your referral code</div>
                              <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 bg-neutral-100 border border-black/10 text-xs font-mono text-neutral-700">
                                {registrationSummary.referral_code_self}
                              </div>
                              <p className="text-neutral-500 text-[10px] uppercase tracking-widest pt-2">Refer friends to earn free attempts</p>
                              <div className="mx-auto mt-2 w-full max-w-xs border-t border-black/10" />
                           </div>
                         )}
                         <p className="text-neutral-500 text-xs">Attempts available: <span className="text-neutral-900">{attemptsAvailable}</span></p>
                         <button
                           onClick={handlePlayNowClick}
                           disabled={attemptsAvailable <= 0 || consumingAttempt}
                           className="w-full max-w-xs mx-auto px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-orange-500 hover:bg-orange-400 hover:shadow-[0_0_24px_6px_rgba(249,115,22,0.5)] hover:scale-[1.02] active:scale-100"
                         >
                           {consumingAttempt ? "Preparing..." : "Start Attempt"}
                         </button>
                         {playNotice && (
                           <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-100 border border-amber-300 text-amber-800 text-[11px]">
                             {playNotice}
                           </div>
                         )}
                         {bestTimeMs && (
                           <div className="pt-2">
                              <div className="text-[10px] uppercase tracking-widest text-neutral-500">Your Best Score</div>
                             <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-sm font-mono text-emerald-400">
                               {formatTimeMs(bestTimeMs)}
                             </div>
                           </div>
                         )}
                         <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
                           <button
                             onClick={() => setCheckoutOpen(true)}
                             className="px-8 py-3 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800"
                           >
                             Buy Attempt
                           </button>
                           <button
                             onClick={openWarningForTestPlay}
                             className="px-8 py-3 bg-transparent border border-black/20 text-neutral-900 text-xs font-bold uppercase tracking-widest hover:bg-black/5"
                           >
                             Free Trial
                           </button>
                         </div>
                         <button
                           onClick={handlePlayerLogout}
                            className="mt-8 text-xs uppercase tracking-widest text-neutral-500 hover:text-neutral-900 transition"
                         >
                           Log Out
                         </button>
                      </div>
                   )}
                </div>
              </div>

              {/* Leaderboard */}
              <div>
                <div className="flex items-end justify-between mb-8">
                  <h3 className="text-3xl font-light text-neutral-900">Leaderboard</h3>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-500">Total Entries</div>
                    <div className="text-xl font-medium text-neutral-900">{playersCount}</div>
                  </div>
                </div>

                <div className="border border-black/10 rounded-sm overflow-hidden bg-white shadow-sm">
                  {leaderboardLoading ? (
                    <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">Loading data...</div>
                  ) : leaderboard.length === 0 ? (
                    <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">No entries recorded</div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-black/10 bg-neutral-50">
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium">Rank</th>
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium w-full">Player Name</th>
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.slice(0, 50).map((entry, idx) => (
                          <tr key={entry.id || idx} className="border-b border-black/10 hover:bg-neutral-50 transition-colors group">
                            <td className="py-4 px-6">
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                idx < 3 ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600'
                              }`}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-sm font-medium text-neutral-800 group-hover:text-neutral-900 transition-colors">
                              {entry.username || "Anonymous"}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <span className="font-mono text-emerald-400 text-sm">{formatTimeMs(entry.best_time_ms)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

            </div>
          </section>

          {/* Footer */}
          <footer className="py-12 border-t border-black/10 bg-white text-center">
            <div className="flex items-center justify-center gap-2 mb-6 opacity-40">
               <img src="/feud-logo.png" alt="Feud" className="h-8 sm:h-10 w-auto" />
            </div>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest">
               © 2026 Feud Platform. All rights reserved.
            </p>
          </footer>
          {/* Start a Feud Button */}
          <div className="w-full flex justify-center py-8 bg-white border-t border-black/10">
            <a
              href="/"
              className="inline-block px-8 py-4 rounded-full bg-emerald-500 text-black font-bold uppercase tracking-widest text-sm shadow-lg hover:bg-emerald-400 transition-colors"
            >
              Want to start a Feud?
            </a>
          </div>
        </main>
        )}
      </div>

      {/* MODALS */}
      <AnimatePresence>
        {aboutModalOpen && (
          <div
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm"
             onClick={() => setAboutModalOpen(false)}
          >
             <motion.div
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl"
               onClick={(e) => e.stopPropagation()}
             >
                <button
                   onClick={() => setAboutModalOpen(false)}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-6 uppercase tracking-wide">
                  About {sellerProfile?.username || "Host"}
                </h3>
                <div className="text-neutral-700 leading-relaxed font-light whitespace-pre-wrap max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                   {sellerProfile?.about}
                </div>
             </motion.div>
          </div>
        )}
        {descriptionModalOpen && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setDescriptionModalOpen(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setDescriptionModalOpen(false)}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-6 uppercase tracking-wide">{feud?.title}</h3>
                <div className="text-neutral-700 leading-relaxed font-light whitespace-pre-wrap max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                   {feud.description}
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {instructionsOpen && (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4"
            onClick={() => setInstructionsOpen(false)}
        >
            <div
                className="relative w-full max-w-lg rounded-sm border border-black/10 bg-white p-8 text-left text-neutral-900 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 mb-6">
                    <div>
                        <h3 className="text-xl font-light">Instructions</h3>
                        <p className="mt-1 text-xs uppercase tracking-widest text-neutral-500">{game?.title || "Game"}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setInstructionsOpen(false)}
                        className="text-neutral-500 hover:text-neutral-900 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="text-sm font-light text-neutral-700 leading-relaxed whitespace-pre-line max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                    {game?.instructions || game?.instruction || "No instructions are available for this game yet."}
                </div>
            </div>
        </div>
      )}

      {/* Game Start Warning Modal */}
      {showGameWarning && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 px-4" onClick={() => {
          if (consumingAttempt) return;
          setShowGameWarning(false);
          setPendingPlay(false);
          setPendingPlayType(null);
        }}>
          <div className="relative w-full max-w-md rounded-sm border border-white/10 bg-[#0A0A0A] p-8 text-center text-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4">Important</h3>
            <p className="text-base font-light mb-6">Do not close the game window until you finish the game fully or else you will lose your attempt.</p>
            <button
              className="mt-2 px-6 py-2 rounded-full bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-neutral-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={handleConfirmStartGame}
              disabled={consumingAttempt}
            >
              {consumingAttempt ? "Preparing..." : "I Understand, Start Attempt"}
            </button>
          </div>
        </div>
      )}

      {/* Game Modal */}
      {playVisible && playUrl && (
        <div className="fixed inset-0 z-[150] bg-black overflow-hidden">
          <div
            className={
              shouldRotateGameForMobile
                ? "absolute right-2 top-1/2 -translate-y-1/2 z-[160] flex justify-end pointer-events-none"
                : "absolute inset-x-0 top-3 z-[160] flex justify-center px-4 pointer-events-none"
            }
            style={
              shouldRotateGameForMobile
                ? { paddingRight: "max(0px, env(safe-area-inset-right))" }
                : { paddingTop: "env(safe-area-inset-top, 0px)" }
            }
          >
            <div className="pointer-events-auto flex items-center gap-2">
              {isTestPlay && (
                <button
                  onClick={() => setGameKey((k) => k + 1)}
                  className="bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors shadow-lg flex items-center justify-center gap-1.5"
                  style={
                    shouldRotateGameForMobile
                      ? {
                          minWidth: 44,
                          minHeight: 100,
                          padding: "10px 8px",
                          writingMode: "vertical-lr",
                          textOrientation: "mixed",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          textAlign: "center",
                          lineHeight: 1,
                        }
                      : { padding: "8px 16px" }
                  }
                  title="Restart game"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Restart</span>
                </button>
              )}
              <button
                onClick={() => setShowExitConfirm(true)}
                className="bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors shadow-lg flex items-center justify-center"
                style={
                  shouldRotateGameForMobile
                    ? {
                        minWidth: 44,
                        minHeight: 132,
                        padding: "12px 8px",
                        writingMode: "vertical-lr",
                        textOrientation: "mixed",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        lineHeight: 1,
                      }
                    : { padding: "8px 20px" }
                }
              >
                Exit Game
              </button>
            </div>
          </div>
          <div className="absolute inset-0 overflow-hidden">
            <iframe
              key={gameKey}
              ref={gameFrameRef}
              src={gameIframeSrc}
              className={
                shouldRotateGameForMobile
                  ? "absolute left-1/2 top-1/2 border-none bg-black"
                  : "w-full h-full border-none bg-black"
              }
              style={
                shouldRotateGameForMobile
                  ? {
                      width: "100vh",
                      height: "100vw",
                      transform: "translate(-50%, -50%) rotate(90deg)",
                      transformOrigin: "center center",
                    }
                  : undefined
              }
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title="Feud Game"
              onLoad={() => {
                const frame = gameFrameRef.current;
                if (!frame) return;
                try {
                  frame.focus();
                  frame.contentWindow?.focus();
                } catch (_) {
                  // Ignore focus errors from cross-origin frames
                }
              }}
            />
          </div>
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3 md:bottom-4 md:left-4 z-[160] select-none">
            <img
              src="/feud-logo.png"
              alt="Feud"
              className="h-7 sm:h-9 md:h-11 lg:h-14 xl:h-16 w-auto opacity-25 sm:opacity-35 md:opacity-40"
              draggable={false}
              aria-hidden="true"
            />
          </div>
          {/* Exit Game Confirmation Modal */}
          {showExitConfirm && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 px-4" onClick={() => setShowExitConfirm(false)}>
              <div
                className={`relative w-full ${shouldRotateGameForMobile ? "max-w-none" : "max-w-md"} rounded-sm border border-white/10 bg-[#0A0A0A] p-8 text-center text-white shadow-2xl`}
                style={
                  shouldRotateGameForMobile
                    ? {
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: "min(88vh, 760px)",
                        maxWidth: "88vh",
                        transform: "translate(-50%, -50%) rotate(90deg)",
                      }
                    : undefined
                }
                onClick={e => e.stopPropagation()}
              >
                <h3 className="text-xl font-bold mb-4">Exit Game?</h3>
                <p className={`text-base font-light mb-6 ${shouldRotateGameForMobile ? "max-w-2xl mx-auto" : ""}`}>
                  {isTestPlay
                    ? "You are in Try for Free mode. Exit now and buy an attempt when you're ready to post an official score."
                    : "Are you sure you want to exit? You may lose your attempt if you leave before finishing the game."}
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <button
                    className="px-6 py-2 rounded-full bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-neutral-200 transition-colors"
                    onClick={() => {
                      setShowExitConfirm(false);
                      setPlayVisible(false);
                      setIsTestPlay(false);
                    }}
                  >
                    Yes, Exit
                  </button>
                  {isTestPlay && (
                    <button
                      className="px-6 py-2 rounded-full bg-white/10 border border-white/20 text-white font-bold uppercase tracking-widest text-xs hover:bg-white/20 transition-colors"
                      onClick={() => {
                        setShowExitConfirm(false);
                        setPlayVisible(false);
                        setIsTestPlay(false);
                        setCheckoutOpen(true);
                      }}
                    >
                      Buy Attempt
                    </button>
                  )}
                  <button
                    className="px-6 py-2 rounded-full bg-black border border-white/20 text-white font-bold uppercase tracking-widest text-xs hover:bg-white/10 transition-colors"
                    onClick={() => {
                      setShowExitConfirm(false);
                      // Restore focus to game iframe
                      setTimeout(() => {
                        if (gameFrameRef && gameFrameRef.current) {
                          try {
                            gameFrameRef.current.focus();
                            gameFrameRef.current.contentWindow?.focus();
                          } catch (_) {}
                        }
                      }, 100);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Game Result Modal */}
      {showGameResult && gameResult && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center bg-black/95 px-4 sm:px-6 backdrop-blur-md">
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             className="bg-[#0A0A0A] border border-white/10 p-6 sm:p-10 md:p-12 text-center max-w-lg w-full rounded-sm max-h-[90vh] overflow-y-auto"
           >
              <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 sm:mb-6">
                 <Trophy className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-light text-white mb-2">Run Completed</h2>
              <div className="text-4xl sm:text-5xl font-mono text-white mb-4 tracking-tight">{formatTimeMs(gameResult.completionTime)}</div>
              
              {gameResult.isTestRun ? (
                <div className="text-xs uppercase tracking-widest text-white/40 mb-4">
                  Test run only - score not recorded
                </div>
              ) : gameResult.isRecorded === false ? (
                <div className="text-xs uppercase tracking-widest text-white/40 mb-4">
                  Run completed - score not recorded
                </div>
              ) : gameResult.isNewBest ? (
                <div className="inline-block px-4 py-1 bg-emerald-500/20 border border-emerald-500/30 rounded-full text-xs uppercase tracking-widest text-emerald-400 mb-4">
                  New Best Time!
                </div>
              ) : (
                <div className="text-sm text-white/50 mb-4">
                  Your best: <span className="font-mono text-emerald-400">{formatTimeMs(gameResult.bestTime)}</span>
                </div>
              )}

              {gameResult.rank && (
                 <div className="inline-block px-4 py-1 bg-white/5 border border-white/5 rounded-full text-xs uppercase tracking-widest text-white/60 mb-6 sm:mb-8">
                    Rank #{gameResult.rank}
                 </div>
              )}
              
              <div className="grid gap-3">
                 {gameResult.isTestRun && (
                   <>
                     {/* 1. Restart Free Trial — orange primary */}
                     <button
                       onClick={() => {
                         setShowGameResult(false);
                         setIsTestPlay(true);
                         setPlayVisible(true);
                         setGameKey((k) => k + 1);
                       }}
                       className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-2"
                     >
                       <RotateCcw className="w-3.5 h-3.5" />
                       Restart Free Trial
                     </button>

                     {/* 2. Exit */}
                     <button
                       onClick={() => {
                         closeGameWindow();
                         fetchLeaderboard();
                       }}
                       className="w-full py-3 sm:py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       Exit
                     </button>

                     {/* Divider */}
                     <div className="border-t border-white/10 my-1" />

                     {/* Attempts available display */}
                     <p className="text-[11px] uppercase tracking-widest text-white/45 text-center">
                       Attempts available:{" "}
                       <span className="text-white font-semibold">{attemptsAvailable}</span>
                     </p>

                     {/* 3. Use Attempt + Buy Attempt side by side */}
                     <div className="grid grid-cols-2 gap-3">
                       <button
                         disabled={attemptsAvailable <= 0}
                         onClick={() => {
                           setShowGameResult(false);
                           handlePlayNowClick();
                         }}
                         className={`w-full py-3 sm:py-4 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${
                           attemptsAvailable > 0
                             ? "bg-orange-500 text-white hover:bg-orange-400"
                             : "bg-white/10 text-white/30 cursor-not-allowed"
                         }`}
                       >
                         Start Attempt
                       </button>
                       <button
                         onClick={() => {
                           setShowGameResult(false);
                           setCheckoutOpen(true);
                         }}
                         className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-1.5"
                       >
                         Buy Attempt
                       </button>
                     </div>
                   </>
                 )}

                 {/* Non-test-run result */}
                 {!gameResult.isTestRun && (
                   <>
                     <button
                       onClick={() => {
                         closeGameWindow();
                         fetchLeaderboard();
                       }}
                       className="w-full py-3 sm:py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       OK
                     </button>

                     {/* Divider */}
                     <div className="border-t border-white/10 my-1" />

                     {/* Attempts available display */}
                     <p className="text-[11px] uppercase tracking-widest text-white/45 text-center">
                       Attempts available:{" "}
                       <span className="text-white font-semibold">{attemptsAvailable}</span>
                     </p>

                     {/* Use Attempt + Buy Attempt side by side */}
                     <div className="grid grid-cols-2 gap-3">
                       <button
                         disabled={attemptsAvailable <= 0}
                         onClick={() => {
                           setShowGameResult(false);
                           handlePlayNowClick();
                         }}
                         className={`w-full py-3 sm:py-4 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${
                           attemptsAvailable > 0
                             ? "bg-orange-500 text-white hover:bg-orange-400"
                             : "bg-white/10 text-white/30 cursor-not-allowed"
                         }`}
                       >
                         Use Attempt
                       </button>
                       <button
                         onClick={() => {
                           setShowGameResult(false);
                           setCheckoutOpen(true);
                         }}
                         className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-1.5"
                       >
                         Buy Attempt
                       </button>
                     </div>
                   </>
                 )}
              </div>
           </motion.div>
        </div>
      )}

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        entryFee={feud?.entry_fee_amount}
        entryFeeCurrency={feud?.entry_fee_currency}
        registrationDetails={{
            name: registrationSummary?.name || registration.name,
            email: registrationSummary?.email || registration.email,
            address: registrationSummary?.address || registration.address,
            phone: registrationSummary?.phone || registration.phone,
            username: registrationSummary?.username || registration.username,
            referral_code: registrationSummary?.referrer_code_used || registration.referral_code,
            // Use player_id from registrationSummary (set after free registration)
            player_id: registrationSummary?.player_id || registration.player_id 
        }}
        onPurchased={handlePurchaseSuccess}
      />

      {/* Forgot Password Modal */}
      {forgotPasswordOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4"
          onClick={() => setForgotPasswordOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-sm border border-black/10 bg-white p-8 text-left text-neutral-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-light">Reset Password</h3>
                <p className="mt-1 text-xs text-neutral-500">We'll send you a reset link</p>
              </div>
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(false)}
                className="text-neutral-500 hover:text-neutral-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {forgotPasswordSuccess ? (
              <div className="text-center py-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-neutral-700">Check your email for a password reset link.</p>
                <button
                  onClick={() => {
                    setForgotPasswordOpen(false);
                    setForgotPasswordSuccess(false);
                  }}
                  className="mt-4 px-6 py-2 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Email Address</label>
                  <input
                    type="email"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                    placeholder="your@email.com"
                    required
                  />
                </div>
                {forgotPasswordError && (
                  <div className="text-xs text-red-400">{forgotPasswordError}</div>
                )}
                <button
                  type="submit"
                  disabled={forgotPasswordLoading}
                  className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 disabled:opacity-50"
                >
                  {forgotPasswordLoading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Landing Notice (Bottom Center) */}
      <AnimatePresence>
        {showLandingNotice && (
          <div className="fixed inset-x-0 bottom-4 z-[200] px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="mx-auto w-full max-w-5xl bg-white border border-black/10 p-4 rounded-sm shadow-2xl"
            >
              <div className="relative">
                <div className="px-8">
                  <p className="text-black/80 text-xs font-light leading-relaxed text-center">
                    Player with the best completion time (fastest) wins the item. Register now !
                  </p>
                  <div className="mt-2 flex justify-center items-center">
                    <img src="/feud-logo.png" alt="Feud" className="h-8 w-auto" />
                  </div>
                </div>
                <button
                  onClick={() => setShowLandingNotice(false)}
                  className="absolute right-0 top-0 text-black/30 hover:text-black transition-colors"
                  aria-label="Close Notice"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Spam Notice (Bottom Right) */}
      <AnimatePresence>
        {showSpamNotice && (
          <motion.div
            initial={{ opacity: 0, x: 20, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 20, y: 20 }}
            className="fixed bottom-4 right-4 z-[200] max-w-sm w-[calc(100%-2rem)] bg-white border border-black/10 p-4 rounded-sm shadow-2xl"
          >
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <p className="text-black/80 text-xs font-light leading-relaxed mb-3">
                  Check your spam folder for future communications from the seller, you may be the winner.
                </p>
                <div className="flex justify-center items-center mt-2 opacity-100">
                   <img src="/feud-logo.png" alt="Feud" className="h-8 w-auto" />
                </div>
              </div>
              <button 
                onClick={() => setShowSpamNotice(false)}
                className="text-black/30 hover:text-black transition-colors"
                aria-label="Close Notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
