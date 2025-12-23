import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { Clock3, Gamepad2, Trophy } from "lucide-react";
import Featured05 from "../components/Featured05";
import Timeline from "../components/Timeline";
import AuthModal from "../components/AuthModal";
import BuyAccessModal from "../components/BuyAccessModal";
import CardSwap, { Card } from "../components/CardSwap";
import AttemptResultPopup from "../components/AttemptResultPopup";
import Marquee from "../components/ui/marquee";
import { useCountdown } from "../hooks/useCountdown";
import { useAuth } from "../hooks/useAuth";
import apiClient from "../api/apiClient";
import { SERVICE_BASE_URL, feudGamingPlatformGetUpcomingGamesGET, feudGamingPlatformGetActiveGamesGET, feudGamingPlatformGetWinnerResultsGET, feudGamingPlatformSubmitGameScorePOST, feudGamingPlatformCheckGameStatusGET, feudGamingPlatformGameGameIdGET, feudGamingPlatformGameRoomGET, feudGamingPlatformGetLoggedInUserGET, feudGamingPlatformGamePassAccessGET } from "../api/feudgamingplatformService";
import { paymentPaymentCheckoutPOST } from "../api/paymentService";
import { track } from "@vercel/analytics";
import resolveImageUrl from "../lib/resolveImageUrl";
import DottedMap from "dotted-map";

const isVideoUrl = (url) => typeof url === "string" && /\.(mp4|webm|ogg|mov|mkv)(\?|$)/i.test(url);

// Lightweight animated blur headline based on user's provided style
const buildKeyframes = (from, steps) => {
  const keys = new Set([
    ...Object.keys(from || {}),
    ...steps.flatMap((s) => Object.keys(s || {})),
  ]);
  const keyframes = {};
  keys.forEach((k) => {
    keyframes[k] = [from?.[k], ...steps.map((s) => s?.[k])];
  });
  return keyframes;
};

