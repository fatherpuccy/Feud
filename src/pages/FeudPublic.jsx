import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { X, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetByRef,
  feudGetTopPlayers,
  feudTrackVisit,
  feudValidateReferral,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import {
  feudGamingPlatformGetUserByIdGET,
  feudGamingPlatformReferralPOST,
  feudGamingPlatformCheckUsernamePOST,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST,
} from "../api/feudgamingplatformService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { cn } from "../lib/utils";
import { useAuth } from "../hooks/useAuth";
import { getPlayUrl } from "../lib/gamePlayUrl";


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
  const [gameError, setGameError] = useState(null);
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
  const [hasReferrerCode, setHasReferrerCode] = useState(false);
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationSummary, setRegistrationSummary] = useState(null);
  const [showReturningAccess, setShowReturningAccess] = useState(false);
  const [returningEmail, setReturningEmail] = useState("");
  const [returningPassword, setReturningPassword] = useState("");
  const [returningLoading, setReturningLoading] = useState(false);
  const [returningError, setReturningError] = useState(null);
  const [chatEmail, setChatEmail] = useState("");
  const registrationSectionRef = useRef(null);
  const [playNotice, setPlayNotice] = useState("");
  const registrationInputRefs = useRef({});
  const [playVisible, setPlayVisible] = useState(false);
  const [playError, setPlayError] = useState(false);
  const [visitRecorded, setVisitRecorded] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [sellerPublic, setSellerPublic] = useState(null);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const [hasActiveRetry, setHasActiveRetry] = useState(false);
  const [gameResult, setGameResult] = useState(null);
  const [showGameResult, setShowGameResult] = useState(false);
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const canPlayGame = Boolean(registrationSummary) || Boolean(hasActiveRetry);
  const userHasAttempt = useMemo(() => {
    if (!user) return false;
    try {
      return leaderboard.some((e) => Number(e.user_id) === Number(user.id));
    } catch (_) {
      return false;
    }
  }, [leaderboard, user]);

  const handleBuyTicket = () => {
    setCheckoutOpen(true);
  };

  const handleUseRetry = () => {
    (async () => {
      setPlayNotice("");
      const playerId = registrationSummary?.player_id;
      if (!playerId) {
        setPlayNotice("Player session not found. Please register first.");
        return;
      }
      try {
        setPlayNotice("Consuming retry...");
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST({
          pathParams: { feud_id: feud?.id, player_id: playerId },
        });
        if (res?.success) {
          setHasActiveRetry(true);
          setPlayNotice("Retry granted â€” you can play now.");
          // Update local state with new retries count
          setRegistrationSummary((prev) => ({
            ...prev,
            retries_available: res.retries_remaining ?? ((prev?.retries_available ?? 1) - 1),
          }));
        } else {
          setPlayNotice(res?.message || "Unable to use retry");
        }
      } catch (err) {
        setPlayNotice(err?.message || "Unable to use retry");
      }
    })();
  };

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
    // Reset all player state when navigating to a different feud
    // This ensures a player registered in one Feud cannot access another
    setRegistrationSummary(null);
    setPlayNotice("");
    setVisitRecorded(false);
    setHasActiveRetry(false);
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
    // Use slug for the top_players endpoint (it accepts text feud_ref)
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
    // Only start polling once we have the feud slug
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
      setGameError(null);
      try {
        const data = await gameLibraryGetById(feud.game_id);
        if (!cancelled) setGame(data);
      } catch (e) {
        if (!cancelled) setGameError(e);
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

  // Handle game completion messages from iframe
  useEffect(() => {
    const handleGameMessage = async (event) => {
      // Parse completion time from game iframe
      const timeMs = event.data?.timeMs || event.data?.time_ms || event.data?.time || event.data?.duration;
      if (!Number.isFinite(timeMs) || timeMs <= 0) return;

      // Find player's rank in the leaderboard
      const playerRank = leaderboard.findIndex((p) => p.id === registrationSummary?.player_id) + 1;
      
      setGameResult({
        completionTime: Math.round(timeMs),
        rank: playerRank > 0 ? playerRank : null,
        username: registrationSummary?.username,
      });
      setShowGameResult(true);
    };

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [leaderboard, registrationSummary]);

  useEffect(() => {
    if (visitRecorded || loading) return undefined;
    const ref = feud?.slug ?? slug;
    if (!ref) return undefined; // API expects feud_ref (slug); skip until available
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
  }, [feud?.slug, slug, loading, visitRecorded]);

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
    // Color extraction disabled - using static elegant design
  }, [mediaItems, currentImageIndex]);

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

    // If the currently authenticated user is the seller, prefer the live `user` object
    // Otherwise prefer a freshly fetched public seller profile when available
    const source = user && sellerId != null && Number(user.id) === Number(sellerId) ? user : (sellerPublic || sellerObj);

    const avatarRaw = source?.profile_picture;
    const normalizedAvatar = Array.isArray(avatarRaw) && avatarRaw.length > 0 ? avatarRaw[0] : avatarRaw;
    const avatar = (normalizedAvatar ? resolveImageUrl(normalizedAvatar) : "") || "/default-avatar.png";
    const usernameRaw = source?.username || source?.email || source?.name || "";
    const username = usernameRaw ? `@${String(usernameRaw).replace(/^@/, "")}` : "";
    const name = source?.username || source?.name || "";

    // prefer explicit about/bio from the source; if the source is the currently
    // authenticated user and no about is present, fall back to the local cached
    // Settings form to show the user's saved "About you" immediately.
    let about = source?.about_me || source?.bio || "";
    if ((!about || String(about).trim() === "") && user && Number(user.id) === Number(sellerId)) {
      try {
        const raw = localStorage.getItem("feud_settings_form");
        if (raw) {
          const cached = JSON.parse(raw);
          if (cached && cached.aboutMe) about = String(cached.aboutMe);
        }
      } catch (_e) {
        // ignore
      }
    }

    return { avatar, name, username, id: sellerId, about };
  }, [feud?.seller_user, feud?.user, feud?.user_id, user, sellerPublic]);

  // If the viewer is not the seller and the fetched feud object lacks up-to-date seller info,
  // try to fetch the public user profile by id and use it to display avatar/username.
  useEffect(() => {
    let cancelled = false;
    async function fetchSeller() {
      try {
        const sellerObj =
          feud?.seller_user?.user || feud?.seller_user || feud?.user || (typeof feud?.user_id === "object" ? feud.user_id : null);
        const sellerId = sellerObj?.id ?? (typeof feud?.user_id === "number" ? feud.user_id : null);
        if (!sellerId) return;
        // If current sellerProfile already has an avatar and username, skip fetch
        if (sellerProfile?.avatar && sellerProfile?.username) return;
        const res = await feudGamingPlatformGetUserByIdGET({ pathParams: { user_id: sellerId } }).catch(() => null);
        if (cancelled) return;
        if (res) {
          // Cache fetched public seller profile for display
          setSellerPublic(res);
        }
      } catch (_) {}
    }
    fetchSeller();
    return () => {
      cancelled = true;
    };
  }, [feud?.seller_user, feud?.user, feud?.user_id, sellerProfile]);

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
    // For player registration we only require basic player contact fields.
    const missing = ["name", "email", "address", "phone"].filter((field) => !registration[field]?.trim());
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

    // Basic client-side uniqueness check: ensure the chosen username
    // does not already exist in the currently loaded leaderboard.
    // Final uniqueness must be enforced server-side on account creation.
    const desired = String(registration.username || "").trim().toLowerCase();
    if (desired) {
      const conflict = leaderboard.some((e) => String(e.username || "").toLowerCase() === desired);
      if (conflict) {
        setRegistrationError(new Error("Username already taken. Please choose another."));
        return;
      }
    }

    // Server-side username availability check (preferred to client-side leaderboard check)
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
      // If the API does not exist or errors, fall back to the client-side leaderboard check
      const desired = String(registration.username || "").trim().toLowerCase();
      if (desired) {
        const conflict = leaderboard.some((e) => String(e.username || "").toLowerCase() === desired);
        if (conflict) {
          setRegistrationError(new Error("Username already taken. Please choose another."));
          return;
        }
      }
    }

    // If the player provided a referral code, validate it with the backend
    const refCode = String(registration.referral_code || "").trim();
    if (hasReferrerCode && refCode) {
      try {
        await feudValidateReferral(slug, { referral_code: refCode });
      } catch (err) {
        const message = err?.message || err?.response?.data?.error || "Invalid referral code";
        setRegistrationError(new Error(message));
        return;
      }
    }
    // Proceed to purchase flow. Creating an auth account is optional and
    // must be done explicitly by the user via a separate "Create account" action.
    setRegistrationSubmitting(true);
    try {
      // Register the player FIRST to ensure data is collected in the table
      // before proceeding to payment.
      try {
        const playerRes = await feudGamingPlatformFeudFeudIdRegisterPlayerPOST({
          pathParams: { feud_id: feud?.id },
          data: {
            full_name: registration.name,
            email: registration.email,
            address: registration.address,
            phone: registration.phone,
            username: registration.username,
            referral_code: registration.referral_code,
          },
        });
        
        // Pass the new player ID to the checkout modal via registration state
        // Note: The structure of `playerRes` depends on the API return. 
        // Assuming it returns the player object or similar. 
        // We'll store it in a temporary property on the registration object 
        // just for the checkout modal to use.
        const playerId = playerRes?.id || playerRes?.result?.id || playerRes?.player?.id;
        
        if (playerId) {
           // Update registration state with ID so checkout modal can access it
           // This is safe because we are about to open the modal which reads this state
           Object.assign(registration, { player_id: playerId });
        }
      } catch (err) {
        // If registration fails, display error and stop
        // We do not want to take payment if we can't register the player record
        setRegistrationError(new Error(err?.message || "Registration failed. Please try again."));
        return;
      }
      
      setCheckoutOpen(true);
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handlePurchaseSuccess = async () => {
    const summary = {
      ...registration,
      referral_code_self: registration.username,
      // Include the player_id that was set during registration
      player_id: registration.player_id,
      // Initialize retries to 0 (will be updated when referrals are processed)
      retries_available: 0,
      // Store the referrer code used for display purposes
      referrer_code_used: registration.referral_code,
      password: undefined,
    };
    setRegistrationSummary(summary);
    setCheckoutOpen(false);
    setRegistrationError(null);
    try {
      await refresh();
    } catch (_) {
      // ignore refresh errors; UI will fall back to existing user state
    }
    // If the registrant used a referral code, notify the backend so the referrer
    // can receive an immediate retry. Errors here are non-fatal.
    try {
      const ref = String(registration.referral_code || "").trim();
      if (ref) {
        await feudGamingPlatformReferralPOST({ data: { referral_code: ref, referred_username: registration.username, feud_id: feud?.id } });
      }
    } catch (_) {
      // ignore errors from referral notification
    }
  };

  // handleLoginAsRegistered removed â€” player is auto-logged-in after registration success

  // Returning player access: sets a local player session (does not call global login)
  const handleReturningAccessSubmit = async (e) => {
    e && e.preventDefault();
    setReturningError(null);
    if (!returningEmail) return setReturningError("Please enter your email.");
    setReturningLoading(true);
    try {
      // Set local player session tied to this specific Feud
      // In a full implementation this would verify against a player-specific endpoint
      setRegistrationSummary({ email: returningEmail, name: "", address: "", phone: "", username: "" });
      setShowReturningAccess(false);
      setReturningEmail("");
      setReturningPassword("");
    } catch (err) {
      setReturningError(err?.message || "Access failed");
    } finally {
      setReturningLoading(false);
    }
  };

  // handleLoginWithForm removed â€” not needed for player-only flows

  // handleLogoutClick removed â€” players use handlePlayerLogout which doesn't affect creator auth

  // Logout the local player session (does not clear global auth tokens for the app creator)
  const handleTestRegistration = async () => {
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) {
      return;
    }
    setRegistrationSubmitting(true);
    try {
      // Persist registration via server register endpoint so test-bypass creates a feud_player row
      try {
        await feudGamingPlatformFeudFeudIdRegisterPlayerPOST({
          pathParams: { feud_id: feud?.id },
          data: {
            full_name: registration.name,
            email: registration.email,
            address: registration.address,
            phone: registration.phone,
            username: registration.username,
            referral_code: registration.referral_code,
          },
        });
      } catch (err) {
        // If server call fails, surface the error but continue to show local summary
        setRegistrationError(err?.message || "Unable to persist test registration");
      }

      await handlePurchaseSuccess();
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handleNextImage = (e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % mediaItems.length);
  };

  const handlePrevImage = (e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => (prev === 0 ? mediaItems.length - 1 : prev - 1));
  };
  
  // Handle closed FEUD display
  if (feud?.status === "closed") {
    return (
      <div className="relative overflow-hidden min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent opacity-20" />
        <div className="relative z-10 flex flex-col items-center max-w-md w-full text-center space-y-8">
          <img src="/feud-logo.png" alt="Feud" className="h-16 w-auto invert opacity-80" />
          <div className="space-y-4">
            <h1 className="text-3xl font-light tracking-wide text-white">Event Closed</h1>
            <p className="text-white/40 leading-relaxed">This Feud has ended. Check back later for upcoming competitions and events.</p>
          </div>
          <a href="/" className="text-xs font-semibold uppercase tracking-widest text-white/50 hover:text-white transition-colors border-b border-white/20 hover:border-white pb-1">
            Return Home
          </a>
        </div>
      </div>
    );
  }

  const currentMedia = mediaItems[currentImageIndex];
  const isDescriptionLong = feud?.description && (feud?.description?.length > 200 || (feud?.description?.match(/\n/g) || []).length > 5);

  return (
    <div className="relative min-h-screen bg-[#050505] text-white selection:bg-white selection:text-black font-sans antialiased">
      
      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]">
         <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-white/[0.02] blur-[120px]" />
         <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-white/[0.02] blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        
        {/* Navigation */}
        <header className="sticky top-0 z-50 w-full bg-[#050505]/80 backdrop-blur-xl border-b border-white/[0.06]">
           <div className="max-w-screen-2xl mx-auto px-6 h-16 flex items-center justify-between">
             <div className="flex items-center gap-4">
               <a href="/" className="block group">
                 <img src="/feud-logo.png" alt="FEUD" className="h-8 w-auto invert opacity-90 group-hover:opacity-100 transition-opacity" />
               </a>
               <div className="h-4 w-px bg-white/10 hidden sm:block" />
               <span className="text-xs font-medium tracking-[0.2em] text-white/40 uppercase hidden sm:block">Official Event</span>
             </div>
             
             <div className="flex items-center gap-6">
                {feud?.status === 'active' && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/5">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-white/70">Live</span>
                  </div>
                )}
             </div>
           </div>
        </header>

        {loading ? (
             <div className="flex-1 flex items-center justify-center min-h-[60vh]"><Loading /></div>
        ) : error ? (
             <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-20"><ErrorAlert error={error} /></div>
        ) : feud && (
        <main className="flex-1 w-full">
          
          {/* HERO SECTION */}
          <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
             <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-24 items-start">
               
               {/* LEFT: Gallery */}
               <div className="relative group select-none">
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.98 }}
                   animate={{ opacity: 1, scale: 1 }}
                   transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                   className="relative aspect-square lg:aspect-[4/5] w-full overflow-hidden bg-[#0A0A0A] rounded-sm ring-1 ring-white/10"
                 >
                   <AnimatePresence mode="popLayout">
                     {currentMedia ? (
                       <motion.div
                         key={currentMedia.key}
                         initial={{ opacity: 0 }}
                         animate={{ opacity: 1 }}
                         exit={{ opacity: 0 }}
                         transition={{ duration: 0.5 }}
                         className="absolute inset-0 flex items-center justify-center p-8 active:cursor-grabbing cursor-grab"
                       >
                         {currentMedia.isVideo ? (
                           <video 
                             src={currentMedia.url} 
                             className="w-full h-full object-contain" 
                             autoPlay loop muted playsInline 
                           />
                         ) : (
                           <img 
                             src={currentMedia.url} 
                             className="w-full h-full object-contain" 
                             alt="Feud Item" 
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
                       
                       {/* Pagination Dots */}
                       <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-black/30 backdrop-blur px-4 py-2 rounded-full border border-white/5">
                         {mediaItems.map((_, idx) => (
                           <button
                             key={idx}
                             onClick={() => setCurrentImageIndex(idx)}
                             className={`transition-all duration-300 rounded-full ${
                               idx === currentImageIndex 
                                 ? 'w-2 h-2 bg-white' 
                                 : 'w-1.5 h-1.5 bg-white/30 hover:bg-white/60'
                             }`}
                           />
                         ))}
                       </div>
                     </>
                   )}
                 </motion.div>
               </div>

               {/* RIGHT: Details */}
               <div className="flex flex-col h-full pt-4">
                 <motion.div
                   initial={{ opacity: 0, y: 20 }}
                   animate={{ opacity: 1, y: 0 }}
                   transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                 >
                   <div className="flex items-center justify-between mb-8 pb-8 border-b border-white/[0.06]">
                      <div className="flex items-center gap-3">
                         {sellerProfile?.avatar ? (
                           <img src={sellerProfile.avatar} alt={sellerProfile.username} className="w-10 h-10 rounded-full object-cover ring-2 ring-black" />
                         ) : (
                           <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold ring-2 ring-black">
                             {(sellerProfile?.username || "A")[0].toUpperCase()}
                           </div>
                         )}
                         <div>
                           <div className="text-[10px] uppercase tracking-widest text-white/40 mb-0.5">Host</div>
                           <div className="text-sm font-medium text-white">{sellerProfile?.username}</div>
                         </div>
                      </div>
                      <div className="text-right">
                         <div className="text-[10px] uppercase tracking-widest text-white/40 mb-0.5">Participants</div>
                         <div className="text-sm font-medium text-white">{playersCount} Joined</div>
                      </div>
                   </div>

                   <h1 className="text-5xl sm:text-6xl lg:text-7xl font-sans font-medium tracking-tight text-white leading-[0.9] mb-8">
                     {feud.title || "The Event"}
                   </h1>

                   <div className="grid grid-cols-2 gap-px bg-white/10 rounded-lg overflow-hidden border border-white/5 mb-10">
                     <div className="bg-[#0A0A0A] p-6 text-center hover:bg-[#0F0F0F] transition-colors">
                       <span className="text-xs uppercase tracking-widest text-white/40 block mb-2">Entry Fee</span>
                       <span className="text-3xl font-light text-white">${Number(feud.entry_fee_usd || 0).toLocaleString()}</span>
                     </div>
                     <div className="bg-[#0A0A0A] p-6 text-center hover:bg-[#0F0F0F] transition-colors">
                       <span className="text-xs uppercase tracking-widest text-white/40 block mb-2">Best Time</span>
                       <span className="text-3xl font-light text-white">{bestEntry ? formatTimeMs(bestEntry.best_time) : "--"}</span>
                     </div>
                   </div>

                   <p className={`text-lg text-white/60 leading-relaxed font-light mb-8 ${!descriptionModalOpen ? 'line-clamp-4' : ''}`}>
                     {feud.description}
                   </p>
                   {isDescriptionLong && (
                     <button 
                       onClick={() => setDescriptionModalOpen(true)}
                       className="text-white text-xs font-bold uppercase tracking-widest hover:underline decoration-white/30 underline-offset-4 mb-10 block"
                     >
                       Read Full Details
                     </button>
                   )}
                   
                   {/* Specs Checklist */}
                   {feud.item_specifics?.length > 0 && (
                     <div className="grid grid-cols-2 gap-y-4 gap-x-8 mb-10 py-8 border-t border-white/[0.06]">
                        {feud.item_specifics.slice(0, 4).map((spec, i) => (
                           <div key={i}>
                              <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1">{spec.label}</div>
                              <div className="text-sm text-white/90">{spec.value}</div>
                           </div>
                        ))}
                     </div>
                   )}

                   <div className="mt-auto">
                     <button
                       onClick={handlePlayNowClick}
                       className="w-full py-5 bg-white text-black text-sm font-bold uppercase tracking-[0.15em] hover:bg-neutral-200 transition-colors rounded-sm"
                     >
                       Enter Competition
                     </button>
                     <p className="text-center text-[10px] text-white/30 mt-4 uppercase tracking-wider">
                       Secure entry â€¢ Instant access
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
            className="w-full relative bg-neutral-900 overflow-hidden"
          >
             <div className="relative w-full aspect-video lg:aspect-[21/9] max-h-[80vh]">
               {gamePreviewUrl ? (
                 <video
                   src={gamePreviewUrl}
                   className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-screen"
                   autoPlay muted loop playsInline
                 />
               ) : (
                 <div className="absolute inset-0 flex items-center justify-center bg-[#080808]">
                    <Gamepad2 className="w-12 h-12 text-white/10" />
                 </div>
               )}
               
               {/* Cinematic Overlay */}
               <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/20 to-transparent" />
               <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-transparent to-[#050505]" />
               
               <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 z-10">
                 <span className="px-4 py-1.5 rounded-full border border-white/10 bg-black/40 backdrop-blur text-[10px] font-bold uppercase tracking-widest text-white/80 mb-6">
                   Active Challenge
                 </span>
                 <h2 className="text-4xl sm:text-6xl font-sans font-medium text-white mb-6">
                   {game?.title || "The Challenge"}
                 </h2>
                 <p className="max-w-xl text-white/60 text-lg font-light leading-relaxed mb-10">
                   {game?.description || "Push your limits. Beat the clock. Claim the prize."}
                 </p>
                 
                 <div className="flex flex-col sm:flex-row items-center gap-6">
                 {canPlayGame ? (
                   <button
                     onClick={() => setPlayVisible(true)}
                     className="group relative inline-flex items-center gap-4 px-10 py-4 bg-white text-black rounded-full overflow-hidden transition-transform hover:scale-105"
                   >
                     <span className="relative z-10 text-sm font-bold uppercase tracking-widest">Start Game</span>
                     <Play className="w-4 h-4 fill-current relative z-10" />
                   </button>
                 ) : (
                   <button
                     onClick={handlePlayNowClick}
                     className="inline-flex items-center gap-3 px-8 py-3 rounded-full bg-white/10 backdrop-blur border border-white/10 text-white/60 hover:text-white hover:bg-white/20 transition-all text-xs font-bold uppercase tracking-widest cursor-pointer"
                   >
                     <Lock className="w-3 h-3" />
                     Registration Required
                   </button>
                 )}
                 
                 <button 
                    onClick={() => setInstructionsOpen(true)}
                    className="px-8 py-4 rounded-full border border-white/10 hover:bg-white/5 text-xs font-bold uppercase tracking-widest text-white/70 hover:text-white transition-colors"
                 >
                    How to Play
                 </button>
                 </div>
               </div>
             </div>
          </motion.section>

          {/* REGISTRATION & LEADERBOARD */}
          <section className="relative z-10 w-full py-24 lg:py-32 bg-[#050505]">
            <div className="max-w-5xl mx-auto px-6">
              
              <div ref={registrationSectionRef} className="grid lg:grid-cols-[1fr_1.2fr] gap-16 lg:gap-24 mb-24 pb-24 border-b border-white/[0.06]">
                
                {/* Left: Motivation */}
                <div className="space-y-8">
                  <div className="inline-block">
                    <h3 className="text-3xl font-light text-white mb-2">Registration</h3>
                    <div className="h-0.5 w-12 bg-white/20" />
                  </div>
                  
                  <p className="text-xl text-white/60 font-light leading-relaxed">
                     Secure your spot in the competition. All entries are verified and monitored for fair play.
                  </p>

                  <div className="space-y-6 pt-4">
                     {[
                        { title: "Fair Play Verified", desc: "Anti-cheat monitoring active" },
                        { title: "Secure Transactions", desc: "Encrypted payment processing" },
                        { title: "Global Ranking", desc: "Real-time leaderboard updates" }
                     ].map((item, i) => (
                        <div key={i} className="flex gap-4">
                           <div className="mt-1 h-1.5 w-1.5 rounded-full bg-white/20" />
                           <div>
                              <div className="text-sm font-medium text-white mb-1">{item.title}</div>
                              <div className="text-xs text-white/40 uppercase tracking-wider">{item.desc}</div>
                           </div>
                        </div>
                     ))}
                  </div>
                </div>

                {/* Right: Form */}
                <div className="bg-[#0A0A0A] border border-white/5 p-8 sm:p-10 rounded-sm">
                   {/* Form Header */}
                   <div className="flex items-center justify-between mb-8 pb-8 border-b border-white/5">
                      <span className="text-sm font-medium text-white">
                         {registrationSummary ? "Status" : "Player Details"}
                      </span>
                      {registrationSummary ? (
                         <span className="text-emerald-400 text-xs font-bold uppercase tracking-widest">Active</span>
                      ) : (
                         <span className="text-white/40 text-xs font-bold uppercase tracking-widest">Step 1 of 2</span>
                      )}
                   </div>

                   {/* Error/Notice */}
                   {!registrationSummary && playNotice && (
                      <div className="mb-6 px-4 py-3 bg-amber-900/10 border border-amber-500/20 text-amber-200 text-sm">
                         {playNotice}
                      </div>
                   )}

                   {/* Returning User Toggle */}
                   {!registrationSummary && (
                      <div className="mb-6 flex justify-end">
                         <button
                           type="button"
                           onClick={() => setShowReturningAccess((s) => !s)}
                           className="text-xs text-white/40 hover:text-white transition uppercase tracking-wider font-semibold"
                         >
                           {showReturningAccess ? "Register New Player" : "Already Registered?"}
                         </button>
                      </div>
                   )}

                   {/* Returning Form */}
                   {showReturningAccess && (
                      <form onSubmit={handleReturningAccessSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                         <div className="space-y-4">
                           <div>
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Your Email</label>
                              <input
                                 type="email"
                                 value={returningEmail}
                                 onChange={(e) => setReturningEmail(e.target.value)}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div>
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Password</label>
                              <input
                                 type="password"
                                 value={returningPassword}
                                 onChange={(e) => setReturningPassword(e.target.value)}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                         </div>
                         <button type="submit" disabled={returningLoading} className="w-full py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200">
                           {returningLoading ? "Checking..." : "Access Entry"}
                         </button>
                         {returningError && <div className="text-xs text-red-400 text-center">{String(returningError)}</div>}
                      </form>
                   )}

                   {/* New Registration Form */}
                   {!registrationSummary && !showReturningAccess && (
                      <form onSubmit={handleRegistrationSubmit} className="space-y-6">
                         <div className="grid grid-cols-2 gap-4">
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Full Name</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.name = el)}
                                 type="text"
                                 value={registration.name}
                                 onChange={(e) => setRegistration((r) => ({ ...r, name: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Email</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.email = el)}
                                 type="email"
                                 value={registration.email}
                                 onChange={(e) => setRegistration((r) => ({ ...r, email: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Username</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.username = el)}
                                 type="text"
                                 value={registration.username}
                                 onChange={(e) => setRegistration((r) => ({ ...r, username: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Address</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.address = el)}
                                 type="text"
                                 value={registration.address}
                                 onChange={(e) => setRegistration((r) => ({ ...r, address: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           <div className="col-span-2 flex gap-3">
                              <div className="w-24">
                                <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Code</label>
                                <select
                                   value={registration.phone_country}
                                   onChange={(e) => setRegistration((r) => ({ ...r, phone_country: e.target.value }))}
                                   className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none"
                                >
                                   {["+1", "+44", "+33", "+49", "+39", "+34", "+31", "+91", "+61", "+81"].map(c => (
                                      <option key={c} value={c}>{c}</option>
                                   ))}
                                </select>
                              </div>
                              <div className="flex-1">
                                <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Phone</label>
                                <input
                                 ref={(el) => (registrationInputRefs.current.phone = el)}
                                 type="tel"
                                 value={registration.phone}
                                 onChange={(e) => setRegistration((r) => ({ ...r, phone: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                                />
                              </div>
                           </div>
                           <div className="col-span-2">
                              <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Password</label>
                              <input
                                 ref={(el) => (registrationInputRefs.current.password = el)}
                                 type="password"
                                 value={registration.password}
                                 onChange={(e) => setRegistration((r) => ({ ...r, password: e.target.value }))}
                                 className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                 required
                              />
                           </div>
                           {hasReferrerCode && (
                             <div className="col-span-2">
                                <label className="block text-[10px] uppercase tracking-widest text-white/30 mb-2">Referral</label>
                                <input
                                   type="text"
                                   value={registration.referral_code}
                                   onChange={(e) => setRegistration((r) => ({ ...r, referral_code: e.target.value }))}
                                   className="w-full bg-[#050505] border border-white/10 p-3 text-white text-sm focus:border-white/30 focus:outline-none transition-colors"
                                />
                             </div>
                           )}
                         </div>

                         {registrationError && (
                            <div className="px-4 py-3 bg-red-900/10 border border-red-500/20 text-red-200 text-xs mt-4">
                               {registrationError.message || String(registrationError)}
                            </div>
                         )}

                         <button
                           type="submit"
                           disabled={registrationSubmitting}
                           className="w-full py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors disabled:opacity-50"
                         >
                           {registrationSubmitting ? "Processing..." : "Proceed to Payment"}
                         </button>
                      </form>
                   )}

                   {/* POST-REGISTRATION SUMMARY */}
                   {registrationSummary && (
                      <div className="text-center py-8 space-y-4">
                         <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                           <Trophy className="w-6 h-6" />
                         </div>
                         <h4 className="text-white text-lg">You are registered</h4>
                         <p className="text-white/40 text-sm">Welcome, <span className="text-white">{registrationSummary.username}</span>.</p>
                         <button
                           onClick={() => setPlayVisible(true)}
                           className="inline-block mt-4 px-8 py-3 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200"
                         >
                           Play Now
                         </button>
                      </div>
                   )}
                </div>
              </div>

              {/* Leaderboard */}
              <div>
                <div className="flex items-end justify-between mb-8">
                  <h3 className="text-3xl font-light text-white">Leaderboard</h3>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-widest text-white/40">Total Entries</div>
                    <div className="text-xl font-medium text-white">{leaderboard.length}</div>
                  </div>
                </div>

                <div className="border border-white/5 rounded-sm overflow-hidden bg-[#0A0A0A]">
                  {leaderboardLoading ? (
                    <div className="py-20 text-center text-white/20 text-sm uppercase tracking-widest">Loading data...</div>
                  ) : leaderboard.length === 0 ? (
                    <div className="py-20 text-center text-white/20 text-sm uppercase tracking-widest">No entries recorded</div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 bg-white/[0.02]">
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-white/30 font-medium">Rank</th>
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-white/30 font-medium w-full">Player Name</th>
                          <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-white/30 font-medium text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.slice(0, 50).map((entry, idx) => (
                          <tr key={entry.id || idx} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                            <td className="py-4 px-6">
                              <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                idx < 3 ? 'bg-white text-black' : 'bg-white/10 text-white/50'
                              }`}>
                                {idx + 1}
                              </span>
                            </td>
                            <td className="py-4 px-6 text-sm font-medium text-white/80 group-hover:text-white transition-colors">
                              {entry.username || "Anonymous"}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <span className="font-mono text-emerald-400 text-sm">{formatTimeMs(entry.best_time)}</span>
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
          <footer className="py-12 border-t border-white/[0.06] bg-[#050505] text-center">
            <div className="flex items-center justify-center gap-2 mb-6 opacity-40">
               <img src="/feud-logo.png" alt="Feud" className="h-4 w-auto invert" />
            </div>
            <p className="text-[10px] text-white/20 uppercase tracking-widest">
               Â© 2026 Feud Platform. All rights reserved.
            </p>
          </footer>
        </main>
        )}
      </div>

      {/* MODALS */}
      <AnimatePresence>
        {descriptionModalOpen && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setDescriptionModalOpen(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-[#0A0A0A] p-8 sm:p-12 max-w-2xl w-full border border-white/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setDescriptionModalOpen(false)}
                   className="absolute top-6 right-6 text-white/30 hover:text-white transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-white mb-6 uppercase tracking-wide">{feud?.title}</h3>
                <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                   <p className="text-white/60 whitespace-pre-wrap leading-relaxed text-sm">
                      {feud?.description}
                   </p>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Instructions Modal */}
      <AnimatePresence>
        {instructionsOpen && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setInstructionsOpen(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-[#0A0A0A] p-8 sm:p-12 max-w-xl w-full border border-white/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setInstructionsOpen(false)}
                   className="absolute top-6 right-6 text-white/30 hover:text-white transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-xl font-light text-white mb-6 uppercase tracking-wide">Game Instructions</h3>
                <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar text-sm text-white/60 leading-relaxed whitespace-pre-line">
                   {game?.instructions || game?.instruction || "No instructions available."}
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        entryFee={feud?.entry_fee_usd}
        registrationDetails={registration}
        onPurchased={handlePurchaseSuccess}
      />

      {/* GAME PLAYER OVERLAY */}
      {playVisible && (
        <div className="fixed inset-0 z-50 bg-[#050505]">
          <div className="relative w-full h-full flex flex-col">
            <div className="absolute top-0 w-full p-4 flex justify-between items-center z-20 pointer-events-none">
               <span className="text-white/20 text-xs uppercase tracking-widest font-bold ml-4">Play Mode</span>
               <button
                 type="button"
                 onClick={() => setPlayVisible(false)}
                 className="pointer-events-auto bg-white/10 hover:bg-white text-white hover:text-black rounded-full p-3 transition-colors backdrop-blur-md"
               >
                 <X size={20} />
               </button>
            </div>
            
            {playUrl && !playError ? (
              <iframe
                title="feud-game-fullscreen"
                src={playUrl}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center px-4">
                   <div className="text-red-400 mb-2 font-mono">Error: Invalid Game URL</div>
                   <button onClick={() => setPlayVisible(false)} className="text-white/50 underline text-sm">Go Back</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESULTS OVERLAY */}
      {showGameResult && gameResult && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 backdrop-blur-md px-4">
          <div className="bg-[#0A0A0A] border border-white/10 p-10 max-w-md w-full text-center relative shadow-2xl">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full flex items-center justify-center text-black mb-8 shadow-lg shadow-amber-500/20">
              <Trophy className="w-8 h-8" />
            </div>
            
            <h2 className="text-3xl font-light text-white mb-2">Run Complete</h2>
            <p className="text-white/40 text-sm mb-8 uppercase tracking-widest">Performance Summary</p>

            <div className="grid grid-cols-2 gap-4 mb-8">
               <div className="p-4 bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1">Time</div>
                  <div className="text-2xl font-mono text-emerald-400">{formatTimeMs(gameResult.completionTime)}</div>
               </div>
               <div className="p-4 bg-white/[0.02] border border-white/5">
                  <div className="text-[10px] text-white/30 uppercase tracking-widest mb-1">Rank</div>
                  <div className="text-2xl font-mono text-amber-400">#{gameResult.rank || "-"}</div>
               </div>
            </div>

            <button
              onClick={() => {
                setShowGameResult(false);
                setPlayVisible(false);
                setGameResult(null);
              }}
              className="w-full py-4 bg-white text-black font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
