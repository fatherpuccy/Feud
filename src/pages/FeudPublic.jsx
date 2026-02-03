
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { X, Trophy, Users, Gamepad2, Timer, Play, Lock, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetByRef,
  feudGetLeaderboard,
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

// --- Image color helpers (used to derive aurora CSS vars) ---
async function getImageAverageColor(url) {
  return new Promise((resolve) => {
    if (!url || typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const w = Math.min(240, img.width || 240);
        const h = Math.min(240, img.height || 240);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        const candidates = [];
        let rSum = 0,
          gSum = 0,
          bSum = 0,
          count = 0;
        for (let i = 0; i < data.length; i += 8) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (!a) continue;
          const hsl = rgbToHsl(r, g, b);
          const sat = hsl.s;
          const lum = hsl.l;
          const score = sat * (100 - Math.abs(50 - lum));
          candidates.push({ r, g, b, score });
          rSum += r;
          gSum += g;
          bSum += b;
          count += 1;
        }
        if (candidates.length > 0) {
          candidates.sort((a, b) => b.score - a.score);
          const take = Math.max(1, Math.floor(candidates.length * 0.08));
          const top = candidates.slice(0, take);
          let tr = 0,
            tg = 0,
            tb = 0;
          top.forEach((p) => {
            tr += p.r;
            tg += p.g;
            tb += p.b;
          });
          const n = top.length;
          return resolve({ r: Math.round(tr / n), g: Math.round(tg / n), b: Math.round(tb / n) });
        }
        if (count === 0) return resolve(null);
        resolve({ r: Math.round(rSum / count), g: Math.round(gSum / count), b: Math.round(bSum / count) });
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s;
  const l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToCss(h, s, l, a = 1) {
  if (a === 1) return `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`;
  return `hsla(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%, ${a})`;
}

function deriveAuroraVarsFromRgb(rgb) {
  if (!rgb) return null;
  const { r, g, b } = rgb;
  const base = rgbToHsl(r, g, b);
  const clamp = (v, a, z) => Math.max(a, Math.min(z, v));
  
  // Keep colors minimalistic - use lower saturation for subtle effect
  const minSat = 25; // Minimal saturation for subtle aurora
  const s = Math.max(base.s * 0.5, minSat); // Reduce original saturation by 50%
  
  // Create subtle hue variations (smaller spread)
  const h1 = base.h;
  const h2 = (base.h + 15) % 360;  // Subtle spread
  const h3 = (base.h + 30) % 360;  // Subtle spread
  const h4 = (base.h + 45) % 360;  // Subtle spread
  
  // Use muted saturation with brighter luminosity for visibility
  const vars = {
    "--blue-500": hslToCss(h1, s, clamp(base.l * 0.8, 35, 50)),
    "--indigo-300": hslToCss(h2, s, clamp(base.l * 0.9, 40, 55)),
    "--blue-300": hslToCss(h3, s, clamp(base.l * 0.85, 38, 52)),
    "--violet-200": hslToCss(h4, s, clamp(base.l * 0.95, 42, 58)),
    "--blue-400": hslToCss((base.h + 8) % 360, s, clamp(base.l * 0.85, 38, 53)),
    "--white": hslToCss(base.h, 15, 90, 0.15),
    "--transparent": "transparent",
    "--black": "black",
  };

  return vars;
}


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
  const [auroraStyle, setAuroraStyle] = useState(null);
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
          setPlayNotice("Retry granted — you can play now.");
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
    let cancelled = false;
    async function updateAurora() {
      // Minimalistic fallback colors (subtle blues/grays)
      const vibrantFallback = {
        "--blue-500": "hsl(220, 25%, 40%)",    // Subtle blue
        "--indigo-300": "hsl(230, 25%, 45%)",  // Subtle blue-gray
        "--blue-300": "hsl(210, 25%, 43%)",    // Subtle slate
        "--violet-200": "hsl(240, 22%, 48%)",  // Subtle purple-gray
        "--blue-400": "hsl(215, 23%, 42%)",    // Subtle blue
        "--white": "rgba(200, 210, 220, 0.15)",
        "--transparent": "transparent",
        "--black": "black",
      };

      if (!mediaItems || mediaItems.length === 0) {
        if (!cancelled) setAuroraStyle(vibrantFallback);
        return;
      }

      // Sample current image for dynamic colors
      const currentUrl = mediaItems[currentImageIndex]?.url;
      if (!currentUrl) {
        if (!cancelled) setAuroraStyle(vibrantFallback);
        return;
      }

      try {
        const rgb = await getImageAverageColor(currentUrl);
        if (cancelled) return;
        
        if (rgb) {
          const vars = deriveAuroraVarsFromRgb(rgb);
          if (!cancelled) setAuroraStyle(vars || vibrantFallback);
        } else {
          if (!cancelled) setAuroraStyle(vibrantFallback);
        }
      } catch (_) {
        if (!cancelled) setAuroraStyle(vibrantFallback);
      }
    }
    updateAurora();
    return () => {
      cancelled = true;
    };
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

  // handleLoginAsRegistered removed — player is auto-logged-in after registration success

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

  // handleLoginWithForm removed — not needed for player-only flows

  // handleLogoutClick removed — players use handlePlayerLogout which doesn't affect creator auth

  // Logout the local player session (does not clear global auth tokens for the app creator)
  const handlePlayerLogout = () => {
    try {
      setRegistrationSummary(null);
      setShowReturningAccess(false);
      setCheckoutOpen(false);
      setPlayVisible(false);
      setHasActiveRetry(false);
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
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (_) {}
  };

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

  const currentMedia = mediaItems[currentImageIndex];
  const isDescriptionLong = feud?.description && (feud?.description?.length > 200 || (feud?.description?.match(/\n/g) || []).length > 5);

  return (
    <div className="relative overflow-hidden min-h-screen bg-black text-white selection:bg-amber-400 selection:text-black" style={auroraStyle || {}}>
      
      {/* Background Aurora - Minimalistic subtle colors */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" style={auroraStyle || {}}>
         {/* Base dark layer */}
         <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-black to-neutral-950" />
         
         {/* Aurora glow layers - subtle and minimal */}
         <div 
           className="absolute inset-0 opacity-50 blur-3xl animate-pulse"
           style={{
             background: `radial-gradient(ellipse 70% 50% at 60% 30%, var(--blue-500, hsl(220, 25%, 40%)) 0%, transparent 60%),
                          radial-gradient(ellipse 50% 40% at 30% 70%, var(--indigo-300, hsl(230, 25%, 45%)) 0%, transparent 55%)`,
             transition: 'all 2s ease-out'
           }}
         />
         <div 
           className="absolute inset-0 opacity-35 blur-2xl"
           style={{
             background: `radial-gradient(ellipse 60% 40% at 40% 40%, var(--blue-300, hsl(210, 25%, 43%)) 0%, transparent 60%)`,
             transition: 'all 2s ease-out',
             animation: 'aurora-shift 8s ease-in-out infinite alternate'
           }}
         />
         
         {/* Subtle noise/grain texture */}
         <div className="absolute inset-0 opacity-20 mix-blend-overlay" style={{backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")'}} />
         
         {/* Top vignette for readability */}
         <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/70" />
      </div>

      <div className="flex flex-col min-h-screen relative z-10">
        {/* Navigation / Top Bar - Compact & Sticky */}
        <header className="sticky top-0 z-50 w-full transition-all duration-500">
           <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
             <div className="flex items-center gap-4">
                <motion.img 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  src="/feud-logo.png" 
                  alt="FEUD" 
                  className="h-20 w-auto opacity-90 drop-shadow-2xl transition-all hover:scale-105" 
                /> 
             </div>
             
             {/* Live Indicator Top Right */}
             <div className="flex items-center gap-3">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <span className="text-[10px] font-bold tracking-[0.25em] uppercase text-amber-500/90 drop-shadow-lg">
                  Live Now
                </span>
             </div>
           </div>
        </header>

        {/* ═══════════════════════════════════════════════════════════════════════
            THE FLOATING THEATER - A Unique Showcase Experience
            Combines: Luxury product display + Gaming energy + E-commerce clarity
        ═══════════════════════════════════════════════════════════════════════ */}
        <section className="relative flex-1 w-full min-h-[90vh] flex flex-col justify-center overflow-hidden">
          
           {loading ? (
             <div className="w-full h-[500px] flex items-center justify-center"><Loading /></div>
           ) : error ? (
             <div className="w-full max-w-7xl mx-auto px-6"><ErrorAlert error={error} /></div>
           ) : feud && (
             <div className="relative w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
               
               {/* Floating organic shapes - ambient depth */}
               <div className="absolute inset-0 pointer-events-none overflow-hidden">
                 <motion.div 
                   animate={{ 
                     x: [0, 30, 0], 
                     y: [0, -20, 0],
                     scale: [1, 1.1, 1] 
                   }}
                   transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
                   className="absolute -top-20 -right-20 w-96 h-96 rounded-full opacity-20 blur-3xl"
                   style={{ background: `var(--blue-500, hsl(220, 25%, 40%))` }}
                 />
                 <motion.div 
                   animate={{ 
                     x: [0, -20, 0], 
                     y: [0, 30, 0],
                     scale: [1, 1.15, 1] 
                   }}
                   transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
                   className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full opacity-15 blur-3xl"
                   style={{ background: `var(--indigo-300, hsl(230, 25%, 45%))` }}
                 />
               </div>

               {/* THE STAGE - Central floating product showcase */}
               <div className="relative flex flex-col lg:flex-row items-center lg:items-stretch gap-8 lg:gap-0">
                 
                 {/* ═══ LEFT: THE FLOATING DISPLAY CASE ═══ */}
                 <div className="relative w-full lg:w-[55%] flex items-center justify-center py-8 lg:py-12">
                   
                   {/* Outer glow ring */}
                   <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                     <motion.div 
                       animate={{ rotate: 360 }}
                       transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
                       className="w-[90%] h-[90%] rounded-full opacity-30"
                       style={{
                         background: `conic-gradient(from 0deg, transparent, var(--blue-300, hsl(210, 25%, 43%)) 20%, transparent 40%, var(--violet-200, hsl(240, 22%, 48%)) 60%, transparent 80%, var(--blue-500, hsl(220, 25%, 40%)))`
                       }}
                     />
                   </div>

                   {/* THE DISPLAY CASE */}
                   <motion.div 
                     initial={{ opacity: 0, y: 40 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ duration: 0.8, ease: "easeOut" }}
                     className="relative w-full max-w-[550px] aspect-square group"
                   >
                     {/* Glass frame with depth */}
                     <div className="absolute inset-4 rounded-3xl bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-sm border border-white/10 shadow-2xl" />
                     
                     {/* Inner reflection line */}
                     <div className="absolute top-4 left-4 right-4 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                     
                     {/* The product image */}
                     <div className="absolute inset-8 rounded-2xl overflow-hidden">
                       <AnimatePresence mode="popLayout">
                         {currentMedia ? (
                           <motion.div
                             key={currentMedia.key}
                             initial={{ opacity: 0, scale: 1.1 }}
                             animate={{ opacity: 1, scale: 1 }}
                             exit={{ opacity: 0, scale: 0.95 }}
                             transition={{ duration: 0.8, ease: "easeOut" }}
                             className="absolute inset-0 flex items-center justify-center"
                           >
                             {currentMedia.isVideo ? (
                               <video src={currentMedia.url} className="w-full h-full object-contain drop-shadow-2xl" autoPlay loop muted playsInline />
                             ) : (
                               <img src={currentMedia.url} className="w-full h-full object-contain drop-shadow-2xl" alt="Feud Prize" />
                             )}
                           </motion.div>
                         ) : (
                           <div className="absolute inset-0 bg-neutral-900/50 flex items-center justify-center text-white/30 text-sm">No Media</div>
                         )}
                       </AnimatePresence>
                       
                       {/* Spotlight overlay */}
                       <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
                     </div>
                     
                     {/* Gallery navigation dots */}
                     {mediaItems.length > 1 && (
                       <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                         {mediaItems.slice(0, 5).map((_, idx) => (
                           <button
                             key={idx}
                             onClick={() => setCurrentImageIndex(idx)}
                             className={`transition-all duration-300 rounded-full ${
                               idx === currentImageIndex 
                                 ? 'w-6 h-2 bg-white' 
                                 : 'w-2 h-2 bg-white/30 hover:bg-white/50'
                             }`}
                           />
                         ))}
                       </div>
                     )}
                     
                     {/* Left/Right arrows on hover */}
                     {mediaItems.length > 1 && (
                       <>
                         <button 
                           onClick={handlePrevImage}
                           className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center text-white/50 hover:text-white hover:bg-black/50 transition-all opacity-0 group-hover:opacity-100 z-20"
                         >
                           <ChevronLeft className="w-5 h-5" />
                         </button>
                         <button 
                           onClick={handleNextImage}
                           className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center text-white/50 hover:text-white hover:bg-black/50 transition-all opacity-0 group-hover:opacity-100 z-20"
                         >
                           <ChevronRight className="w-5 h-5" />
                         </button>
                       </>
                     )}
                   </motion.div>

                   {/* FLOATING SPEC BADGES - orbit around the product */}
                   {feud.item_specifics?.slice(0, 3).map((spec, i) => {
                     const positions = [
                       { top: '5%', left: '0%', delay: 0 },
                       { top: '70%', left: '-5%', delay: 0.1 },
                       { top: '85%', right: '10%', delay: 0.2 }
                     ];
                     const pos = positions[i] || positions[0];
                     return (
                       <motion.div
                         key={i}
                         initial={{ opacity: 0, scale: 0.8 }}
                         animate={{ opacity: 1, scale: 1 }}
                         transition={{ delay: 0.5 + (pos.delay || 0), duration: 0.5 }}
                         className="absolute hidden lg:flex flex-col gap-0.5 px-4 py-2 bg-black/40 backdrop-blur-xl rounded-xl border border-white/10 shadow-xl"
                         style={pos}
                       >
                         <span className="text-[9px] uppercase tracking-widest text-white/50 font-medium">{spec.label}</span>
                         <span className="text-sm text-white font-bold">{spec.value}</span>
                       </motion.div>
                     );
                   })}
                 </div>

                 {/* ═══ DIAGONAL DIVIDER - The unique touch ═══ */}
                 <div className="hidden lg:block absolute left-[52%] top-[10%] bottom-[10%] w-px">
                   <div className="relative h-full">
                     {/* Gradient line */}
                     <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
                     {/* Glow */}
                     <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/10 to-transparent blur-sm" />
                     {/* Center diamond accent */}
                     <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rotate-45 bg-white/20 border border-white/30" />
                   </div>
                 </div>

                 {/* ═══ RIGHT: THE INFO PANEL ═══ */}
                 <motion.div 
                   initial={{ opacity: 0, x: 40 }}
                   animate={{ opacity: 1, x: 0 }}
                   transition={{ duration: 0.8, delay: 0.2 }}
                   className="relative w-full lg:w-[45%] lg:pl-16 flex flex-col justify-center py-8 lg:py-12"
                 >
                   
                   {/* Status indicator */}
                   {feud.status !== 'active' && (
                     <div className="mb-4">
                       <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-amber-500/20 text-amber-400 border border-amber-500/30">
                         {feud.status}
                       </span>
                     </div>
                   )}

                   {/* THE TITLE - Editorial style */}
                   <div className="mb-6">
                     <motion.h1 
                       initial={{ opacity: 0, y: 20 }}
                       animate={{ opacity: 1, y: 0 }}
                       transition={{ delay: 0.3 }}
                       className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[0.95] tracking-tight mb-4"
                     >
                       {feud.title || "Untitled Feud"}
                     </motion.h1>
                     
                     {/* Description */}
                     <motion.div 
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       transition={{ delay: 0.4 }}
                       className="relative"
                     >
                       <p className={`text-base text-white/60 leading-relaxed max-w-md ${!descriptionModalOpen ? 'line-clamp-3' : ''}`}>
                         {feud.description || "An exclusive competitive event."}
                       </p>
                       {isDescriptionLong && (
                         <button 
                           onClick={() => setDescriptionModalOpen(true)}
                           className="mt-2 text-white/80 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors"
                         >
                           <Plus className="w-3 h-3" /> Read more
                         </button>
                       )}
                     </motion.div>
                   </div>

                   {/* HOSTED BY - Seller profile */}
                   <motion.div 
                     initial={{ opacity: 0 }}
                     animate={{ opacity: 1 }}
                     transition={{ delay: 0.45 }}
                     className="flex items-center gap-4 mb-8 pb-6 border-b border-white/10"
                   >
                     <div className="relative">
                       {sellerProfile?.avatar ? (
                         <img src={sellerProfile.avatar} alt="Host" className="w-14 h-14 rounded-full object-cover ring-2 ring-white/20" />
                       ) : (
                         <div className="w-14 h-14 rounded-full bg-gradient-to-br from-white/20 to-white/5 flex items-center justify-center text-white text-lg font-bold border border-white/20">
                           {(sellerProfile?.username || "H")[0].toUpperCase()}
                         </div>
                       )}
                       <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-black flex items-center justify-center">
                         <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                           <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                         </svg>
                       </div>
                     </div>
                     <div className="flex-1">
                       <div className="text-[10px] uppercase tracking-widest text-white/40 mb-0.5">Hosted by</div>
                       <div className="text-white font-semibold">{sellerProfile?.username || "Anonymous"}</div>
                       {sellerProfile?.about && (
                         <p className="text-xs text-white/40 mt-0.5">{sellerProfile.about}</p>
                       )}
                     </div>
                   </motion.div>

                   {/* THE TICKET STUB - Entry section (unique e-commerce feel) */}
                   <motion.div 
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0.5 }}
                     className="relative mb-8"
                   >
                     <div className="relative bg-gradient-to-r from-white/[0.08] to-white/[0.03] rounded-2xl border border-white/10 overflow-hidden">
                       {/* Ticket perforated edge effect */}
                       <div className="absolute top-0 bottom-0 left-[70%] w-px border-l border-dashed border-white/20" />
                       
                       <div className="flex items-stretch">
                         {/* Left: Price & Players */}
                         <div className="flex-1 p-5 flex items-center gap-6">
                           <div>
                             <div className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Entry Fee</div>
                             <div className="text-3xl font-black text-white tracking-tight">
                               ${Number(feud.entry_fee_usd || 0).toLocaleString()}
                             </div>
                           </div>
                           <div className="w-px h-12 bg-white/10" />
                           <div>
                             <div className="text-[10px] uppercase tracking-widest text-white/40 mb-1">Competing</div>
                             <div className="text-3xl font-black text-white tracking-tight">{playersCount}</div>
                           </div>
                         </div>
                         
                         {/* Right: CTA */}
                         <div className="w-[30%] p-4 flex items-center justify-center bg-white/5">
                           <motion.button
                             whileHover={{ scale: 1.05 }}
                             whileTap={{ scale: 0.98 }}
                             onClick={handlePlayNowClick}
                             className="w-full py-3 px-4 bg-white text-black text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-white/90 transition-all shadow-lg"
                           >
                             Enter
                           </motion.button>
                         </div>
                       </div>
                       
                       {/* Decorative corner cuts */}
                       <div className="absolute top-0 right-[30%] w-3 h-3 bg-black rounded-br-full" />
                       <div className="absolute bottom-0 right-[30%] w-3 h-3 bg-black rounded-tr-full" />
                     </div>
                   </motion.div>

                   {/* SPECS - Mobile only (desktop has floating badges) */}
                   <motion.div 
                     initial={{ opacity: 0 }}
                     animate={{ opacity: 1 }}
                     transition={{ delay: 0.6 }}
                     className="lg:hidden grid grid-cols-2 gap-3"
                   >
                     {feud.item_specifics?.slice(0, 4).map((spec, i) => (
                       <div key={i} className="px-4 py-3 bg-white/5 rounded-xl border border-white/10">
                         <div className="text-[9px] uppercase tracking-widest text-white/40 mb-0.5">{spec.label}</div>
                         <div className="text-sm text-white font-semibold">{spec.value}</div>
                       </div>
                     ))}
                   </motion.div>

                 </motion.div>
               </div>
             </div>
           )}
        </section>
      </div>

      {/* Description Modal Popup */}
      <AnimatePresence>
        {descriptionModalOpen && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm" 
             onClick={() => setDescriptionModalOpen(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-neutral-900/90 p-8 rounded-2xl max-w-2xl w-full border border-white/10 shadow-2xl relative overflow-hidden" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setDescriptionModalOpen(false)}
                   className="absolute top-4 right-4 text-white/50 hover:text-white"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-3xl font-sans font-bold text-white mb-6 border-b border-white/10 pb-4">{feud?.title}</h3>
                <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                   <p className="text-neutral-300 whitespace-pre-wrap leading-relaxed text-lg font-normal font-sans">
                      {feud?.description}
                   </p>
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>

      {!loading && feud && (
        <>
          {/* ═══════════════════════════════════════════════════════════════════════
              THE GAME ARENA - Floating Theater Style
          ═══════════════════════════════════════════════════════════════════════ */}
          <section className="relative w-full min-h-screen bg-black overflow-hidden" style={auroraStyle || {}}>
            
            {/* Floating organic shapes */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div 
                animate={{ x: [0, -40, 0], y: [0, 30, 0], scale: [1, 1.2, 1] }}
                transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-1/4 -right-32 w-[600px] h-[600px] rounded-full opacity-20 blur-3xl"
                style={{ background: `var(--blue-500, hsl(220, 25%, 40%))` }}
              />
              <motion.div 
                animate={{ x: [0, 30, 0], y: [0, -40, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-1/4 -left-32 w-[500px] h-[500px] rounded-full opacity-15 blur-3xl"
                style={{ background: `var(--indigo-300, hsl(230, 25%, 45%))` }}
              />
            </div>

            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: false, amount: 0.3 }}
              transition={{ duration: 0.8 }}
              className="relative w-full min-h-screen flex items-center justify-center py-24"
            >
              
              {/* THE GAME DISPLAY CASE */}
              <div className="relative w-full max-w-6xl mx-auto px-6">
                
                {/* Rotating conic gradient ring - behind the video */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
                    className="w-[110%] h-[110%] rounded-full opacity-20"
                    style={{
                      background: `conic-gradient(from 0deg, transparent, var(--blue-300, hsl(210, 25%, 43%)) 25%, transparent 50%, var(--violet-200, hsl(240, 22%, 48%)) 75%, transparent)`
                    }}
                  />
                </div>

                {/* Glass case frame */}
                <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent backdrop-blur-sm shadow-2xl">
                  
                  {/* Top reflection line */}
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent z-10" />
                  
                  {/* Video Background */}
                  <div className="relative aspect-video">
                    {gamePreviewUrl ? (
                      <video
                        src={gamePreviewUrl}
                        className="h-full w-full object-cover"
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-neutral-900 to-black flex items-center justify-center">
                        <Gamepad2 className="w-20 h-20 text-white/10" />
                      </div>
                    )}
                    
                    {/* Overlay gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                    
                    {/* Content overlay */}
                    <div className="absolute inset-0 flex flex-col items-center justify-end p-8 sm:p-12 text-center">
                      
                      {/* Badge */}
                      <motion.div 
                        initial={{ y: 20, opacity: 0 }}
                        whileInView={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="mb-6 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20"
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-white/90">
                          Featured Challenge
                        </span>
                      </motion.div>

                      {/* Title */}
                      <motion.h2 
                        initial={{ y: 20, opacity: 0 }}
                        whileInView={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="mb-4 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white"
                      >
                        {game?.title || "Game Title"}
                      </motion.h2>

                      {/* Description */}
                      <motion.p 
                        initial={{ y: 20, opacity: 0 }}
                        whileInView={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="mb-8 max-w-xl text-base sm:text-lg text-white/70 leading-relaxed"
                      >
                        {game?.description || "Master the game, beat the clock, and claim your victory."}
                      </motion.p>
                    </div>
                  </div>
                </div>

                {/* Stats floating below - like floating spec badges */}
                <motion.div 
                  initial={{ y: 40, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="relative -mt-8 mx-4 sm:mx-8"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { icon: Users, value: playersCount, label: "Contenders", color: "text-emerald-400" },
                      { icon: Trophy, value: bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--", label: "Record", color: "text-amber-400" },
                      { icon: Gamepad2, value: game?.levels_count ?? game?.level_count ?? "∞", label: "Levels", color: "text-purple-400" },
                      { icon: Timer, value: `${game?.avg_duration_minutes ?? "--"}m`, label: "Avg Run", color: "text-rose-400" }
                    ].map((stat, i) => (
                      <div 
                        key={i}
                        className="flex flex-col items-center gap-2 px-4 py-5 bg-black/60 backdrop-blur-xl rounded-2xl border border-white/10 shadow-xl"
                      >
                        <stat.icon className={`w-5 h-5 ${stat.color}`} />
                        <span className="text-2xl sm:text-3xl font-black text-white">{stat.value}</span>
                        <span className="text-[10px] uppercase tracking-widest text-white/50">{stat.label}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>

                {/* CTA - Ticket stub style */}
                <motion.div 
                  initial={{ y: 40, opacity: 0 }}
                  whileInView={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  className="mt-8 flex flex-col items-center gap-4"
                >
                  {gameError ? (
                    <div className="text-sm text-red-300 font-medium bg-red-900/40 border border-red-500/30 px-4 py-2 rounded-xl backdrop-blur-md">
                      Unable to load game details.
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      {!userHasAttempt ? (
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handlePlayNowClick}
                          disabled={!canPlayGame}
                          className={cn(
                            "relative flex items-center gap-3 px-8 py-4 rounded-xl font-bold uppercase tracking-widest text-sm transition-all overflow-hidden",
                            canPlayGame
                              ? "bg-white text-black hover:bg-white/90 shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                              : "bg-white/10 text-white/40 cursor-not-allowed border border-white/10"
                          )}
                        >
                          {canPlayGame ? (
                            <>
                              <span>Start Attempt</span>
                              <Play className="w-4 h-4 fill-black" />
                            </>
                          ) : (
                            <>
                              <span>Locked</span>
                              <Lock className="w-4 h-4" />
                            </>
                          )}
                        </motion.button>
                      ) : (
                        <>
                          <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleBuyTicket}
                            className="px-6 py-3 bg-white text-black rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-white/90 transition-all"
                          >
                            Buy Entry Ticket
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleUseRetry}
                            disabled={!(registrationSummary?.retries_available > 0)}
                            className={cn(
                              "px-6 py-3 rounded-xl text-sm font-semibold border border-white/20 bg-white/5 text-white transition-all",
                              !(registrationSummary?.retries_available > 0) && "opacity-50 cursor-not-allowed"
                            )}
                          >
                            Use Retry ({registrationSummary?.retries_available ?? 0})
                          </motion.button>
                        </>
                      )}
                      
                      <button
                        type="button"
                        onClick={() => setInstructionsOpen(true)}
                        className="px-6 py-3 rounded-xl border border-white/20 bg-white/5 text-xs font-semibold uppercase tracking-widest text-white/70 hover:bg-white/10 transition-all"
                      >
                        Instructions
                      </button>
                    </div>
                  )}

                  {!canPlayGame && (
                    <div className="flex items-center gap-2 text-xs text-white/50 mt-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Registration required to access</span>
                    </div>
                  )}
                </motion.div>
              </div>
            </motion.div>

            {/* Transition gradient to next section */}
            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none" />
          </section>

          {instructionsOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
              onClick={() => setInstructionsOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-black/90 backdrop-blur-xl p-6 text-left text-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">Instructions</h3>
                    <p className="mt-1 text-sm text-white/50">{game?.title || "Game"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInstructionsOpen(false)}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/20 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="max-h-[50vh] overflow-y-auto whitespace-pre-line text-sm text-white/70 leading-relaxed">
                  {game?.instructions || game?.instruction || "No instructions are available for this game yet."}
                </div>
              </motion.div>
            </div>
          )}
          {/* ═══════════════════════════════════════════════════════════════════════
              THE ARENA LOBBY - Registration & Leaderboard (Floating Theater Style)
          ═══════════════════════════════════════════════════════════════════════ */}
          <div className="relative w-full bg-black text-white" style={auroraStyle || {}}>
            
            {/* Floating organic shapes */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div 
                animate={{ x: [0, 20, 0], y: [0, -30, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 35, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[20%] right-[10%] w-[400px] h-[400px] rounded-full opacity-15 blur-3xl"
                style={{ background: `var(--blue-500, hsl(220, 25%, 40%))` }}
              />
              <motion.div 
                animate={{ x: [0, -30, 0], y: [0, 20, 0], scale: [1, 1.15, 1] }}
                transition={{ duration: 40, repeat: Infinity, ease: "easeInOut" }}
                className="absolute bottom-[30%] left-[5%] w-[500px] h-[500px] rounded-full opacity-10 blur-3xl"
                style={{ background: `var(--indigo-300, hsl(230, 25%, 45%))` }}
              />
              <motion.div 
                animate={{ x: [0, 15, 0], y: [0, 25, 0] }}
                transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-[60%] right-[20%] w-[300px] h-[300px] rounded-full opacity-10 blur-3xl"
                style={{ background: `var(--violet-200, hsl(240, 22%, 48%))` }}
              />
            </div>

            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-24">
              
              {/* ═══ REGISTRATION DISPLAY CASE ═══ */}
              <motion.div 
                ref={registrationSectionRef}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                viewport={{ once: true }}
                className="relative"
              >
                {/* Rotating ring behind */}
                <div className="absolute -inset-8 flex items-center justify-center pointer-events-none opacity-30">
                  <motion.div 
                    animate={{ rotate: -360 }}
                    transition={{ duration: 100, repeat: Infinity, ease: "linear" }}
                    className="w-full h-full rounded-full"
                    style={{
                      background: `conic-gradient(from 180deg, transparent 60%, var(--blue-300, hsl(210, 25%, 43%)) 80%, transparent)`
                    }}
                  />
                </div>

                {/* Glass case */}
                <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] backdrop-blur-xl shadow-2xl">
                  
                  {/* Top reflection */}
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                  
                  {/* Diagonal divider line */}
                  <div className="hidden lg:block absolute left-[45%] top-[10%] bottom-[10%] w-px">
                    <div className="relative h-full">
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-transparent" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-white/30 border border-white/40" />
                    </div>
                  </div>

                  <div className="relative grid gap-12 px-6 py-12 sm:px-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:px-14 lg:py-16">
                    
                    {/* LEFT: Copy */}
                    <div className="flex flex-col justify-center">
                      <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 0.2 }}>
                        
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 mb-6">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">
                            {registrationSummary ? "Registered" : "Your Turn"}
                          </span>
                        </div>
                        
                        <h3 className="text-4xl sm:text-5xl font-black text-white leading-[0.95] mb-4">
                          {registrationSummary ? (
                            <>You're <span className="text-emerald-400">In!</span></>
                          ) : (
                            <>Join the <span className="text-white/70">Feud</span></>
                          )}
                        </h3>
                        
                        <p className="text-base text-white/50 leading-relaxed max-w-md mb-8">
                          {registrationSummary
                            ? "Your entry is locked in. Time to show your skills and claim the prize."
                            : "Register in seconds and compete with players worldwide."}
                        </p>

                        {!registrationSummary && (
                          <div className="space-y-2">
                            {["⚡ Instant registration", "🏆 Real-time leaderboard", "💎 Secure payment"].map((feature, idx) => (
                              <div key={idx} className="flex items-center gap-3 text-sm text-white/40">
                                <div className="w-1 h-1 rounded-full bg-white/30" />
                                {feature}
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </div>

                    {/* RIGHT: Form */}
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3, duration: 0.6 }}
                      className="space-y-5"
                    >
                      {/* Entry fee ticket stub */}
                      {!registrationSummary && (
                        <div className="relative bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
                          <div className="absolute top-0 bottom-0 right-[30%] w-px border-l border-dashed border-white/20" />
                          <div className="flex items-stretch">
                            <div className="flex-1 p-4 flex items-center gap-4">
                              <div>
                                <div className="text-[9px] uppercase tracking-widest text-white/40 mb-0.5">Entry Fee</div>
                                <div className="text-2xl font-black text-white">${Number(feud?.entry_fee_usd || 0).toLocaleString()}</div>
                              </div>
                            </div>
                            <div className="w-[30%] p-3 flex items-center justify-center bg-white/5">
                              <div className="text-center">
                                <div className="text-[9px] uppercase tracking-widest text-white/40">Secure</div>
                                <div className="text-xs text-white/60">Verified</div>
                              </div>
                            </div>
                          </div>
                          <div className="absolute top-0 right-[30%] w-2 h-2 bg-black rounded-br-full" />
                          <div className="absolute bottom-0 right-[30%] w-2 h-2 bg-black rounded-tr-full" />
                        </div>
                      )}

                      {!registrationSummary && playNotice && (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
                          {playNotice}
                        </div>
                      )}

                      {!registrationSummary && (
                        <button
                          type="button"
                          onClick={() => setShowReturningAccess((s) => !s)}
                          className="text-sm text-white/40 hover:text-white/60 transition"
                        >
                          Already registered? <span className="underline underline-offset-2">Access here</span>
                        </button>
                      )}

                      {showReturningAccess && (
                        <motion.form
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          onSubmit={handleReturningAccessSubmit}
                          className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-4"
                          autoComplete="off"
                        >
                          <input type="text" name="__autocomplete_username_hint" autoComplete="username" value="" style={{ display: "none" }} readOnly />
                          <input type="password" name="__autocomplete_password_hint" autoComplete="new-password" value="" style={{ display: "none" }} readOnly />
                          <input
                            type="email"
                            autoComplete="off"
                            placeholder="Email"
                            value={returningEmail}
                            onChange={(e) => setReturningEmail(e.target.value)}
                            className="w-full rounded-xl px-4 py-3 bg-black/40 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all text-sm"
                            required
                          />
                          <input
                            type="password"
                            autoComplete="off"
                            placeholder="Password"
                            value={returningPassword}
                            onChange={(e) => setReturningPassword(e.target.value)}
                            className="w-full rounded-xl px-4 py-3 bg-black/40 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all text-sm"
                            required
                          />
                          <div className="flex items-center gap-2">
                            <button type="submit" disabled={returningLoading} className="flex-1 rounded-xl bg-white text-black px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-50">
                              {returningLoading ? "Signing in..." : "Access"}
                            </button>
                            <button type="button" onClick={() => setShowReturningAccess(false)} className="px-4 py-2.5 text-sm text-white/50 hover:text-white transition">
                              Cancel
                            </button>
                          </div>
                          {returningError && <div className="text-xs text-red-400">{String(returningError)}</div>}
                        </motion.form>
                      )}

                      {!registrationSummary && (
                        <form autoComplete="off" className="space-y-3" onSubmit={handleRegistrationSubmit}>
                          <input type="text" name="__autocomplete_username_hint" autoComplete="username" value="" style={{ display: "none" }} readOnly />
                          <input type="password" name="__autocomplete_password_hint" autoComplete="new-password" value="" style={{ display: "none" }} readOnly />

                          <div className="grid grid-cols-2 gap-3">
                            <input
                              name="player_name"
                              ref={(el) => (registrationInputRefs.current.name = el)}
                              autoComplete="off"
                              className="col-span-2 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Full name"
                              value={registration.name}
                              onChange={(e) => updateRegistration("name", e.target.value)}
                              required
                            />
                            <input
                              name="player_email"
                              ref={(el) => (registrationInputRefs.current.email = el)}
                              autoComplete="off"
                              className="col-span-2 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Email address"
                              type="email"
                              value={registration.email}
                              onChange={(e) => updateRegistration("email", e.target.value)}
                              required
                            />
                            <input
                              name="player_address"
                              ref={(el) => (registrationInputRefs.current.address = el)}
                              autoComplete="off"
                              className="col-span-2 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Address"
                              value={registration.address}
                              onChange={(e) => updateRegistration("address", e.target.value)}
                              required
                            />
                            <select
                              name="player_phone_country"
                              value={registration.phone_country}
                              onChange={(e) => updateRegistration("phone_country", e.target.value)}
                              className="rounded-xl border border-white/10 bg-white px-3 py-3 text-sm text-black focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              aria-label="Phone country code"
                            >
                              <option value="+1">US (+1)</option>
                              <option value="+44">UK (+44)</option>
                              <option value="+33">FR (+33)</option>
                              <option value="+49">DE (+49)</option>
                              <option value="+39">IT (+39)</option>
                              <option value="+34">ES (+34)</option>
                              <option value="+31">NL (+31)</option>
                              <option value="+91">IN (+91)</option>
                              <option value="+61">AU (+61)</option>
                              <option value="+81">JP (+81)</option>
                              <option value="+82">KR (+82)</option>
                              <option value="+86">CN (+86)</option>
                              <option value="+55">BR (+55)</option>
                              <option value="+971">UAE (+971)</option>
                              <option value="+389">MK (+389)</option>
                            </select>
                            <input
                              name="player_phone"
                              ref={(el) => (registrationInputRefs.current.phone = el)}
                              autoComplete="off"
                              className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Phone"
                              value={registration.phone}
                              onChange={(e) => updateRegistration("phone", e.target.value)}
                              required
                            />
                            <input
                              name="player_username"
                              ref={(el) => (registrationInputRefs.current.username = el)}
                              autoComplete="off"
                              className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Username"
                              value={registration.username}
                              onChange={(e) => updateRegistration("username", e.target.value)}
                              required
                            />
                            <input
                              name="player_password"
                              ref={(el) => (registrationInputRefs.current.password = el)}
                              autoComplete="new-password"
                              type="password"
                              className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-white/30 transition-all"
                              placeholder="Password"
                              value={registration.password}
                              onChange={(e) => updateRegistration("password", e.target.value)}
                              required
                            />
                            <label className="col-span-2 inline-flex items-center gap-3 text-sm text-white/50">
                              <input
                                type="checkbox"
                                checked={hasReferrerCode}
                                onChange={(e) => setHasReferrerCode(e.target.checked)}
                                className="w-4 h-4 rounded border-white/20 bg-black/40"
                              />
                              <span>I have a referral code</span>
                            </label>
                            {hasReferrerCode && (
                              <input
                                name="player_referral_code"
                                ref={(el) => (registrationInputRefs.current.referral_code = el)}
                                autoComplete="off"
                                className="col-span-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-emerald-400/50 transition-all"
                                placeholder="Referral code"
                                value={registration.referral_code}
                                onChange={(e) => updateRegistration("referral_code", e.target.value)}
                              />
                            )}
                          </div>

                          {registrationError && (
                            <div className="col-span-2">
                              <ErrorAlert error={registrationError} />
                            </div>
                          )}

                          <div className="col-span-2 flex flex-col gap-2 pt-2">
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              type="submit"
                              disabled={registrationSubmitting}
                              className="w-full bg-white text-black px-6 py-3.5 text-sm font-bold uppercase tracking-widest rounded-xl transition-all disabled:opacity-50 shadow-lg"
                            >
                              {registrationSubmitting ? "Validating..." : "Register & Play"}
                            </motion.button>
                            <button
                              type="button"
                              onClick={handleTestRegistration}
                              disabled={registrationSubmitting}
                              className="w-full rounded-xl bg-white/5 border border-white/10 text-white/70 px-6 py-3 text-xs font-semibold uppercase tracking-wide transition-all disabled:opacity-50 hover:bg-white/10"
                            >
                              Test Mode
                            </button>
                          </div>
                        </form>
                      )}

                      {registrationSummary && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
                          {registrationError && <ErrorAlert error={registrationError} />}
                          <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2 rounded-xl bg-black/40 border border-white/10 p-4">
                              <div className="text-[9px] uppercase tracking-widest text-white/40 mb-1">Your Referral Code</div>
                              <div className="text-xl font-bold text-emerald-400">{registrationSummary?.username}</div>
                              <p className="text-[10px] text-white/30 mt-1">Share to earn free retries</p>
                            </div>
                            {registrationSummary?.referrer_code_used && (
                              <div className="rounded-xl bg-black/40 border border-white/10 p-4">
                                <div className="text-[9px] uppercase tracking-widest text-white/40 mb-1">Referral Used</div>
                                <div className="text-lg font-semibold text-white">{registrationSummary.referrer_code_used}</div>
                              </div>
                            )}
                            <div className="rounded-xl bg-black/40 border border-white/10 p-4">
                              <div className="text-[9px] uppercase tracking-widest text-white/40 mb-1">Retries</div>
                              <div className="text-3xl font-black text-white">{registrationSummary?.retries_available ?? 0}</div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </motion.div>
                  </div>
                </div>
              </motion.div>

              {/* ═══ LEADERBOARD DISPLAY CASE ═══ */}
              <motion.div 
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                viewport={{ once: true }}
                className="relative"
              >
                {/* Glass case */}
                <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] backdrop-blur-xl shadow-2xl">
                  
                  {/* Top reflection */}
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

                  <div className="relative p-8 sm:p-10 lg:p-12">
                    
                    {/* Header */}
                    <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mb-10">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                          <Trophy className="w-5 h-5 text-amber-400" />
                        </div>
                        <div>
                          <h2 className="text-2xl sm:text-3xl font-black text-white">Leaderboard</h2>
                          <p className="text-xs text-white/40">Top 10 • Live updates</p>
                        </div>
                      </div>
                    </motion.div>

                    {/* Leader Spotlight */}
                    {bestEntry && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3 }}
                        className="mb-8 relative overflow-hidden rounded-2xl p-5 sm:p-6 border border-amber-500/20 bg-gradient-to-r from-amber-500/10 to-transparent"
                      >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                        <div className="relative flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-black text-xl">
                              🥇
                            </div>
                            <div>
                              <div className="text-[10px] uppercase tracking-widest text-amber-400/70 mb-0.5">Current Leader</div>
                              <p className="text-xl font-bold text-white">{bestEntry.username || "Player"}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] uppercase tracking-widest text-white/40 mb-0.5">Best Time</div>
                            <p className="text-2xl sm:text-3xl font-black text-amber-400">{formatTimeMs(bestEntry.score_time_ms)}</p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Leaderboard list */}
                    {leaderboardLoading ? (
                      <div className="py-12"><Loading /></div>
                    ) : leaderboard.length === 0 ? (
                      <div className="py-12 text-center">
                        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4">
                          <Gamepad2 className="w-8 h-8 text-white/20" />
                        </div>
                        <p className="text-white/40">No attempts yet. Be the first!</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {leaderboard.map((entry, idx) => {
                          const isTop3 = idx < 3;
                          const medals = ['🥇', '🥈', '🥉'];
                          return (
                            <motion.div
                              key={entry.id || idx}
                              initial={{ opacity: 0, x: -20 }}
                              whileInView={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.05 * Math.min(idx, 5) }}
                              whileHover={{ x: 4 }}
                              className={`group relative overflow-hidden rounded-xl p-4 transition-all duration-300 ${
                                isTop3 
                                  ? 'bg-white/[0.04] border border-white/10' 
                                  : 'bg-transparent border border-transparent hover:border-white/5 hover:bg-white/[0.02]'
                              }`}
                            >
                              <div className="relative flex items-center gap-4">
                                {/* Rank */}
                                <div className="w-12 flex items-center justify-center">
                                  {isTop3 ? (
                                    <span className="text-2xl">{medals[idx]}</span>
                                  ) : (
                                    <span className="text-lg font-bold text-white/30">#{entry.rank || idx + 1}</span>
                                  )}
                                </div>

                                {/* Player */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-white truncate">{entry.username || "Player"}</p>
                                  <p className="text-[10px] text-white/30">Feud Player</p>
                                </div>

                                {/* Time */}
                                <div className="text-right">
                                  <p className={`font-mono font-bold ${isTop3 ? 'text-amber-400' : 'text-emerald-400/80'}`}>
                                    {formatTimeMs(entry.score_time_ms)}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* ═══ CTA SECTION ═══ */}
              <motion.div
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                viewport={{ once: true }}
                className="relative rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-r from-white/[0.04] to-white/[0.02]"
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 p-8">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">Ready to create your own FEUD?</h3>
                    <p className="text-sm text-white/40">Give your audience an unforgettable competition</p>
                  </div>
                  <motion.a
                    href="/"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-none px-8 py-3 bg-white text-black text-sm font-bold uppercase tracking-widest rounded-xl hover:bg-white/90 transition-all shadow-lg"
                  >
                    Start a Feud
                  </motion.a>
                </div>
              </motion.div>

              {/* ═══ FOOTER ═══ */}
              <div className="pt-12 border-t border-white/5">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img src="/favicon.ico" alt="Feud" className="h-8 w-auto opacity-50 invert" />
                    <span className="text-sm font-bold text-white/30 tracking-widest">FEUD</span>
                  </div>
                  <p className="text-xs text-white/20">© 2026 FEUD • All rights reserved</p>
                  {!user && (
                    <a href="/" className="text-xs text-white/30 hover:text-white/50 transition">
                      Want to start a Feud?
                    </a>
                  )}
                </div>
              </div>
            </div>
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

      {showGameResult && gameResult && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="relative bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 rounded-2xl border border-emerald-500/30 p-8 sm:p-12 max-w-md w-full mx-4 shadow-2xl"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => {
                setShowGameResult(false);
                setPlayVisible(false);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition"
              aria-label="Close"
            >
              <X size={24} />
            </button>

            {/* Result Content */}
            <div className="text-center space-y-6">
              {/* Trophy Icon */}
              <div className="flex justify-center">
                <Trophy className="h-16 w-16 text-amber-400 stroke-[1.5]" />
              </div>

              {/* Title */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Attempt Complete!</h2>
                <p className="text-gray-400">Great effort, {gameResult.username}!</p>
              </div>

              {/* Stats */}
              <div className="space-y-4">
                {/* Completion Time */}
                <div className="rounded-lg bg-white/5 border border-white/10 p-4">
                  <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">Completion Time</p>
                  <p className="text-3xl font-bold text-emerald-400">{formatTimeMs(gameResult.completionTime)}</p>
                </div>

                {/* Rank */}
                {gameResult.rank ? (
                  <div className="rounded-lg bg-white/5 border border-white/10 p-4">
                    <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">Your Rank</p>
                    <p className="text-3xl font-bold text-orange-400">#{gameResult.rank}</p>
                  </div>
                ) : (
                  <div className="rounded-lg bg-white/5 border border-white/10 p-4">
                    <p className="text-xs uppercase tracking-widest text-gray-500 mb-2">Status</p>
                    <p className="text-lg text-gray-400">Leaderboard updating...</p>
                  </div>
                )}
              </div>

              {/* Done Button */}
              <button
                onClick={() => {
                  setShowGameResult(false);
                  setPlayVisible(false);
                  setGameResult(null);
                }}
                className="w-full rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-semibold py-3 transition-all shadow-lg"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}