// Internal component to listen for postMessage events from the game iframe
function MessageListener({ playingGame, iframeRef, onComplete, allowedOrigin = "*", getElapsedMs }) {
  useEffect(() => {
    if (!playingGame) return;
    const handler = (event) => {
      try {
        if (allowedOrigin && allowedOrigin !== "*" && event.origin !== allowedOrigin) return;
      } catch (_) {}
      try {
        const iframeWin = iframeRef?.current?.contentWindow;
        if (iframeWin && event.source && event.source !== iframeWin) return;
      } catch (_) {}

      const data = event?.data;
      let finished = false;
      let timeMs = null;

      if (typeof data === "string") {
        const lower = data.toLowerCase();
        if (lower.includes("feud") && (lower.includes("finished") || lower.includes("complete"))) finished = true;
        const m = data.match(/time(?:ms)?=([0-9]+)/i);
        if (m) timeMs = Number(m[1]);
      } else if (data && typeof data === "object") {
        const type = String(data.type || data.event || data.action || "").toLowerCase();
        if (["feud:game-finished","game_finished","game-finished","finished","complete","completed"].includes(type) || data.finished === true || data.complete === true) {
          finished = true;
        }
        const candidates = [data.completion_time, data.completionTime, data.timeMs, data.time, data.duration];
        for (const v of candidates) {
          if (v != null && isFinite(Number(v))) { timeMs = Number(v); break; }
        }
      }

      if (finished) {
        if (!timeMs && typeof getElapsedMs === "function") {
          timeMs = getElapsedMs();
        }
        try { onComplete?.(timeMs); } catch (_) {}
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [playingGame, iframeRef, onComplete, allowedOrigin, getElapsedMs]);
  return null;
}

function BlurText({
  text = "",
  delay = 200,
  className = "",
  animateBy = "words",
  direction = "top",
  threshold = 0.1,
  rootMargin = "0px",
  animationFrom,
  animationTo,
  easing = (t) => t,
  onAnimationComplete,
  stepDuration = 0.35,
}) {
  const elements = animateBy === "words" ? text.split(" ") : text.split("");
  const [inView, setInView] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(ref.current);
        }
      },
      { threshold, rootMargin }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  const defaultFrom = useMemo(
    () =>
      direction === "top"
        ? { filter: "blur(10px)", opacity: 0, y: -50 }
        : { filter: "blur(10px)", opacity: 0, y: 50 },
    [direction]
  );

  const defaultTo = useMemo(
    () => [
      { filter: "blur(5px)", opacity: 0.5, y: direction === "top" ? 5 : -5 },
      { filter: "blur(0px)", opacity: 1, y: 0 },
    ],
    [direction]
  );

  const fromSnapshot = animationFrom ?? defaultFrom;
  const toSnapshots = animationTo ?? defaultTo;

  const stepCount = toSnapshots.length + 1;
  const totalDuration = stepDuration * (stepCount - 1);
  const times = Array.from(
    { length: stepCount },
    (_, i) => (stepCount === 1 ? 0 : i / (stepCount - 1))
  );

  return (
    <p ref={ref} className={`blur-text ${className} flex flex-wrap`}>
      {elements.map((segment, index) => {
        const animateKeyframes = buildKeyframes(fromSnapshot, toSnapshots);
        const spanTransition = {
          duration: totalDuration,
          times,
          delay: (index * delay) / 1000,
        };
        spanTransition.ease = easing;
        return (
          <motion.span
            className="inline-block will-change-[transform,filter,opacity]"
            key={index}
            initial={fromSnapshot}
            animate={inView ? animateKeyframes : fromSnapshot}
            transition={spanTransition}
            onAnimationComplete={
              index === elements.length - 1 ? onAnimationComplete : undefined
            }
          >
            {segment === " " ? "\u00A0" : segment}
            {animateBy === "words" && index < elements.length - 1 && "\u00A0"}
          </motion.span>
        );
      })}
    </p>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [upcoming, setUpcoming] = useState(null);
  const [nextUpcoming, setNextUpcoming] = useState(null);
  
  const [authOpen, setAuthOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState(null);
  // Track purchases per game id so different upcoming games are independent
  const [purchasedIds, setPurchasedIds] = useState(() => new Set());
  const [playOpen, setPlayOpen] = useState(false);
  const [playingGame, setPlayingGame] = useState(null);
  const [retryBalance, setRetryBalance] = useState(0);
  const [retryAvailable, setRetryAvailable] = useState(false);
  const [hasCompletedPaidAttempt, setHasCompletedPaidAttempt] = useState(false);
  const [currentPlayIsRetry, setCurrentPlayIsRetry] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const [resultPopupOpen, setResultPopupOpen] = useState(false);
  const [latestRank, setLatestRank] = useState(null);
  const [rankImprovement, setRankImprovement] = useState(null);
  const [rankLoading, setRankLoading] = useState(false);
  const [top50Score, setTop50Score] = useState(null);
  const [lastScore, setLastScore] = useState(null);
  const [referralCode, setReferralCode] = useState("");
  const [referralLink, setReferralLink] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const iframeRef = useRef(null);
  const allowedOriginRef = useRef("*");
  const shareStatusTimerRef = useRef(null);
  const lastGameIdRef = useRef(null);
  const attemptElapsedRef = useRef(0);
  const attemptStartRef = useRef(null);
  const communitySectionRef = useRef(null);
  const ACTIVE_ATTEMPT_KEY = "feud_active_attempt_v1";
  const [resumeAttempt, setResumeAttempt] = useState(() => {
    try {
      const raw = typeof window !== "undefined" ? window.localStorage?.getItem(ACTIVE_ATTEMPT_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return { ...parsed, status: parsed.status === "running" ? "paused" : parsed.status };
        }
      }
    } catch (_) {}
    return null;
  });
  const userId = useMemo(() => user?.id ?? user?.user_id ?? user?.uid ?? user?.sub ?? null, [user]);

  useEffect(() => {
    const raw = user?.retries_available ?? user?.retriesAvailable ?? user?.retries ?? 0;
    const parsed = Number(raw);
    setRetryBalance(Number.isFinite(parsed) && parsed > 0 ? parsed : 0);
  }, [user?.id, user?.retries, user?.retries_available, user?.retriesAvailable]);

  useEffect(() => {
    setRetryAvailable(retryBalance > 0);
  }, [retryBalance]);

  useEffect(() => {
    const timer = setTimeout(() => setShowDisclaimer(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const code = user?.referral_code || user?.referral || user?.username || user?.name || "";
    setReferralCode(code || "");
    try {
      const origin = window?.location?.origin;
      if (origin && code) {
        setReferralLink(`${origin}/?ref=${encodeURIComponent(code)}`);
      } else {
        setReferralLink("");
      }
    } catch (_) {
      setReferralLink("");
    }
    return () => {
      if (shareStatusTimerRef.current) {
        clearTimeout(shareStatusTimerRef.current);
      }
    };
  }, [user]);

  useEffect(() => {
    setHasCompletedPaidAttempt(false);
    setCurrentPlayIsRetry(false);
  }, [upcoming?.id, nextUpcoming?.id]);

  useEffect(() => {
    if (resumeAttempt && Number.isFinite(Number(resumeAttempt.elapsedMs))) {
      attemptElapsedRef.current = Number(resumeAttempt.elapsedMs);
    }
  }, [resumeAttempt]);

  // Hydrate purchases and attempt status after auth/login changes so CTA state persists.
  useEffect(() => {
    let cancelled = false;
    async function hydrateState() {
      if (!userId) {
        if (!cancelled) {
          setPurchasedIds(new Set());
          setHasCompletedPaidAttempt(false);
        }
        return;
      }
      // Pull game passes/access
      try {
        const res = await feudGamingPlatformGamePassAccessGET({ query: { user_id: userId } });
        const items = Array.isArray(res) ? res : (res?.items ?? []);
        if (!cancelled) {
          const next = new Set(items.map((p) => String(p?.game_id ?? p?.gameId ?? p?.id)).filter(Boolean));
          setPurchasedIds(next);
        }
      } catch (_) {}

      // Pull game_room entries to detect completed attempts for current game
      try {
        const res = await feudGamingPlatformGameRoomGET({ query: { user_id: userId } });
        const rows = Array.isArray(res) ? res : (res?.items ?? []);
        if (!cancelled) {
          const gid = upcoming?.id || upcoming?.game_id;
          const played = rows.some((r) => {
            const uid = r?.user_id ?? r?.userId;
            const rgid = r?.game_id ?? r?.gameId;
            const status = (r?.status || "").toString().toLowerCase();
            return uid != null && String(uid) === String(userId) && gid != null && String(rgid) === String(gid) && (status === "finished" || status === "complete" || status === "completed");
          });
          setHasCompletedPaidAttempt(played);
        }
      } catch (_) {}
    }
    hydrateState();
    return () => { cancelled = true; };
  }, [userId, upcoming?.id, upcoming?.game_id]);

  useEffect(() => () => {
    if (shareStatusTimerRef.current) {
      clearTimeout(shareStatusTimerRef.current);
    }
  }, []);
  const startTime = useMemo(() => upcoming?.start_time || upcoming?.start_at || upcoming?.start, [upcoming]);
  const heroMedia = useMemo(() => resolveImageUrl(
    upcoming?.video ?? upcoming?.picture ?? upcoming?.image_url ?? upcoming?.banner ?? upcoming?.cover ?? upcoming?.image
  ), [upcoming]);
  const heroIsVideo = useMemo(() => isVideoUrl(heroMedia), [heroMedia]);
  const countdown = useCountdown(startTime, { remainingMs: upcoming?.time_until_start_ms });
  const countdownParts = countdown?.parts;
  const formattedCountdown = {
    days: countdownParts?.days ?? "â€”",
    hours: countdownParts?.hours ?? "â€”",
    minutes: countdownParts?.minutes ?? "â€”",
    seconds: countdownParts?.seconds != null ? String(countdownParts.seconds).padStart(2, "0") : "â€”",
  };
  const nextStartTime = useMemo(() => nextUpcoming?.start_time || nextUpcoming?.start_at || nextUpcoming?.start, [nextUpcoming]);
  const nextCountdown = useCountdown(nextStartTime, { remainingMs: nextUpcoming?.time_until_start_ms });
  const nextCountdownParts = nextCountdown?.parts;
  const formattedNextCountdown = {
    days: nextCountdownParts?.days ?? "â€”",
    hours: nextCountdownParts?.hours ?? "â€”",
    minutes: nextCountdownParts?.minutes ?? "â€”",
    seconds: nextCountdownParts?.seconds != null ? String(nextCountdownParts.seconds).padStart(2, "0") : "â€”",
  };
  const referralSphereImages = useMemo(
    () => [
      { id: "referral-1", src: "https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=400&auto=format&fit=crop", alt: "Portrait" },
      { id: "referral-2", src: "https://images.unsplash.com/photo-1487412912498-0447578fcca8?w=400&auto=format&fit=crop", alt: "Friends" },
      { id: "referral-3", src: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=400&auto=format&fit=crop", alt: "Gaming" },
      { id: "referral-4", src: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=400&auto=format&fit=crop", alt: "Headphones" },
      { id: "referral-5", src: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop", alt: "Group" },
      { id: "referral-6", src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop", alt: "Smile" },
      { id: "referral-7", src: "https://images.unsplash.com/photo-1500336624523-d727130c3328?w=400&auto=format&fit=crop", alt: "Night city" },
      { id: "referral-8", src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop", alt: "Portrait closeup" },
      { id: "referral-9", src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop", alt: "Portrait sunglasses" },
      { id: "referral-10", src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop", alt: "Portrait smile" },
      { id: "referral-11", src: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop", alt: "Headshot" },
      { id: "referral-12", src: "https://images.unsplash.com/photo-1521412644187-c49fa049e84d?w=400&auto=format&fit=crop", alt: "Streets" },
      { id: "referral-13", src: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&auto=format&fit=crop", alt: "Coffee" },
      { id: "referral-14", src: "https://images.unsplash.com/photo-1453728013993-6d66e9c9123a?w=400&auto=format&fit=crop", alt: "Camera" },
      { id: "referral-15", src: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&auto=format&fit=crop", alt: "Mountains" },
      { id: "referral-16", src: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&auto=format&fit=crop", alt: "Adventure" },
      { id: "referral-17", src: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&auto=format&fit=crop", alt: "Studio" },
      { id: "referral-18", src: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&auto=format&fit=crop", alt: "Profile" },
      { id: "referral-19", src: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&auto=format&fit=crop", alt: "Portrait design" },
      { id: "referral-20", src: "https://images.unsplash.com/photo-1521119989659-a83eee488004?w=400&auto=format&fit=crop", alt: "Coder" },
      { id: "referral-21", src: "https://images.unsplash.com/photo-1521119989659-a83eee488004?w=400&auto=format&fit=crop", alt: "Gamer" },
      { id: "referral-22", src: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=400&auto=format&fit=crop", alt: "Chill" },
      { id: "referral-23", src: "https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=400&auto=format&fit=crop", alt: "Vibe" },
      { id: "referral-24", src: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400&auto=format&fit=crop", alt: "Mobile" },
      { id: "referral-25", src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&auto=format&fit=crop", alt: "Laughing friends" },
      { id: "referral-26", src: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&auto=format&fit=crop", alt: "Traveler" },
      { id: "referral-27", src: "https://images.unsplash.com/photo-1487412912498-0447578fcca8?w=400&auto=format&fit=crop", alt: "Bright street" },
      { id: "referral-28", src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop", alt: "Profile energy" },
      { id: "referral-29", src: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&auto=format&fit=crop", alt: "Portrait soft" },
      { id: "referral-30", src: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=400&auto=format&fit=crop", alt: "City crowd" },
      { id: "referral-31", src: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400&auto=format&fit=crop", alt: "Studio glance" },
      { id: "referral-32", src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop", alt: "Sunlit portrait" },
      { id: "referral-33", src: "https://images.unsplash.com/photo-1521412644187-c49fa049e84d?w=400&auto=format&fit=crop", alt: "Street portrait" },
      { id: "referral-34", src: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&auto=format&fit=crop", alt: "Coffee meetup" },
      { id: "referral-35", src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop", alt: "Outdoor smile" },
      { id: "referral-36", src: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=400&auto=format&fit=crop", alt: "Explorer" },
      { id: "referral-37", src: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&auto=format&fit=crop", alt: "Group laugh" },
      { id: "referral-38", src: "https://images.unsplash.com/photo-1453728013993-6d66e9c9123a?w=400&auto=format&fit=crop", alt: "Camera ready" },
      { id: "referral-39", src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop", alt: "Bright smile" },
    ],
    []
  );

  const refreshRetryBalance = useCallback(async () => {
    try {
      const me = await feudGamingPlatformGetLoggedInUserGET();
      if (me && me.retries_available != null) {
        const n = Number(me.retries_available);
        if (Number.isFinite(n)) {
          setRetryBalance(n > 0 ? n : 0);
        }
      }
    } catch (_) {}
  }, []);

  const fetchLatestRankForGame = useCallback(async (gameId) => {
    if (!gameId || !userId) {
      setTop50Score(null);
      setResultPopupOpen(true);
      return null;
    }
    setTop50Score(null);
    setRankLoading(true);
    const prevRankSnapshot = latestRank;
    const deriveCutoffFromRows = (list) => {
      const orderedTimes = (Array.isArray(list) ? list : [])
        .map((row) =>
          Number(
            row?.completion_time ??
            row?.time ??
            row?.time_ms ??
            row?.timeMs ??
            row?.duration ??
            row?.score ??
            row?.value
          )
        )
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b);
      if (!orderedTimes.length) return null;
      if (orderedTimes.length >= 50) return orderedTimes[49];
      return orderedTimes[orderedTimes.length - 1];
    };

    try {
      // First try dedicated current_rank endpoint.
      let bestRank = null;
      let attempts = null;
      let cutoffScore = null;
      let rows = [];
      try {
        const resp = await apiClient.request({
          baseURL: SERVICE_BASE_URL,
          url: "/current_rank",
          method: "GET",
          params: { game_id: gameId },
        });
        const payload = resp?.data ?? resp;
        if (payload && payload.rank != null) {
          const n = Number(payload.rank);
          if (Number.isFinite(n) && n > 0) bestRank = n;
        }
        const cutoffCandidates = [
          payload?.cutoff_time,
          payload?.cutoff,
          payload?.top_50_time,
          payload?.top50_time,
          payload?.top_50_score,
          payload?.top50_score,
          payload?.score_at_50,
          payload?.rank_50_time,
          payload?.rank_50_score,
          payload?.fiftieth_score,
        ];
        for (const v of cutoffCandidates) {
          const parsed = Number(v);
          if (Number.isFinite(parsed) && parsed > 0) { cutoffScore = parsed; break; }
        }
        if (payload && payload.attempts != null) {
          const a = Number(payload.attempts);
          if (Number.isFinite(a)) attempts = a;
        }
      } catch (_) {
        // Ignore and fallback.
      }

      // Fallback to game_room query if needed or to compute the cutoff score.
      if (bestRank == null || cutoffScore == null) {
        try {
          const res = await feudGamingPlatformGameRoomGET({ query: { game_id: gameId } });
          rows = Array.isArray(res) ? res : (res?.items ?? []);
        } catch (_) {
          try {
            const url = new URL(String(SERVICE_BASE_URL).replace(/\/$/, "") + "/game_room");
            url.searchParams.set("game_id", String(gameId));
            const resp = await fetch(url.toString(), { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (resp.ok) {
              const json = await resp.json();
              rows = Array.isArray(json) ? json : (json?.items ?? []);
            }
          } catch (_) {}
        }
      }
      if (bestRank == null && rows.length) {
        const mine = rows.filter((row) => {
          const uid = row?.user_id ?? row?.userId ?? row?.player_id ?? row?.playerId;
          return uid != null && String(uid) === String(userId);
        });
        const ranks = mine
          .map((row) => Number(row?.rank ?? row?.position ?? row?.place ?? row?.rnk))
          .filter((n) => Number.isFinite(n) && n > 0);
        bestRank = ranks.length ? Math.min(...ranks) : null;
      }
      if (cutoffScore == null && rows.length) {
        cutoffScore = deriveCutoffFromRows(rows);
      }

      if (bestRank != null) {
        const improvement = prevRankSnapshot != null && Number.isFinite(prevRankSnapshot)
          ? Math.max(prevRankSnapshot - bestRank, 0)
          : null;
        setRankImprovement(improvement && improvement > 0 ? improvement : null);
        setLatestRank(bestRank);
      } else {
        setLatestRank(null);
        setRankImprovement(null);
      }
      setTop50Score(cutoffScore);
      setResultPopupOpen(true);
      return bestRank;
    } finally {
      setRankLoading(false);
    }
  }, [latestRank, userId]);

  const handleShareReferral = useCallback(async () => {
    const code = referralCode || user?.referral_code || user?.referral || user?.username || user?.name || "";
    const origin = (() => {
      try {
        return window?.location?.origin || "";
      } catch (_) {
        return "";
      }
    })();
    const link = referralLink || (code && origin ? `${origin}/?ref=${encodeURIComponent(code)}` : "");
    const text = code
      ? `Join me on Feud. Use my referral code ${code} to get started: ${link || code}`
      : (link || origin);
    try {
      if (navigator.share && link) {
        await navigator.share({
          title: "Play Feud with me",
          text,
          url: link,
        });
        setShareStatus("Shared successfully");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setShareStatus("Referral copied!");
      } else {
        setShareStatus("Copy not supported here");
      }
    } catch (_) {
      setShareStatus("Unable to share right now");
    } finally {
      if (shareStatusTimerRef.current) clearTimeout(shareStatusTimerRef.current);
      shareStatusTimerRef.current = setTimeout(() => setShareStatus(""), 2500);
    }
  }, [referralCode, referralLink, user]);
  const [featuredId, setFeaturedId] = useState(null);
  const [previousGame, setPreviousGame] = useState(null);
  const [winners, setWinners] = useState([]);
  const [winnersLoading, setWinnersLoading] = useState(false);
  const previousPlayedAt = useMemo(() => {
    if (!previousGame) return null;
    const raw = previousGame.end_time || previousGame.end_at || previousGame.end || previousGame.start_time || previousGame.start_at || previousGame.start;
    if (!raw) return null;
    const ms = typeof raw === 'number' ? raw : Date.parse(raw);
    if (!ms || Number.isNaN(ms)) return null;
    const d = new Date(ms);
    try {
      return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (_) {
      return d.toISOString().slice(0, 10);
    }
  }, [previousGame]);
  // When the game overlay opens, move keyboard focus into the iframe
  // and intercept navigation keys so they control the game, not the page.
  useEffect(() => {
    if (!playOpen) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    const focusIframe = () => {
      try {
        iframe.focus();
      } catch (_) {}
      try {
        if (iframe.contentWindow && typeof iframe.contentWindow.focus === "function") {
          iframe.contentWindow.focus();
        }
      } catch (_) {}
    };

    // Try immediately, and again shortly after load in case the content isn't ready yet.
    focusIframe();
    const onLoad = () => focusIframe();
    iframe.addEventListener("load", onLoad);

    const onKeyDown = (e) => {
      if (!playOpen) return;
      const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "h", "j", "k", "l"];
      if (keys.includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        focusIframe();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      iframe.removeEventListener("load", onLoad);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [playOpen]);

  useEffect(() => {
    let cancelled = false;
    let timer = null;

    const toMs = (v) => {
      if (!v) return undefined;
      if (typeof v === 'number') return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d.getTime();
    };
    const getId = (g) => g?.id ?? g?.game_id ?? g?.slug ?? g?.code ?? null;
    const getKey = (g) => {
      const v = getId(g);
      return v == null ? null : String(v);
    };

    async function load() {
      try {
        // Load both active and upcoming in parallel, preferring fast public fetch first.
        const loadUpcoming = (async () => {
          let list = null;
          try {
            const u = String(SERVICE_BASE_URL).replace(/\/$/, "") + "/get_upcoming_games";
            const r = await fetch(u, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (r.ok) list = await r.json();
          } catch (_) {}
          if (!list) {
            try { list = await feudGamingPlatformGetUpcomingGamesGET(); } catch (_) {}
          }
          return list;
        })();

        const loadActive = (async () => {
          let list = null;
          try {
            const a = String(SERVICE_BASE_URL).replace(/\/$/, "") + "/get_active_games";
            const r = await fetch(a, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (r.ok) list = await r.json();
          } catch (_) {}
          if (!list) {
            try { list = await feudGamingPlatformGetActiveGamesGET(); } catch (_) {}
          }
          return list;
        })();

        const [upcomingList, activeList] = await Promise.all([loadUpcoming, loadActive]);

        const itemsUpcoming = Array.isArray(upcomingList) ? upcomingList : (upcomingList?.items ?? []);
        const arrUpcoming = Array.isArray(itemsUpcoming) ? itemsUpcoming : [];
        const itemsActive = Array.isArray(activeList) ? activeList : (activeList?.items ?? []);
        const arrActive = Array.isArray(itemsActive) ? itemsActive : [];

        // Merge and de-duplicate by id
        const byKey = new Map();
        [...arrActive, ...arrUpcoming].forEach((g) => {
          const k = getKey(g);
          if (k != null && !byKey.has(k)) byKey.set(k, g);
        });
        const arr = Array.from(byKey.values());

        const now = Date.now();
        const isActive = (g) => {
          const status = (g?.status || g?.state || g?.phase || '').toString().toLowerCase();
          const activeFlag = g?.is_active || g?.active || g?.live;
          const startMs = toMs(g?.start_time || g?.start_at || g?.start);
          const endMs = toMs(g?.end_time || g?.end_at || g?.end);
          const inWindow = startMs && now >= startMs && (!endMs || now <= endMs);
          return activeFlag || status === 'active' || status === 'running' || status === 'live' || inWindow;
        };
        const isUpcoming = (g) => {
          const status = (g?.status || g?.state || g?.phase || '').toString().toLowerCase();
          const startMs = toMs(g?.start_time || g?.start_at || g?.start);
          return status === 'upcoming' || (startMs && startMs > now);
        };
        const isClosed = (g) => {
          const status = (g?.status || g?.state || g?.phase || '').toString().toLowerCase();
          const endMs = toMs(g?.end_time || g?.end_at || g?.end);
          return status === 'ended' || status === 'closed' || status === 'finished' || (endMs && now > endMs);
        };

        let picked = null;

        // Always prioritize an active game if any exist.
        const actives = arr.filter(isActive);
        if (actives.length) {
          actives.sort((a, b) => (toMs(b?.start_time || b?.start_at || b?.start) ?? 0) - (toMs(a?.start_time || a?.start_at || a?.start) ?? 0));
          picked = actives[0];
        } else {
          // If no active game, keep previously featured while not closed; otherwise pick nearest upcoming.
          if (featuredId) {
            const current = arr.find((g) => String(getId(g)) === String(featuredId));
            if (current && !isClosed(current)) {
              picked = current;
            }
          }
          if (!picked) {
            const future = arr.filter(isUpcoming);
            future.sort((a, b) => (toMs(a?.start_time || a?.start_at || a?.start) ?? Infinity) - (toMs(b?.start_time || b?.start_at || b?.start) ?? Infinity));
            picked = future[0] ?? null;
          }
        }

        // Determine the next upcoming game following the featured/active one
        let nextPick = null;
        try {
          const future = arr
            .filter(isUpcoming)
            .sort((a, b) => (toMs(a?.start_time || a?.start_at || a?.start) ?? Infinity) - (toMs(b?.start_time || b?.start_at || b?.start) ?? Infinity));
          const featuredKey = picked ? getKey(picked) : null;
          nextPick = future.find((g) => String(getId(g)) !== String(featuredKey)) ?? null;
        } catch (_) {
          nextPick = null;
        }

        // Derive previous closed game (most recent ended)
        let prev = null;
        try {
          const closedList = arr.filter(isClosed);
          closedList.sort((a, b) => (toMs(b?.end_time || b?.end_at || b?.end) ?? 0) - (toMs(a?.end_time || a?.end_at || a?.end) ?? 0));
          prev = closedList[0] ?? null;
        } catch (_) { prev = null; }

        const enrichWithStatus = async (g) => {
          const gid = getId(g);
          if (!g || gid == null) return g;
          try {
            const statusRes = await feudGamingPlatformCheckGameStatusGET({ query: { game_id: gid } });
            if (statusRes && (statusRes.time_until_start_ms != null || statusRes.current_status)) {
              return {
                ...g,
                time_until_start_ms: statusRes.time_until_start_ms ?? g.time_until_start_ms,
                status: statusRes.current_status ?? g.status,
              };
            }
          } catch (_) {}
          return g;
        };

        const enrichWithDetails = async (g) => {
          const gid = getId(g);
          if (!g || gid == null) return g;
          try {
            const detail = await feudGamingPlatformGameGameIdGET({ pathParams: { game_id: gid } });
            if (detail && typeof detail === "object") {
              return { ...g, ...detail };
            }
          } catch (_) {}
          return g;
        };

        const enrichGame = async (g) => {
          const withDetails = await enrichWithDetails(g);
          const withStatus = await enrichWithStatus(withDetails);
          return withStatus;
        };

        const [pickedEnriched, nextPickEnriched] = await Promise.all([
          enrichGame(picked),
          enrichGame(nextPick),
        ]);

        if (!cancelled) {
          setUpcoming(pickedEnriched ?? null);
          setFeaturedId(pickedEnriched ? getKey(pickedEnriched) : null);
          setNextUpcoming(nextPickEnriched);
          setPreviousGame(prev);
        }

        // Load winners for previous game
        if (!cancelled && prev) {
          const gid = getId(prev);
          setWinnersLoading(true);
          try {
            const res = await feudGamingPlatformGetWinnerResultsGET({ query: { game_id: gid } });
            const list = Array.isArray(res) ? res : (res?.result1 ?? res?.items ?? []);
            if (!cancelled) setWinners(Array.isArray(list) ? list : []);
          } catch (_) {
            try {
              const resp = await apiClient.request({ baseURL: SERVICE_BASE_URL, url: "/winner", method: "GET" });
              const all = Array.isArray(resp?.data) ? resp.data : [];
              if (!cancelled) setWinners(all.filter((w) => String(w?.game_id) === String(gid)));
            } catch (_) {
              if (!cancelled) setWinners([]);
            }
          } finally {
            if (!cancelled) setWinnersLoading(false);
          }
        }
      } catch (_) {
        if (!cancelled) {
          setUpcoming(null);
          setNextUpcoming(null);
          setPreviousGame(null);
          setWinners([]);
          setWinnersLoading(false);
        }
      }
    }

    load();
    // Poll periodically to keep hero in sync with backend transitions
    timer = setInterval(load, 30000);

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, [featuredId]);

  const isActiveGame = useMemo(() => {
    if (!upcoming) return false;
    const toMs = (v) => {
      if (!v) return undefined;
      if (typeof v === 'number') return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d.getTime();
    };
    const status = (upcoming?.status || upcoming?.state || upcoming?.phase || '').toString().toLowerCase();
    const activeFlag = upcoming?.is_active || upcoming?.active || upcoming?.live;
    const startMs = toMs(upcoming?.start_time || upcoming?.start_at || upcoming?.start);
    const endMs = toMs(upcoming?.end_time || upcoming?.end_at || upcoming?.end);
    const now = Date.now();
    const inWindow = startMs && now >= startMs && (!endMs || now <= endMs);
    return Boolean(activeFlag || status === 'active' || status === 'running' || status === 'live' || inWindow);
  }, [upcoming]);

  const isUpcomingGame = useMemo(() => {
    if (!upcoming) return false;
    const toMs = (v) => {
      if (!v) return undefined;
      if (typeof v === 'number') return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d.getTime();
    };
    const status = (upcoming?.status || upcoming?.state || upcoming?.phase || '').toString().toLowerCase();
    const startMs = toMs(upcoming?.start_time || upcoming?.start_at || upcoming?.start);
    return Boolean(status === 'upcoming' || (startMs && startMs > Date.now()));
  }, [upcoming]);

  const activeEndTimeLabel = useMemo(() => {
    if (!upcoming) return null;
    const raw =
      upcoming?.end_time ??
      upcoming?.end_at ??
      upcoming?.end ??
      upcoming?.end_window ??
      upcoming?.endWindow ??
      upcoming?.endTime ??
      upcoming?.endAt ??
      upcoming?.endTimeMs ??
      upcoming?.end_timestamp;
    if (!raw) return null;
    const numeric = Number(raw);
    const ms = Number.isFinite(numeric)
      ? (numeric > 1e12 ? numeric : numeric * 1000)
      : (() => {
        const d = new Date(raw);
        const t = d.getTime();
        return Number.isNaN(t) ? null : t;
      })();
    if (Number.isFinite(ms)) {
      const date = new Date(ms);
      if (!Number.isNaN(date.getTime())) {
        try {
          return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
        } catch (_) {
          return date.toLocaleString();
        }
      }
    }
    // Fallback to raw value if we cannot parse
    return typeof raw === "string" ? raw : String(raw);
  }, [upcoming]);

  // Resolve which URL the embedded game should load.
  // Falls back to the local ASTRAY build if the API does not provide one.
  const getPlayUrlForGame = useCallback((game) => {
    if (!game) return "/games/ASTRAY/index.html";
    return game.play_url || "/games/ASTRAY/index.html";
  }, []);

  const persistResumeAttempt = useCallback((attempt) => {
    setResumeAttempt(attempt);
    try {
      if (typeof window === "undefined") return;
      if (attempt) {
        const payload = {
          gameId: attempt.gameId ?? attempt?.game?.id ?? attempt?.game?.game_id ?? null,
          playUrl: attempt.playUrl ?? attempt?.game?.play_url ?? null,
          elapsedMs: Number(attempt.elapsedMs) || 0,
          status: attempt.status || "paused",
          isRetryAttempt: Boolean(attempt.isRetryAttempt),
          game: attempt.game ? {
            id: attempt.game.id ?? attempt.game.game_id ?? attempt.game.gameId ?? null,
            game_id: attempt.game.game_id ?? attempt.game.id ?? attempt.game.gameId ?? null,
            title: attempt.game.title ?? attempt.game.name ?? attempt.game.game_title ?? attempt.game.gameName,
            name: attempt.game.name ?? attempt.game.title ?? attempt.game.game_name ?? attempt.game.gameTitle,
            play_url: attempt.game.play_url ?? attempt.playUrl ?? null,
            short_description: attempt.game.short_description,
            description: attempt.game.description,
            winners: attempt.game.winners,
            prize_per_winner: attempt.game.prize_per_winner ?? attempt.game.winner_prize,
            winner_prize: attempt.game.winner_prize ?? attempt.game.prize_per_winner,
            image: attempt.game.image ?? attempt.game.image_url ?? attempt.game.banner ?? attempt.game.cover,
            video: attempt.game.video,
          } : null,
        };
        window.localStorage?.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(payload));
      } else {
        window.localStorage?.removeItem(ACTIVE_ATTEMPT_KEY);
      }
    } catch (_) {}
  }, []);

  const clearResumeAttempt = useCallback(() => {
    attemptElapsedRef.current = 0;
    attemptStartRef.current = null;
    persistResumeAttempt(null);
  }, [persistResumeAttempt]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleBeforeUnload = () => {
      if (playOpen) {
        const now = Date.now();
        if (attemptStartRef.current) {
          attemptElapsedRef.current += Math.max(0, now - attemptStartRef.current);
          attemptStartRef.current = null;
        }
        if (resumeAttempt && resumeAttempt.gameId) {
          persistResumeAttempt({
            ...resumeAttempt,
            elapsedMs: attemptElapsedRef.current,
            status: "paused",
          });
        }
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [persistResumeAttempt, playOpen, resumeAttempt]);

  const getCurrentAttemptElapsedMs = useCallback(() => {
    const running = attemptStartRef.current ? Date.now() - attemptStartRef.current : 0;
    const base = Number(attemptElapsedRef.current) || 0;
    return base + (running > 0 ? running : 0);
  }, []);

  const beginAttempt = useCallback((gameObj, { isRetryAttempt = false, fromResume = false } = {}) => {
    if (!gameObj) return;
    const playUrl = (fromResume && resumeAttempt?.playUrl) ? resumeAttempt.playUrl : getPlayUrlForGame(gameObj);
    const gid = gameObj?.id ?? gameObj?.game_id ?? gameObj?.gameId ?? resumeAttempt?.gameId ?? null;
    if (fromResume) {
      attemptElapsedRef.current = Number(resumeAttempt?.elapsedMs) || 0;
    } else {
      attemptElapsedRef.current = 0;
    }
    const retryFlag = fromResume ? Boolean(resumeAttempt?.isRetryAttempt) : Boolean(isRetryAttempt);
    attemptStartRef.current = Date.now();
    const attemptState = {
      gameId: gid != null ? String(gid) : null,
      playUrl,
      elapsedMs: attemptElapsedRef.current,
      status: "running",
      isRetryAttempt: retryFlag,
      game: { ...(gameObj || {}) },
    };
    persistResumeAttempt(attemptState);
    setCurrentPlayIsRetry(retryFlag);
    setPlayingGame({ ...(gameObj || {}), play_url: playUrl });
    setPlayOpen(true);
    try { allowedOriginRef.current = new URL(playUrl, window.location.href).origin; } catch (_) { allowedOriginRef.current = "*"; }
  }, [getPlayUrlForGame, persistResumeAttempt, resumeAttempt]);

  const pauseCurrentAttempt = useCallback(() => {
    const now = Date.now();
    if (attemptStartRef.current) {
      attemptElapsedRef.current += Math.max(0, now - attemptStartRef.current);
      attemptStartRef.current = null;
    }
    if (resumeAttempt && resumeAttempt.gameId) {
      persistResumeAttempt({
        ...resumeAttempt,
        elapsedMs: attemptElapsedRef.current,
        status: "paused",
        isRetryAttempt: resumeAttempt?.isRetryAttempt ?? currentPlayIsRetry,
      });
    }
    setPlayOpen(false);
    setPlayingGame(null);
  }, [currentPlayIsRetry, persistResumeAttempt, resumeAttempt]);

  const resumeSavedAttempt = useCallback(() => {
    if (!resumeAttempt) return;
    const gameObj = resumeAttempt.game || upcoming || nextUpcoming || playingGame || null;
    if (!gameObj) return;
    beginAttempt(gameObj, { isRetryAttempt: false, fromResume: true });
  }, [beginAttempt, nextUpcoming, playingGame, resumeAttempt, upcoming]);

  const handlePaidRetryPurchase = useCallback(async (gameId, gameObj) => {
    if (!gameId) return;
    try {
      await paymentPaymentCheckoutPOST({ data: { game_id: Number(gameId) } });
      if (gameId != null) {
        setPurchasedIds((prev) => {
          const next = new Set(prev);
          next.add(String(gameId));
          return next;
        });
      }
      if (gameObj) {
        beginAttempt(gameObj, { isRetryAttempt: false, fromResume: false });
      }
    } catch (e) {
      console.error("Unable to start paid retry", e);
    }
  }, [beginAttempt]);

  const primaryCta = () => {
    const currentId = upcoming?.id || upcoming?.game_id || null;
    if (!user) return { type: 'button', label: 'Join Game', action: () => setAuthOpen(true), disabled: false };
    if (!currentId || !purchasedIds.has(String(currentId))) return { type: 'button', label: 'Buy Access - $6', action: () => { setSelectedGameId(currentId); setBuyOpen(true); }, disabled: false };
    if (isUpcomingGame) return { type: 'text', label: 'Access successfully purchased, Feud starting soon !', action: null, disabled: true };
    if (isActiveGame) {
      const hasPausedAttempt = resumeAttempt && resumeAttempt.status === "paused" && String(resumeAttempt.gameId) === String(currentId);
      if (hasPausedAttempt) {
        return { type: 'button', label: 'Resume Attempt', action: () => resumeSavedAttempt(), disabled: false };
      }
      const openGame = (isRetryAttempt) => {
        const g = upcoming;
        beginAttempt(g, { isRetryAttempt, fromResume: false });
      };
      if (hasCompletedPaidAttempt) {
        if (retryAvailable) {
          return { type: 'button', label: 'Use Retry', action: () => openGame(true), disabled: false };
        }
        return { type: 'button', label: 'Try Again - $6', action: () => handlePaidRetryPurchase(currentId, upcoming), disabled: false };
      }
      return { type: 'button', label: 'Play Now', action: () => openGame(false), disabled: false };
    }
    return { type: 'text', label: 'Access purchased successfully', action: null, disabled: true };
  };

  const cta = primaryCta();
  const btnStyle = (typeof cta.label === 'string' && cta.label.startsWith('Buy Access'))
    ? "bg-green-600 hover:bg-green-700"
    : (cta.label === 'Play Now' || cta.label === 'Use Retry' || cta.label === 'Resume Attempt' ? "bg-orange-600 hover:bg-orange-700" : "bg-primary-600 hover:bg-primary-700");
  const gameTitle = upcoming?.title || upcoming?.name || "Next Feud coming soon";
  const gameDesc = upcoming?.short_description || upcoming?.description || "We will announce the next round shortly.";
  const prizePerWinnerRaw = upcoming?.winner_prize ?? upcoming?.prize_per_winner ?? upcoming?.prize;
  const winnersCount = upcoming?.winners || upcoming?.num_winners || upcoming?.total_winners || 50;
  const isTop50Rank = Number.isFinite(latestRank) && latestRank > 0 ? latestRank <= 50 : false;

  // Next-upcoming derived values
  const nextGameTitle = nextUpcoming?.title || nextUpcoming?.name || "Next Feud";
  const nextGameDesc = nextUpcoming?.short_description || nextUpcoming?.description || null;
  const nextPrizePerWinner = nextUpcoming?.winner_prize ?? nextUpcoming?.prize_per_winner ?? nextUpcoming?.prize ?? 0;
  const nextWinners = nextUpcoming?.winners || nextUpcoming?.num_winners || nextUpcoming?.total_winners || 50;
  const nextMedia = useMemo(() => resolveImageUrl(
    nextUpcoming?.video ?? nextUpcoming?.picture ?? nextUpcoming?.image_url ?? nextUpcoming?.banner ?? nextUpcoming?.cover ?? nextUpcoming?.image
  ), [nextUpcoming]);
  const nextIsVideo = useMemo(() => isVideoUrl(nextMedia), [nextMedia]);

  // Next-feud status helpers and CTA
  const isNextActiveGame = useMemo(() => {
    if (!nextUpcoming) return false;
    const toMs = (v) => {
      if (!v) return undefined;
      if (typeof v === 'number') return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d.getTime();
    };
    const status = (nextUpcoming?.status || nextUpcoming?.state || nextUpcoming?.phase || '').toString().toLowerCase();
    const activeFlag = nextUpcoming?.is_active || nextUpcoming?.active || nextUpcoming?.live;
    const startMs = toMs(nextUpcoming?.start_time || nextUpcoming?.start_at || nextUpcoming?.start);
    const endMs = toMs(nextUpcoming?.end_time || nextUpcoming?.end_at || nextUpcoming?.end);
    const now = Date.now();
    const inWindow = startMs && now >= startMs && (!endMs || now <= endMs);
    return Boolean(activeFlag || status === 'active' || status === 'running' || status === 'live' || inWindow);
  }, [nextUpcoming]);

  const isNextUpcomingGame = useMemo(() => {
    if (!nextUpcoming) return false;
    const toMs = (v) => {
      if (!v) return undefined;
      if (typeof v === 'number') return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? undefined : d.getTime();
    };
    const status = (nextUpcoming?.status || nextUpcoming?.state || nextUpcoming?.phase || '').toString().toLowerCase();
    const startMs = toMs(nextUpcoming?.start_time || nextUpcoming?.start_at || nextUpcoming?.start);
    return Boolean(status === 'upcoming' || (startMs && startMs > Date.now()));
  }, [nextUpcoming]);

  const nextCta = () => {
    if (!nextUpcoming) return { type: 'text', label: '', action: null, disabled: true };
    const nextId = nextUpcoming?.id || nextUpcoming?.game_id || null;
    if (!user) return { type: 'button', label: 'Join Game', action: () => setAuthOpen(true), disabled: false };
    if (!nextId || !purchasedIds.has(String(nextId))) return { type: 'button', label: 'Buy Access - $6', action: () => { setSelectedGameId(nextId); setBuyOpen(true); }, disabled: false };
    if (isNextUpcomingGame) return { type: 'text', label: 'Access successfully purchased, Feud starting soon.', action: null, disabled: true };
    if (isNextActiveGame) {
      const hasPausedAttempt = resumeAttempt && resumeAttempt.status === "paused" && String(resumeAttempt.gameId) === String(nextId);
      if (hasPausedAttempt) {
        return { type: 'button', label: 'Resume Attempt', action: () => resumeSavedAttempt(), disabled: false };
      }
      const openNextGame = (isRetryAttempt) => {
        const g = nextUpcoming;
        beginAttempt(g, { isRetryAttempt, fromResume: false });
      };
      if (hasCompletedPaidAttempt) {
        if (retryAvailable) {
          return { type: 'button', label: 'Use Retry', action: () => openNextGame(true), disabled: false };
        }
        return { type: 'button', label: 'Try Again - $6', action: () => handlePaidRetryPurchase(nextId, nextUpcoming), disabled: false };
      }
      return { type: 'button', label: 'Play Now', action: () => openNextGame(false), disabled: false };
    }
    return { type: 'text', label: 'Access successfully purchased, Feud starting soon.', action: null, disabled: true };
  };
  const nextCtaConfig = nextCta();
  const nextBtnStyle = (typeof nextCtaConfig.label === 'string' && nextCtaConfig.label.startsWith('Buy Access'))
    ? "bg-green-600 hover:bg-green-700"
    : (nextCtaConfig.label === 'Play Now' || nextCtaConfig.label === 'Use Retry' || nextCtaConfig.label === 'Resume Attempt' ? "bg-orange-600 hover:bg-orange-700" : "bg-primary-600 hover:bg-primary-700");

  const startGameAfterPurchase = useCallback((gameId, { openPopup = false } = {}) => {
    if (!gameId) return;
    const match =
      (upcoming && String(upcoming?.id || upcoming?.game_id) === String(gameId) && upcoming) ||
      (nextUpcoming && String(nextUpcoming?.id || nextUpcoming?.game_id) === String(gameId) && nextUpcoming) ||
      null;
    const g = match || upcoming;
    const gameObj = g ? { ...g, id: g?.id ?? g?.game_id ?? gameId, game_id: g?.game_id ?? g?.id ?? gameId } : { id: gameId, game_id: gameId };
    beginAttempt(gameObj, { isRetryAttempt: false, fromResume: false });
    setResultPopupOpen(Boolean(openPopup));
    setLatestRank(null);
    setRankImprovement(null);
    setTop50Score(null);
    setLastScore(null);
  }, [beginAttempt, nextUpcoming, upcoming]);

  const handleRetryFromPopup = useCallback(() => {
    setResultPopupOpen(false);
    const gid =
      lastGameIdRef.current ||
      playingGame?.id ||
      playingGame?.game_id ||
      upcoming?.id ||
      upcoming?.game_id ||
      nextUpcoming?.id ||
      nextUpcoming?.game_id ||
      selectedGameId ||
      null;
    const targetGame = playingGame || upcoming || nextUpcoming || null;
    if (gid != null) {
      handlePaidRetryPurchase(gid, targetGame);
    }
  }, [handlePaidRetryPurchase, lastGameIdRef, nextUpcoming, playingGame, selectedGameId, upcoming]);

  const worldMapDots = useMemo(() => [
    { start: { lat: 37.7749, lng: -122.4194 }, end: { lat: 6.5244, lng: 3.3792 } },   // SF â†’ Lagos
    { start: { lat: 25.7617, lng: -80.1918 }, end: { lat: -33.9249, lng: 18.4241 } }, // Miami â†’ Cape Town
    { start: { lat: 51.5074, lng: -0.1278 }, end: { lat: 28.6139, lng: 77.2090 } },   // London â†’ New Delhi
    { start: { lat: 55.7558, lng: 37.6173 }, end: { lat: 1.3521, lng: 103.8198 } },   // Moscow â†’ Singapore
    { start: { lat: 35.6762, lng: 139.6503 }, end: { lat: -33.8688, lng: 151.2093 } },// Tokyo â†’ Sydney
  ], []);

  const handleDiscordClick = useCallback((e) => {
    if (!user) {
      e.preventDefault();
      navigate("/login");
      return;
    }
    // Let the anchor open the invite in a new tab for logged-in users
  }, [navigate, user]);

  const scrollToCommunity = useCallback(() => {
    if (!communitySectionRef.current) return;
    try {
      communitySectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (_) {
      communitySectionRef.current.scrollIntoView();
    }
  }, []);

  const footerMainLinks = [
    { href: "/#second-section", label: "About" },
    { href: "/games", label: "Games" },
    { href: "/contact", label: "Contact" },
    { href: "/disclaimer", label: "Disclaimer" },
  ];
  if (user) footerMainLinks.push({ href: "/profile", label: "Profile" });

  const footerLegalLinks = [
    { href: "/disclaimer", label: "Responsible Play" },
  ];

  const footerCopyright = {
    text: "Â© Feud, 2025",
    license: "All rights reserved.",
  };

  return (
    <div className="page-shell relative min-h-screen overflow-y-auto sm:overflow-y-hidden -mt-20 bg-white dark:bg-[#0b0b0d]">
      <motion.button
        type="button"
        onClick={scrollToCommunity}
        aria-label="Jump to FEUD community"
        className="fixed right-4 sm:right-6 top-1/2 -translate-y-1/2 z-50 h-12 w-12 rounded-full bg-[#5865F2] text-white shadow-lg shadow-indigo-500/30 transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#5865F2] flex items-center justify-center"
        animate={{ scale: [1, 1.06, 1], boxShadow: ["0 10px 25px rgba(88,101,242,0.25)", "0 14px 30px rgba(88,101,242,0.3)", "0 10px 25px rgba(88,101,242,0.25)"] }}
        transition={{ duration: 2.6, repeat: Infinity, repeatType: "loop", ease: "easeInOut" }}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          role="img"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="currentColor"
        >
          <path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.5.07.07 0 00-.074.034c-.211.375-.444.864-.608 1.248-1.84-.276-3.68-.276-5.486 0-.164-.401-.41-.873-.622-1.248a.07.07 0 00-.074-.034 19.736 19.736 0 00-4.885 1.5.064.064 0 00-.029.026C.533 9.045-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 006.001 3.049.07.07 0 00.075-.026c.462-.63.873-1.295 1.226-1.994a.07.07 0 00-.04-.098 13.181 13.181 0 01-1.872-.892.07.07 0 01-.007-.118c.126-.094.252-.192.372-.291a.07.07 0 01.073-.01c3.927 1.793 8.18 1.793 12.061 0a.07.07 0 01.074.009c.12.099.246.198.373.292a.07.07 0 01-.006.117 12.641 12.641 0 01-1.873.892.07.07 0 00-.039.099c.36.698.771 1.362 1.225 1.993a.07.07 0 00.075.027 19.86 19.86 0 006.002-3.05.082.082 0 00.03-.056c.5-5.177-.838-9.674-3.548-13.662a.06.06 0 00-.029-.026zm-12.01 12.1c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.096 2.157 2.419 0 1.334-.955 2.419-2.157 2.419zm7.384 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.096 2.157 2.419 0 1.334-.946 2.419-2.157 2.419z"></path>
        </svg>
      </motion.button>
      {/* Hero section (top only) */}
      <section className="relative w-full min-h-screen overflow-hidden">
        <div className="absolute inset-0 no-invert pointer-events-none">
          {heroMedia && heroIsVideo ? (
            <motion.video
              key={heroMedia}
              src={heroMedia}
              className="absolute inset-0 w-full h-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            />
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: heroMedia
                  ? `linear-gradient(180deg, rgba(0,0,0,0.2), rgba(0,0,0,0.2)), url(${heroMedia})`
                  : "var(--feud-page-bg)",
                backgroundSize: heroMedia ? "cover" : "auto",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
              }}
            />
          )}
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Soft overlay so the global gradient shines through */}

        <div className="absolute inset-x-0 top-0 z-30 pointer-events-none">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative flex h-16 items-center justify-center md:justify-center overflow-hidden z-30 pointer-events-none">
              <AnimatePresence mode="wait">
                {showDisclaimer ? (
                  <motion.div
                    key="disclaimer"
                    initial={{ y: 0, opacity: 1 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -24, opacity: 0 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-red-200 bg-white/90 px-4 sm:px-5 text-xs sm:text-sm font-semibold text-red-700 shadow-sm backdrop-blur pointer-events-auto"
                  >
                    This is a skill-based game competition platform, NOT A GAMBLING SITE.
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
          <div className="flex min-h-[calc(100vh-4rem)] items-center">
            <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6 }}
            className="max-w-xl rounded-xl p-6 bg-white/80 backdrop-blur-md shadow-xl border-4 border-[#121331]">
            <div className="text-3xl sm:text-4xl font-bold text-primary-900">{gameTitle}</div>
            <div className="mt-2 text-gray-700">{gameDesc}</div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-white/70 border border-gray-200 p-3">
                <div className="text-gray-500">Prize per winner</div>
                <div className="text-lg font-semibold text-primary-800">
                  {(() => {
                    const num = Number(prizePerWinnerRaw);
                    if (Number.isFinite(num)) return num.toLocaleString();
                    if (prizePerWinnerRaw != null && prizePerWinnerRaw !== "") return String(prizePerWinnerRaw);
                    return "0";
                  })()}
                </div>
              </div>
              <div className="rounded-lg bg-white/70 border border-gray-200 p-3">
                <div className="text-gray-500">Winners</div>
                <div className="text-lg font-semibold text-primary-800">{winnersCount}</div>
              </div>
            </div>

            {!isActiveGame && (
              <div className="mt-4">
                <div className="text-gray-600 mb-2">Starts in</div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: "Days", value: formattedCountdown.days },
                    { label: "Hours", value: formattedCountdown.hours },
                    { label: "Minutes", value: formattedCountdown.minutes },
                    { label: "Seconds", value: formattedCountdown.seconds },
                  ].map((item) => (
                    <div key={item.label} className="rounded-md border border-gray-200 bg-white/70 px-2 py-1.5">
                      <div className="text-lg font-semibold text-gray-900">{item.value}</div>
                      <div className="text-[10px] uppercase text-gray-500 tracking-wide">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isActiveGame && activeEndTimeLabel && (
              <div className="mt-5 text-sm text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-red-500 animate-pulse" aria-hidden />
                <span>Ends at <span className="font-semibold text-gray-900 dark:text-white">{activeEndTimeLabel}</span></span>
              </div>
            )}

            <div className="mt-6">
              <AnimatePresence mode="wait" initial={false}>
                {cta.type === 'button' ? (
                  <motion.button
                    key={cta.label}
                    disabled={cta.disabled}
                    onClick={cta.action}
                    className={`w-full ${btnStyle} text-white py-3 rounded-lg text-lg font-medium disabled:opacity-50`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={cta.label === 'Play Now' ? { opacity: 1, scale: [1, 1.04, 1], boxShadow: [
                      '0 0 0 0 rgba(234,88,12,0.6)',
                      '0 0 0 12px rgba(234,88,12,0)',
                      '0 0 0 0 rgba(234,88,12,0)'
                    ] } : { opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={cta.label === 'Play Now' ? { duration: 1.4, repeat: Infinity, repeatType: 'loop', ease: 'easeInOut' } : { duration: 0.3, ease: 'easeOut' }}
                  >
                    {cta.label}
                  </motion.button>
                ) : (
                  <motion.div
                    key={cta.label}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.25 }}
                    className="w-full text-center text-green-700 font-medium"
                  >
                    {cta.label}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
          </div>
        </div>
      </section>

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          // AuthProvider updates user immediately; CTA switches to "Buy Access"
        }}
      />

      <BuyAccessModal
        open={buyOpen}
        onClose={() => setBuyOpen(false)}
        gameId={selectedGameId ?? (upcoming?.id || upcoming?.game_id)}
        onPurchased={(id, meta) => {
          if (id != null) {
            setPurchasedIds(prev => { const next = new Set(prev); next.add(String(id)); return next; });
          }
          setBuyOpen(false);
          if (meta?.fromTestPay) {
            startGameAfterPurchase(id || selectedGameId || upcoming?.id || upcoming?.game_id, { openPopup: true });
          }
        }}
      />

      <AttemptResultPopup
        open={resultPopupOpen}
        rank={latestRank}
        top50Score={top50Score}
        userScore={lastScore}
        isTop50={isTop50Rank}
        improvedBy={rankImprovement}
        onClose={() => setResultPopupOpen(false)}
        onRetry={handleRetryFromPopup}
        onShareReferral={handleShareReferral}
        shareStatus={shareStatus}
        rankLoading={rankLoading}
      />

      {playOpen && (
        <div className="fixed inset-0 z-[9999] bg-black">
          <div className="hidden" onClick={() => { pauseCurrentAttempt(); }} />
          <div className="relative w-full h-full overflow-hidden">
            <div className="absolute top-0 right-0 p-4 z-[10000]">
              <div className="hidden">{playingGame?.title || playingGame?.name || gameTitle}</div>
              <button
                onClick={() => { pauseCurrentAttempt(); }}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close"
              >
                âœ•
              </button>
            </div>
            <div className="absolute inset-0 p-0">
              {playingGame?.play_url ? (
                <iframe
                  title="Game"
                  src={playingGame.play_url}
                  className="w-full h-full block no-invert"
                  data-no-invert="true"
                  tabIndex={0}
                  ref={iframeRef}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-200">
                  The game will open here when available.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Listen for game completion from the iframe via postMessage */}
      {playOpen && (
        <MessageListener
          playingGame={playingGame}
          iframeRef={iframeRef}
          onComplete={async (timeMs) => {
            const gid =
              playingGame?.id ||
              playingGame?.game_id ||
              upcoming?.id ||
              upcoming?.game_id ||
              null;
            let submissionAccepted = false;
            const numericTime = Number(timeMs);
            let attemptNumber = null;
            if (gid != null && Number.isFinite(numericTime) && numericTime > 0) {
              try {
                const payload = {
                  game_id: Number(gid),
                  completion_time: Math.round(numericTime),
                };
                setLastScore(payload.completion_time);
                if (user) {
                  if (user.username || user.name) {
                    payload.username = user.username || user.name;
                  }
                  if (user.email) {
                    payload.email = user.email;
                  }
                }
                if (currentPlayIsRetry) {
                  payload.is_retry = true;
                }
                const res = await feudGamingPlatformSubmitGameScorePOST({ data: payload });
                submissionAccepted = res != null;
                if (submissionAccepted && res && typeof res === "object") {
                  attemptNumber = res.attempt_number ?? attemptNumber;
                  const completionVal =
                    res.completion_time ??
                    res.time ??
                    res.time_ms ??
                    res.timeMs ??
                    res.duration ??
                    res.score ??
                    null;
                  if (Number.isFinite(Number(completionVal)) && Number(completionVal) > 0) {
                    setLastScore(Math.round(Number(completionVal)));
                  }
                  if (Object.prototype.hasOwnProperty.call(res, "retry_granted")) {
                    const granted = Boolean(res.retry_granted);
                    if (granted) {
                      const payload = {};
                      if (userId != null) payload.referrer_id = userId;
                      if (res?.referred_user_id != null) payload.referred_user_id = res.referred_user_id;
                      if (res?.game_pass_id != null) payload.game_pass_id = res.game_pass_id;
                      if (res?.amount != null) payload.purchase_amount = res.amount;
                      if (res?.currency != null) payload.currency = res.currency;
                      if (Object.keys(payload).length) {
                        track("free_retry_granted", payload);
                      } else {
                        track("free_retry_granted");
                      }
                      setRetryBalance((prev) => {
                        const numeric = Number(prev);
                        return Number.isFinite(numeric) ? numeric + 1 : 1;
                      });
                    }
                  }
                }
              } catch (_) {
                // ignore submission errors; still close overlay
              }
            }
            if (submissionAccepted) {
              if (!currentPlayIsRetry && hasCompletedPaidAttempt) {
                const paidPayload = {};
                if (userId != null) paidPayload.user_id = userId;
                if (gid != null) paidPayload.game_id = gid;
                if (attemptNumber != null) paidPayload.attempt_number = attemptNumber;
                if (Object.keys(paidPayload).length) {
                  track("paid_retry_used", paidPayload);
                } else {
                  track("paid_retry_used");
                }
              }
              lastGameIdRef.current = gid;
              if (!currentPlayIsRetry) {
                setHasCompletedPaidAttempt(true);
              }
              if (currentPlayIsRetry) {
                setRetryBalance((prev) => {
                  const numeric = Number(prev);
                  return Number.isFinite(numeric) ? Math.max(numeric - 1, 0) : 0;
                });
              }
              setCurrentPlayIsRetry(false);
              clearResumeAttempt();
              setPlayOpen(false);
              setPlayingGame(null);
              try {
                await refreshRetryBalance();
              } catch (_) {}
              try {
                await fetchLatestRankForGame(gid || lastGameIdRef.current);
              } catch (_) {
                setResultPopupOpen(true);
              }
            } else {
              // Treat incomplete/invalid runs as unused attempts
              setCurrentPlayIsRetry(false);
              clearResumeAttempt();
              setPlayOpen(false);
              setPlayingGame(null);
              setLastScore(null);
            }
          }}
          allowedOrigin={allowedOriginRef.current}
          getElapsedMs={getCurrentAttemptElapsedMs}
        />
      )}

      {/* Second section keeps the global gradient visible */}
  <section
        id="second-section"
        className="relative w-full min-h-screen overflow-x-hidden rounded-3xl"
      >

        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 pt-16 pb-8">
          <div
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start"
            style={{ minHeight: 'min(520px, 60vh)' }}
          >
            <div className="order-2 lg:order-1">
              <BlurText
                text="How Does Feud Work ?"
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#c75a08]"
                animateBy="words"
                direction="top"
              />
              <p className="mt-4 text-base sm:text-lg text-black dark:text-white">
                Feud is a global skill-based gaming platform where players compete in weekly challenges for a chance to win cash prizes. After each Feud, the 50 fastest players are rewarded, with prize amounts reaching tens of thousands of dollars depending on the number of participants.
              </p>
              {/* Next upcoming feud card */}
              <div className="mt-6 feud-board no-invert p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-[#c75a08]">Next Feud</h3>
                </div>
                {nextUpcoming ? (
                  <div className="mt-3 text-gray-900 dark:text-gray-100">
                    <p className="text-xl font-bold text-[#c75a08]">{nextGameTitle}</p>
                    {nextGameDesc && (
                      <p className="mt-2 text-gray-700 dark:text-gray-200">
                        {nextGameDesc}
                      </p>
                    )}
                    {nextMedia ? (
                      nextIsVideo ? (
                        <video
                          src={nextMedia}
                          className="mt-4 w-full rounded-lg object-cover aspect-[16/9] border border-gray-200 dark:border-[#0b1220] no-invert"
                          autoPlay
                          loop
                          muted
                          playsInline
                          data-no-invert="true"
                        />
                      ) : (
                        <img
                          src={nextMedia}
                          alt={nextGameTitle}
                          className="mt-4 w-full rounded-lg object-cover aspect-[16/9] border border-gray-200 dark:border-[#0b1220] no-invert"
                          data-no-invert="true"
                        />
                      )
                    ) : (
                      <div className="mt-4 w-full rounded-lg bg-gray-50 dark:bg-[#050507] aspect-[16/9] flex items-center justify-center text-gray-500 dark:text-gray-300 text-sm border border-gray-200 dark:border-[#0b1220]">
                        Image coming soon
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-4">
                      <div className="rounded-lg bg-white dark:bg-[#050507] p-3 border border-gray-200 dark:border-[#0b1220] shadow-sm">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Prize / winner</p>
                        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                          {Number(nextPrizePerWinner || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white dark:bg-[#050507] p-3 border border-gray-200 dark:border-[#0b1220] shadow-sm">
                        <p className="text-xs text-gray-500 dark:text-gray-400">Winners</p>
                        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{nextWinners}</p>
                      </div>
                    </div>
                    {!isNextActiveGame && (
                      <div className="mt-4">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Starts in</div>
                        <div className="grid grid-cols-4 gap-2 text-center">
                          {[
                            { label: "Days", value: formattedNextCountdown.days },
                            { label: "Hours", value: formattedNextCountdown.hours },
                            { label: "Minutes", value: formattedNextCountdown.minutes },
                            { label: "Seconds", value: formattedNextCountdown.seconds },
                          ].map((item) => (
                            <div key={item.label} className="rounded-md border border-gray-200 dark:border-[#0b1220] bg-white dark:bg-[#050507] px-2 py-1.5 shadow-sm">
                              <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">{item.value}</div>
                              <div className="text-[10px] uppercase text-gray-500 dark:text-gray-400 tracking-wide">{item.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="mt-4">
                      {nextCtaConfig.type === 'button' ? (
                        <motion.button
                          key={nextCtaConfig.label}
                          disabled={nextCtaConfig.disabled}
                          onClick={nextCtaConfig.action}
                          className={`w-full ${nextBtnStyle} text-white py-3 rounded-lg text-lg font-medium disabled:opacity-50`}
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={nextCtaConfig.label === 'Play Now' ? { opacity: 1, scale: [1, 1.04, 1], boxShadow: [
                            '0 0 0 0 rgba(234,88,12,0.6)',
                            '0 0 0 12px rgba(234,88,12,0)',
                            '0 0 0 0 rgba(234,88,12,0)'
                          ] } : { opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={nextCtaConfig.label === 'Play Now' ? { duration: 1.4, repeat: Infinity, repeatType: 'loop', ease: 'easeInOut' } : { duration: 0.3, ease: 'easeOut' }}
                        >
                          {nextCtaConfig.label}
                        </motion.button>
                      ) : (
                        <div className="w-full text-center text-green-700 font-medium">
                          {nextCtaConfig.label}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-gray-600">No additional upcoming feud announced yet.</p>
                )}
              </div>
              <motion.div
                className="mt-4 text-center"
                initial={{ x: -12, opacity: 0 }}
                whileInView={{ x: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              >
                <RouterLink
                  to="/games"
                  className="relative inline-flex items-center justify-center gap-2 text-[#c75a08] font-semibold hover:text-orange-700 no-underline hover:no-underline overflow-hidden group"
                >
                  <span>Browse this month's Feuds schedule !</span>
                  <span aria-hidden>&rarr;</span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent translate-x-[-120%] group-hover:translate-x-[120%] transition-transform duration-500 ease-out"
                  />
                </RouterLink>
              </motion.div>
            </div>
            <div
              className="order-1 lg:order-2"
              style={{ height: 'min(520px, 60vh)', position: 'relative' }}
              >
                <CardSwap
                  width={420}
                  height={320}
                cardDistance={48}
                verticalDistance={56}
                delay={5000}
                pauseOnHover={false}
              >
                <Card>
                  <div className="flex flex-col h-full text-gray-900 dark:text-gray-100">
                    <div className="feud-board no-invert p-6">
                      <h3 className="text-lg font-semibold text-[#F37C46]">Step 1</h3>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">Purchase $6 Feud access.</p>
                    </div>
                    <div className="mt-3 flex-1 feud-board no-invert p-6">
                      <p className="text-gray-700 dark:text-gray-200">
                        Purchase the Feud game for just $6, designed to be affordable and accessible to players everywhere. Join exciting global competitions where anyone can compete, connect, and enjoy thrilling challenges without barriers.
                      </p>
                    </div>
                  </div>
                </Card>
                <Card>
                  <div className="flex flex-col h-full text-gray-900 dark:text-gray-100">
                    <div className="feud-board no-invert p-6">
                      <h3 className="text-lg font-semibold text-[#F37C46]">Step 2</h3>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">Join and play the Feud.</p>
                    </div>
                    <div className="mt-3 flex-1 feud-board no-invert p-6">
                      <p className="text-gray-700 dark:text-gray-200">
                        Feuds are held every Wednesday and Saturday, bringing players from around the world together to compete in fun, skill-based challenges. Each week offers new games, exciting prizes, and a chance to rise through the global leaderboard.
                      </p>
                    </div>
                  </div>
                </Card>
                <Card>
                  <div className="flex flex-col h-full text-gray-900 dark:text-gray-100">
                    <div className="feud-board no-invert p-6">
                      <h3 className="text-lg font-semibold text-[#F37C46]">Step 3</h3>
                      <p className="text-gray-700 dark:text-gray-300 mt-1">Receive prize.</p>
                    </div>
                    <div className="mt-3 flex-1 feud-board no-invert p-6">
                      <p className="text-gray-700 dark:text-gray-200">
                        In each Feud, the first 50 players to finish the game are declared winners and appear on the leaderboard. Rankings are updated instantly after completion, and prize payouts are distributed securely through the platform. The faster you play, the higher you place making every round a thrilling race to the top !
                      </p>
                    </div>
                  </div>
                </Card>
              </CardSwap>
            </div>
          </div>
        </div>

        <div className="mt-10 -mx-8 sm:-mx-10 lg:-mx-14">
          <Marquee text="Join, Compete & Win" repeat={8} duration={20} fontSize="xl" strokeWidth="1px" />
        </div>
      </section>

      {/* Timeline section (replacing previous bento cards) */}
      <div className="bg-transparent px-0">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-12 rounded-3xl">
          <Timeline
            sphereImages={referralSphereImages}
            data={[
              {
                title: "Share code with friends",
                content: (
                  <>
                    <p className="text-neutral-700 dark:text-neutral-300 text-base max-w-2xl">
                      Share your unique referral link from your profile page with a friend. When they sign up using your link and purchase access to any game, you instantly receive one free retry.
                    </p>
                    <motion.img
                      src="/images/YRC.PNG"
                      alt="Referral code example"
                      className="mt-4 w-full max-w-2xl rounded-xl shadow-lg"
                      initial={{ x: 80, opacity: 0 }}
                      whileInView={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      viewport={{ once: true, amount: 0.4 }}
                    />
                  </>
                ),
              },
              {
                title: "Receive retry",
                content: (
                  <>
                  <p className="text-neutral-700 dark:text-neutral-300 text-base max-w-2xl">
                    You can track all your earned retries directly from your Profile page. Under the Referrals section, you'll see the list of people who signed up and purchased access using your link, along with the total number of retries you've unlocked.
                  </p>
                    <motion.img
                      src="/images/referr.PNG"
                      alt="Referral retries overview"
                      className="mt-4 w-full max-w-2xl rounded-xl shadow-lg"
                      initial={{ x: 80, opacity: 0 }}
                      whileInView={{ x: 0, opacity: 1 }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      viewport={{ once: true, amount: 0.4 }}
                    />
                  </>
                ),
              },
              {
                title: "Use retries",
                content: (
                  <p className="text-neutral-700 dark:text-neutral-300 text-base max-w-2xl">
                    There's no limit ! Every referred player who buys access unlocks one retry for you. Use your retry anytime during the 24-hour game window to try improving your time and boost your chances of winning.
                  </p>
                ),
              },
            ]}
          />
        </div>
      </div>

      {/* Featured section replacing the large gap */}
      <div className="bg-transparent px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-screen-2xl">
          <Featured05 />
        </div>
      </div>
      {/* Leaderboard: Previous game winners */}
      <section
        id="join-community"
        ref={communitySectionRef}
        className="relative w-full"
      >
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-primary-900">Previous Winners</h2>
            {previousGame && (
              <span className="text-gray-600 text-base">
                {previousGame?.title || previousGame?.name || "Previous Game"}
                {previousPlayedAt ? ` - ${previousPlayedAt}` : ""}
              </span>
            )}
          </div>

          <LeaderboardList items={winners} loading={winnersLoading} />
        </div>
      </section>

      <section className="relative w-full">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
          <div className="text-center space-y-3 mb-8 lg:mb-10">
            <h3 className="text-3xl sm:text-4xl font-extrabold text-orange-500 dark:text-orange-300">
              Join the <span className="text-orange-500 dark:text-orange-300">FEUD Community !</span>
            </h3>
            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-200 max-w-3xl mx-auto">
              Connect with players from around the world, get live announcements, see winner highlights, and stay ahead of every Feud. Compete, improve, and grow together.
            </p>
            <div className="pt-2">
              <a
                href="https://discord.gg/GbhR24d8vz"
                target="_blank"
                rel="noreferrer"
                onClick={handleDiscordClick}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-white shadow-sm transition hover:opacity-90"
                style={{ backgroundColor: "#5865F2" }}
              >
                <svg
                  aria-hidden="true"
                  focusable="false"
                  role="img"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="currentColor"
                >
                  <path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.5.07.07 0 00-.074.034c-.211.375-.444.864-.608 1.248-1.84-.276-3.68-.276-5.486 0-.164-.401-.41-.873-.622-1.248a.07.07 0 00-.074-.034 19.736 19.736 0 00-4.885 1.5.064.064 0 00-.029.026C.533 9.045-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 006.001 3.049.07.07 0 00.075-.026c.462-.63.873-1.295 1.226-1.994a.07.07 0 00-.04-.098 13.181 13.181 0 01-1.872-.892.07.07 0 01-.007-.118c.126-.094.252-.192.372-.291a.07.07 0 01.073-.01c3.927 1.793 8.18 1.793 12.061 0a.07.07 0 01.074.009c.12.099.246.198.373.292a.07.07 0 01-.006.117 12.641 12.641 0 01-1.873.892.07.07 0 00-.039.099c.36.698.771 1.362 1.225 1.993a.07.07 0 00.075.027 19.86 19.86 0 006.002-3.05.082.082 0 00.03-.056c.5-5.177-.838-9.674-3.548-13.662a.06.06 0 00-.029-.026zm-12.01 12.1c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.096 2.157 2.419 0 1.334-.955 2.419-2.157 2.419zm7.384 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.096 2.157 2.419 0 1.334-.946 2.419-2.157 2.419z"></path>
                </svg>
                Join the Discord Community
              </a>
            </div>
          </div>
          <div className="w-full">
            <WorldMap dots={worldMapDots} lineColor="#0ea5e9" />
          </div>
        </div>
      </section>

      <section className="bg-white border-t border-orange-100">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold tracking-[0.25em] uppercase text-orange-600">Fair play</p>
              <h3 className="text-2xl sm:text-3xl font-bold text-primary-900">Know how payouts and winners work</h3>
              <p className="text-black text-base">
                Prize payouts typically arrive within one week after verification. Timing can vary by country or payment rails.
                Feud hosts skill-based games only, and winners are the 50 fastest players to finish each feud.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full lg:w-[420px]">
              <div className="flex items-start gap-3 rounded-xl bg-white shadow-sm border border-orange-100 p-4">
                <Clock3 className="h-5 w-5 text-orange-600 mt-1" aria-hidden />
                <p className="text-sm text-gray-800">Payouts target one week; regional payment partners may add extra time.</p>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-white shadow-sm border border-orange-100 p-4">
                <Gamepad2 className="h-5 w-5 text-orange-600 mt-1" aria-hidden />
                <p className="text-sm text-gray-800">Games are skill-based only - no gambling mechanics.</p>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-white shadow-sm border border-orange-100 p-4 sm:col-span-2">
                <Trophy className="h-5 w-5 text-yellow-500 mt-1" aria-hidden />
                <p className="text-sm text-gray-800">Winners are the 50 fastest completions for each feud.</p>
              </div>
            </div>
          </div>
          <div className="mt-6">
            <a
              href="/disclaimer"
              className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
            >
              Read the full disclaimer
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pb-6 pt-16 lg:pb-8 lg:pt-24">
        <div className="mx-auto max-w-screen-2xl px-4 lg:px-8">
          <div className="md:flex md:items-start md:justify-between">
            <a href="/" className="flex items-center gap-x-2" aria-label="Feud">
              <img src="/feud-logo.png" alt="Feud logo" className="h-[9rem] w-auto" />
            </a>
          </div>
          <div className="border-t mt-6 pt-6 md:mt-4 md:pt-8 lg:grid lg:grid-cols-10">
            <nav className="lg:mt-0 lg:col-[4/11]">
              <ul className="list-none flex flex-wrap -my-1 -mx-2 lg:justify-end">
                {footerMainLinks.map((link, i) => (
                  <li key={i} className="my-1 mx-2 shrink-0">
                    <a
                      href={link.href}
                      className="text-sm text-orange-700 underline-offset-4 hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-6 lg:mt-0 lg:col-[4/11]">
              <ul className="list-none flex flex-wrap -my-1 -mx-3 lg:justify-end">
                {footerLegalLinks.map((link, i) => (
                  <li key={i} className="my-1 mx-3 shrink-0">
                    <a
                      href={link.href}
                      className="text-sm text-gray-500 underline-offset-4 hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 text-sm leading-6 text-gray-500 whitespace-nowrap lg:mt-0 lg:row-[1/3] lg:col-[1/4]">
              <div>{footerCopyright.text}</div>
              {footerCopyright.license && <div>{footerCopyright.license}</div>}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

function LeaderboardList({ items = [], loading = false }) {
  const headerRef = useRef(null);
  const headerInView = useInView(headerRef, { amount: 0.4, once: true });
  const renderName = (w) => w?.winner_name || w?.username || w?.player_name || (w?.user_id != null ? `User #${w.user_id}` : "Player");
  const renderUserId = (w) => w?.user_id ?? w?.userId ?? w?.player_id ?? w?.playerId ?? null;
  const renderRank = (w) => w?.rank ?? w?.position ?? w?.rnk ?? "-";
  const renderPrize = (w) => w?.prize_amount ?? w?.prize ?? w?.amount ?? 0;
  const renderAvatar = (w) => resolveImageUrl(
    w?.profile_picture ?? w?.profile_pic ?? w?.avatar_url ?? w?.avatar ?? w?.photo ?? w?.picture ?? w?.image_url ?? w?.image
  );
  const renderInitial = (w) => {
    const n = renderName(w) || "";
    const trimmed = n.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : "F";
  };

  const rows = (Array.isArray(items) ? items : []).slice(0, 50);

  return (
    <div className="relative feud-board no-invert overflow-hidden">
      <motion.div
        ref={headerRef}
        initial={{ x: -48, opacity: 0 }}
        animate={headerInView ? { x: 0, opacity: 1 } : {}}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="grid grid-cols-12 bg-gray-50 text-sm font-semibold text-gray-900 px-4 py-3 border-b border-gray-200 dark:bg-[#050507] dark:text-gray-100 dark:border-[#0b1220]"
      >
        <div className="col-span-2">Rank</div>
        <div className="col-span-6">Winner</div>
        <div className="col-span-4 text-right">Amount Won</div>
      </motion.div>

      <div className="max-h-[420px] overflow-y-auto p-4 text-gray-900 dark:text-gray-100">
        {loading && (
          <div className="text-gray-600 dark:text-gray-400 text-sm py-8 text-center">Loading winners...</div>
        )}
        {!loading && rows.length === 0 && (
          <div className="text-gray-600 dark:text-gray-400 text-sm py-8 text-center">No winners to display yet.</div>
        )}
        {!loading && rows.map((w, i) => {
          const avatarUrl = renderAvatar(w);
          const displayName = renderName(w);
          const userId = renderUserId(w);
          return (
            <AnimatedRow key={i} delay={Math.min(0.02 * i, 0.4)}>
              <div className="grid grid-cols-12 items-center px-2 py-2 rounded-lg hover:bg-gray-50 dark:hover:bg-[#050507]">
                <div className="col-span-2 font-semibold text-gray-900 dark:text-gray-100">#{renderRank(w)}</div>
                <div className="col-span-6 text-gray-900 dark:text-gray-100">
                  <div className="flex items-center gap-3 min-w-0">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-[#0b1220]"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-[#0a0b10] border border-gray-200 dark:border-[#0b1220] flex items-center justify-center text-sm font-semibold text-gray-700 dark:text-gray-200">
                        {renderInitial(w)}
                      </div>
                    )}
                    <div className="truncate">
                      {userId ? (
                        <RouterLink
                          to={`/player/${userId}`}
                          state={{ winnerName: displayName }}
                          className="text-orange-600 hover:text-orange-800 hover:underline truncate"
                        >
                          {displayName}
                        </RouterLink>
                      ) : (
                        displayName
                      )}
                    </div>
                  </div>
                </div>
                <div className="col-span-4 text-right font-semibold text-orange-600">${Number(renderPrize(w) || 0).toLocaleString()}</div>
              </div>
            </AnimatedRow>
          );
        })}
      </div>
    </div>
  );
}

function AnimatedRow({ children, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.5, once: false });
  return (
    <motion.div
      ref={ref}
      initial={{ scale: 0.97, opacity: 0 }}
      animate={inView ? { scale: 1, opacity: 1 } : { scale: 0.97, opacity: 0 }}
      transition={{ duration: 0.2, delay }}
      className="mb-2"
    >
      {children}
    </motion.div>
  );
}

function WorldMap({ dots = [], lineColor = "#0ea5e9" }) {
  const svgRef = useRef(null);
  const map = useMemo(() => new DottedMap({ height: 100, grid: "diagonal" }), []);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const deriveDark = () => {
      const prefersDark = typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      const hasClass = root?.classList?.contains("dark") || body?.classList?.contains("dark");
      const dataThemeDark = root?.dataset?.theme === "dark" || body?.dataset?.theme === "dark";
      setIsDark(Boolean(prefersDark || hasClass || dataThemeDark));
    };

    deriveDark();

    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const mqHandler = () => deriveDark();
    mq?.addEventListener?.("change", mqHandler);

    const observer = new MutationObserver(() => deriveDark());
    if (root) observer.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    if (body) observer.observe(body, { attributes: true, attributeFilter: ["class", "data-theme"] });

    return () => {
      mq?.removeEventListener?.("change", mqHandler);
      observer.disconnect();
    };
  }, []);

  const svgMap = useMemo(
    () =>
      map.getSVG({
        radius: 0.22,
        color: isDark ? "#1b1d24" : "#00000040",
        shape: "circle",
        backgroundColor: isDark ? "#0b0c10" : "#f7f7f2",
      }),
    [map, isDark]
  );

  const containerBg = isDark ? "#0b0c10" : "#f7f7f2";

  const projectPoint = (lat, lng) => {
    const x = (lng + 180) * (800 / 360);
    const y = (90 - lat) * (400 / 180);
    return { x, y };
  };

  const createCurvedPath = (start, end) => {
    const midX = (start.x + end.x) / 2;
    const midY = Math.min(start.y, end.y) - 50;
    return `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;
  };

  return (
    <div
      className="w-full aspect-[2/1] relative font-sans"
      style={{ backgroundColor: containerBg }}
    >
      <img
        src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMap)}`}
        className="h-full w-full object-contain pointer-events-none select-none"
        alt="world map"
        height="495"
        width="1056"
        draggable={false}
        style={{ backgroundColor: isDark ? "#0b0c10" : "#f7f7f2" }}
      />
      <svg
        ref={svgRef}
        viewBox="0 0 800 400"
        className="w-full h-full absolute inset-0 pointer-events-none select-none"
      >
        {dots.map((dot, i) => {
          const startPoint = projectPoint(dot.start.lat, dot.start.lng);
          const endPoint = projectPoint(dot.end.lat, dot.end.lng);
          return (
            <g key={`path-group-${i}`}>
              <motion.path
                d={createCurvedPath(startPoint, endPoint)}
                fill="none"
                stroke="url(#path-gradient)"
                strokeWidth="1"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1, delay: 0.5 * i, ease: "easeOut" }}
                key={`start-upper-${i}`}
              ></motion.path>
            </g>
          );
        })}

        <defs>
          <linearGradient id="path-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="5%" stopColor={lineColor} stopOpacity="1" />
            <stop offset="95%" stopColor={lineColor} stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        {dots.map((dot, i) => (
          <g key={`points-group-${i}`}>
            <g key={`start-${i}`}>
              <circle
                cx={projectPoint(dot.start.lat, dot.start.lng).x}
                cy={projectPoint(dot.start.lat, dot.start.lng).y}
                r="2"
                fill={lineColor}
              />
              <circle
                cx={projectPoint(dot.start.lat, dot.start.lng).x}
                cy={projectPoint(dot.start.lat, dot.start.lng).y}
                r="2"
                fill={lineColor}
                opacity="0.5"
              >
                <animate attributeName="r" from="2" to="8" dur="1.5s" begin="0s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.5" to="0" dur="1.5s" begin="0s" repeatCount="indefinite" />
              </circle>
            </g>
            <g key={`end-${i}`}>
              <circle
                cx={projectPoint(dot.end.lat, dot.end.lng).x}
                cy={projectPoint(dot.end.lat, dot.end.lng).y}
                r="2"
                fill={lineColor}
              />
              <circle
                cx={projectPoint(dot.end.lat, dot.end.lng).x}
                cy={projectPoint(dot.end.lat, dot.end.lng).y}
                r="2"
                fill={lineColor}
                opacity="0.5"
              >
                <animate attributeName="r" from="2" to="8" dur="1.5s" begin="0s" repeatCount="indefinite" />
                <animate attributeName="opacity" from="0.5" to="0" dur="1.5s" begin="0s" repeatCount="indefinite" />
              </circle>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

