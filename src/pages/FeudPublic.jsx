
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Pencil, X, Trophy, Users, Gamepad2, Timer, Play, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetByRef,
  feudGetLeaderboard,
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
import { HorizontalImageStack } from "../components/ui/horizontal-image-stack";
import { InfiniteGridBackground } from "../components/ui/infinite-grid-background";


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
  // Create several related hues for a broad gradient spread
  const h1 = base.h;
  const h2 = (base.h + 25) % 360;
  const h3 = (base.h + 55) % 360;
  const h4 = (base.h + 85) % 360;
  const vars = {
    "--blue-500": hslToCss(h1, clamp(base.s + 18, 20, 98), clamp(base.l + 6, 8, 88)),
    "--indigo-300": hslToCss(h2, clamp(base.s + 24, 20, 98), clamp(base.l + 12, 10, 92)),
    "--blue-300": hslToCss(h3, clamp(base.s + 6, 14, 98), clamp(base.l + 20, 10, 94)),
    "--violet-200": hslToCss(h4, clamp(base.s + 12, 12, 98), clamp(base.l + 14, 8, 96)),
    "--blue-400": hslToCss((base.h + 8) % 360, clamp(base.s + 14, 12, 98), clamp(base.l + 16, 8, 94)),
    // Replace white highlight with a translucent tint of the sampled hue
    "--white": hslToCss(base.h, clamp(Math.round(base.s * 0.6), 6, 98), 92, 0.14),
    "--transparent": "transparent",
    "--black": hslToCss((base.h + 180) % 360, clamp(Math.round(base.s * 0.4), 6, 80), 8, 0.9),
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
  const [editingField, setEditingField] = useState(null);
  const editFieldRef = useRef(null);
  const [playVisible, setPlayVisible] = useState(false);
  const [playError, setPlayError] = useState(false);
  const [visitRecorded, setVisitRecorded] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [auroraStyle, setAuroraStyle] = useState(null);
  const [sellerPublic, setSellerPublic] = useState(null);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const [hasActiveRetry, setHasActiveRetry] = useState(false);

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

  useEffect(() => {
    if (editingField && editFieldRef.current) {
      editFieldRef.current.focus();
      editFieldRef.current.scrollIntoView?.({ behavior: "smooth", block: "center" });
    }
  }, [editingField]);

  const fetchFeud = useCallback(async () => {
    const data = await feudGetByRef(slug);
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
    let cancelled = false;
    async function updateAurora() {
      setAuroraStyle(null);
      if (!mediaItems || mediaItems.length === 0) return;
      // sample up to first 3 non-video images to get a broader palette
      const imgs = mediaItems.filter((i) => !i.isVideo).slice(0, 3);
      if (imgs.length === 0) imgs.push(mediaItems[0]);
      const rgbs = [];
      for (const it of imgs) {
        try {
          // sample each image; tolerate failures
          // eslint-disable-next-line no-await-in-loop
          const rgb = await getImageAverageColor(it.url);
          if (rgb) rgbs.push(rgb);
        } catch (_) {}
        if (cancelled) return;
      }
      // If multiple colors, blend them to create richer variables
      if (rgbs.length === 0) return;
      const avg = rgbs.reduce(
        (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
        { r: 0, g: 0, b: 0 }
      );
      const n = rgbs.length;
      const blended = { r: Math.round(avg.r / n), g: Math.round(avg.g / n), b: Math.round(avg.b / n) };
      const vars = deriveAuroraVarsFromRgb(blended) || {
        "--blue-500": "hsl(210,60%,50%)",
        "--indigo-300": "hsl(240,60%,60%)",
        "--blue-300": "hsl(200,50%,60%)",
        "--violet-200": "hsl(270,50%,60%)",
        "--blue-400": "hsl(220,55%,55%)",
        "--white": "transparent",
        "--transparent": "transparent",
        "--black": "rgba(0,0,0,0.9)",
      };
      if (!cancelled) setAuroraStyle(vars);
    }
    updateAurora();
    return () => {
      cancelled = true;
    };
  }, [mediaItems]);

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
    <div style={auroraStyle || undefined} className="relative overflow-hidden min-h-screen bg-transparent">
      <AuroraBackground className="opacity-80 z-0" />

      {/* Header */}
      <div className="relative z-10 bg-transparent sticky top-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <img src="/feud-logo.png" alt="Feud" className="h-20 w-auto" />
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1 text-xs font-medium text-gray-600">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Feud
              </span>
            </div>
          </div>
        </div>
      </div>



      {/* Top Container - Light Theme */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-12 sm:pb-24">
        {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
        {loading && <Loading />}

        {!loading && feud && (
          <div className="space-y-12">
            {/* Hero Product Section */}
            <div className="relative bg-transparent rounded-3xl shadow-none overflow-hidden">
              <div className="relative grid grid-cols-1 gap-0">
                {/* Left: Media Gallery */}
                <div className="p-4 sm:p-6 lg:p-12 bg-transparent max-w-3xl mx-auto w-full">
                  {mediaItems.length > 0 ? (
                    <div className="space-y-6">
                      {/* Title above media */}
                      <div className="text-center max-w-3xl mx-auto">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-transparent text-gray-700 mb-3">
                          {feud.status === "active" ? "Live Now" : feud.status}
                        </span>
                        <h1 className="text-3xl sm:text-4xl lg:text-6xl font-bold text-gray-900 leading-tight">
                          {feud.title}
                        </h1>
                      </div>
                      {mediaItems.length > 0 && (
                        <HorizontalImageStack
                          items={mediaItems}
                          className="mx-auto w-full max-w-4xl"
                        />
                      )}
                      <p className="text-sm sm:text-base lg:text-lg text-gray-600 leading-relaxed text-center">
                        {feud.description || "Enter this Feud for a chance to win this incredible prize!"}
                      </p>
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
                <div className="flex flex-col max-w-3xl mx-auto text-center w-full">
                  <InfiniteGridBackground className="rounded-3xl bg-white/80 backdrop-blur-sm shadow-sm p-4 sm:p-6 lg:p-12">
                    <div className="flex-1 space-y-8">
                    
                    {/* Specifications */}
                    {((Array.isArray(feud.item_specifics) && feud.item_specifics.length > 0) || sellerProfile?.about) && (
                      <div className="space-y-4">
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500">Specifications</h3>

                        {/* Seller username (about moved down into the Seller Info block) */}

                        <div className="grid grid-cols-2 gap-4">
                          {feud.item_specifics.map((item, idx) => (
                            <div
                              key={item.id || idx}
                              className="rounded-xl p-4 bg-transparent backdrop-blur-0 shadow-none"
                            >
                              <div className="text-xs font-medium text-gray-500 mb-1">{item.label || "Label"}</div>
                              <div className="text-sm font-semibold text-gray-900">{item.value || "--"}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Meta Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-gray-900">{playersCount || 0}</div>
                        <div className="text-xs text-gray-500 uppercase tracking-wide mt-1">Players</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-emerald-600">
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
                    <div className="flex items-center gap-4 p-4 rounded-xl bg-transparent backdrop-blur-0 shadow-none">
                      {sellerProfile?.avatar ? (
                        <img
                          src={sellerProfile.avatar}
                          alt={sellerProfile.username || sellerProfile.name || "host"}
                          className="h-24 w-24 rounded-full object-cover shadow-lg border-2 border-white/20"
                        />
                      ) : (
                        <div className="h-24 w-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-4xl shadow-lg">
                          {(sellerProfile.username || sellerProfile.name || "?")[0].toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="text-xs text-gray-500">Hosted by</div>
                        <div className="text-2xl font-extrabold text-gray-900">
                          {sellerProfile.username || sellerProfile.name || "Anonymous"}
                        </div>
                        {sellerProfile?.about ? (
                          <div className="mt-2 text-sm text-gray-500 font-serif italic tracking-wide">{`"${sellerProfile.about}"`}</div>
                        ) : null}
                      </div>
                    </div>
                    </div>
                  </InfiniteGridBackground>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {!loading && feud && (
        <>
          {/* Game Challenge Section - Cinematic Full-Width Design */}
          <section className="relative w-full min-h-screen bg-neutral-950 overflow-hidden">
            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: false, amount: 0.3 }}
              transition={{ duration: 0.8 }}
              className="relative w-full min-h-screen shadow-2xl isolate group flex items-center justify-center"
            >
            {/* Top Fade Gradient - Fades from transparent (white/aurora) to this dark section */}
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-white/0 to-neutral-950/0 z-20" />

            {/* Full-bleed Video Background */}
            <div className="absolute inset-0 z-0">
              {gamePreviewUrl ? (
                <video
                  src={gamePreviewUrl}
                  className="h-full w-full object-cover transition-transform duration-700"
                  autoPlay
                  muted
                  loop
                  playsInline
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-black" />
              )}
              {/* Cinematic Gradient Overlay - Keeps text readable while showing video */}
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/40 to-neutral-950/80" />
            </div>

            {/* Content Container - Centered */}
            <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-24 sm:px-12 flex flex-col items-center text-center">
              
              {/* Elegant Badge - Glass Effect */}
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-8 flex items-center gap-3 px-4 py-1.5 rounded-full border border-white/20 bg-white/5 backdrop-blur-md shadow-lg"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-white/90">
                  Featured Challenge
                </span>
              </motion.div>

              {/* Title - Clean & Bold */}
              <motion.h2 
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mb-6 max-w-5xl text-5xl sm:text-6xl md:text-8xl font-black tracking-tighter text-white drop-shadow-2xl"
              >
                {game?.title || "Game Title"}
              </motion.h2>

              {/* Description */}
              <motion.p 
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="mb-12 max-w-2xl text-xl sm:text-2xl text-white/80 font-light leading-relaxed drop-shadow-lg"
              >
                {game?.description || "Master the game, beat the clock, and claim your victory in this exclusive event."}
              </motion.p>

              {/* Minimalist Stats Grid - Glass Dividers */}
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mb-16 grid w-full max-w-4xl grid-cols-2 gap-y-10 gap-x-8 sm:grid-cols-4 border-y border-white/10 py-12 bg-white/5 backdrop-blur-sm rounded-3xl"
              >
                {/* Stat 1 */}
                <div className="flex flex-col items-center justify-center space-y-2">
                  <Users className="h-6 w-6 text-emerald-400 stroke-[1.5]" />
                  <span className="text-4xl font-bold text-white tracking-tight drop-shadow-sm">{playersCount}</span>
                  <span className="text-xs uppercase tracking-widest text-white/60 font-medium">Contenders</span>
                </div>

                {/* Stat 2 */}
                <div className="flex flex-col items-center justify-center space-y-2 border-l border-white/10 sm:border-l-0">
                  <Trophy className="h-6 w-6 text-amber-400 stroke-[1.5]" />
                  <span className="text-4xl font-bold text-white tracking-tight drop-shadow-sm">
                    {bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/60 font-medium">Record</span>
                </div>

                {/* Stat 3 */}
                <div className="flex flex-col items-center justify-center space-y-2 sm:border-l border-white/10">
                  <Gamepad2 className="h-6 w-6 text-purple-400 stroke-[1.5]" />
                  <span className="text-4xl font-bold text-white tracking-tight drop-shadow-sm">
                    {game?.levels_count ?? game?.level_count ?? "∞"}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/60 font-medium">Levels</span>
                </div>

                {/* Stat 4 */}
                <div className="flex flex-col items-center justify-center space-y-2 border-l border-white/10">
                  <Timer className="h-6 w-6 text-rose-400 stroke-[1.5]" />
                  <span className="text-4xl font-bold text-white tracking-tight drop-shadow-sm">
                    {game?.avg_duration_minutes ?? game?.average_duration_minutes ?? "--"}m
                  </span>
                  <span className="text-xs uppercase tracking-widest text-white/60 font-medium">Avg Run</span>
                </div>
              </motion.div>

              {/* CTA Actions */}
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="flex flex-col items-center gap-4 w-full max-w-md"
              >
                {gameError ? (
                  <div className="text-sm text-red-300 font-medium bg-red-900/40 border border-red-500/30 px-4 py-2 rounded-lg backdrop-blur-md">
                    Unable to load game details.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col items-center gap-4 w-full">
                      {!userHasAttempt ? (
                        <button
                          onClick={handlePlayNowClick}
                          disabled={!canPlayGame}
                          className={cn(
                            "group relative flex w-full sm:w-auto min-w-[240px] items-center justify-center gap-4 overflow-hidden rounded-full px-10 py-5 transition-all duration-300 shadow-[0_0_40px_rgba(255,255,255,0.1)]",
                            canPlayGame
                              ? "bg-white text-black hover:bg-emerald-50 hover:scale-[1.02]"
                              : "bg-white/10 text-white/40 cursor-not-allowed border border-white/5"
                          )}
                        >
                          {canPlayGame ? (
                            <>
                              <span className="text-base font-black uppercase tracking-widest">Start Attempt</span>
                              <Play className="h-5 w-5 fill-black transition-transform group-hover:translate-x-1" />
                            </>
                          ) : (
                            <>
                              <span className="text-base font-bold uppercase tracking-widest">Locked</span>
                              <Lock className="h-5 w-5" />
                            </>
                          )}
                        </button>
                      ) : (
                        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                          <HoverBorderGradient
                            as="button"
                            type="button"
                            onClick={handleBuyTicket}
                            className="bg-emerald-600 text-white px-6 py-3 text-sm font-bold rounded-[inherit] hover:bg-emerald-500"
                          >
                            Buy entry ticket
                          </HoverBorderGradient>
                          <HoverBorderGradient
                            as="button"
                            type="button"
                            onClick={handleUseRetry}
                            disabled={!(registrationSummary?.retries_available > 0)}
                            containerClassName={cn(!(registrationSummary?.retries_available > 0) && "opacity-60 pointer-events-none")}
                            className="bg-white/10 text-white px-6 py-3 text-sm font-semibold border border-white/10 rounded-[inherit] hover:bg-white/20"
                          >
                            {`Use retry (${registrationSummary?.retries_available ?? 0})`}
                          </HoverBorderGradient>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setInstructionsOpen(true)}
                        className="w-full sm:w-auto min-w-[200px] rounded-full border border-white/20 bg-white/5 px-8 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-white/80 transition hover:bg-white/10"
                      >
                        Game Instructions
                      </button>
                    </div>

                    {!canPlayGame && (
                      <div className="flex items-center gap-2 text-xs font-medium text-emerald-300/80 bg-black/40 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                        <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
                        <span>Registration required to access</span>
                      </div>
                    )}
                  </>
                )}
              </motion.div>
            </div>
            
            {/* Bottom Fade Gradient - Transitions to the dark Registration section */}
            <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-neutral-950 via-neutral-950/80 to-transparent z-20 pointer-events-none" />
          </motion.div>

          {instructionsOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
              onClick={() => setInstructionsOpen(false)}
            >
              <div
                className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-neutral-900/95 p-6 text-left text-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold">Instructions</h3>
                    <p className="mt-1 text-sm text-white/60">{game?.title || "Game"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInstructionsOpen(false)}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest text-white/70 transition hover:bg-white/10"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-4 max-h-[50vh] overflow-y-auto whitespace-pre-line text-sm text-white/80">
                  {game?.instructions || game?.instruction || "No instructions are available for this game yet."}
                </div>
              </div>
            </div>
          )}
          </section>

          {/* Bottom Container - Dark Theme (Registration, Leaderboard, Footer) */}
          <div className="relative w-full bg-neutral-950 text-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-24">
              
              {/* Registration Section */}
              <div ref={registrationSectionRef} className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/5 shadow-[0_0_80px_rgba(16,185,129,0.12)] backdrop-blur-md">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),transparent_55%)]" />
                <div className="relative grid gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1.1fr_1.4fr] lg:gap-12 lg:px-12 lg:py-12">
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-3xl font-bold text-white">
                        {registrationSummary ? "You're Registered!" : "Join the Feud"}
                      </h3>
                      <p className="mt-2 text-sm text-gray-400">
                        {registrationSummary
                          ? "Your entry is confirmed. Review your details below."
                          : "Register now to compete for this amazing prize"}
                      </p>
                    </div>
                    {!registrationSummary && (
                      <div className="inline-flex items-center gap-3 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-200">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        Entry Fee ${Number(feud?.entry_fee_usd || 0).toLocaleString()}
                      </div>
                    )}
                    <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-xs text-white/70">
                      Secure entry • Refund protection • Verified payout
                    </div>
                  </div>

                  <div>
                    {!registrationSummary && playNotice && (
                      <div className="mb-6 rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 text-sm text-orange-200">
                        {playNotice}
                      </div>
                    )}

                    {!registrationSummary && (
                      <>
                        <div className="mb-4">
                          <button
                            type="button"
                            onClick={() => setShowReturningAccess((s) => !s)}
                            className="text-sm text-white/80 underline"
                          >
                            Already registered? Access here
                          </button>
                        </div>
                        {showReturningAccess && (
                          <form onSubmit={handleReturningAccessSubmit} className="mb-4 grid gap-2 md:grid-cols-2" autoComplete="off">
                            {/* reduce browser autofill: hidden dummy fields */}
                            <input type="text" name="__autocomplete_username_hint" autoComplete="username" value="" style={{ display: "none" }} readOnly />
                            <input type="password" name="__autocomplete_password_hint" autoComplete="new-password" value="" style={{ display: "none" }} readOnly />
                            <input
                              type="email"
                              autoComplete="off"
                              placeholder="Email"
                              value={returningEmail}
                              onChange={(e) => setReturningEmail(e.target.value)}
                              className="rounded-md px-3 py-2 bg-white/5 text-white"
                              required
                            />
                            <input
                              type="password"
                              autoComplete="off"
                              placeholder="Password"
                              value={returningPassword}
                              onChange={(e) => setReturningPassword(e.target.value)}
                              className="rounded-md px-3 py-2 bg-white/5 text-white"
                              required
                            />
                            <div className="md:col-span-2 flex items-center gap-2">
                              <button type="submit" disabled={returningLoading} className="rounded-md bg-emerald-600 px-4 py-2 text-sm text-white">
                                {returningLoading ? "Signing in..." : "Access account"}
                              </button>
                              <button type="button" onClick={() => setShowReturningAccess(false)} className="text-sm text-white/60">
                                Cancel
                              </button>
                              {returningError && <div className="text-sm text-red-400">{String(returningError)}</div>}
                            </div>
                          </form>
                        )}

                        <form autoComplete="off" className="grid gap-4 md:grid-cols-2" onSubmit={handleRegistrationSubmit}>
                        {/* Hidden dummy fields to reduce browser autofill of account credentials */}
                        <input type="text" name="__autocomplete_username_hint" autoComplete="username" value="" style={{ display: "none" }} readOnly />
                        <input type="password" name="__autocomplete_password_hint" autoComplete="new-password" value="" style={{ display: "none" }} readOnly />
                        <input
                          name="player_name"
                          ref={(el) => (registrationInputRefs.current.name = el)}
                          autoComplete="off"
                          className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          placeholder="Full name"
                          value={registration.name}
                          onChange={(e) => updateRegistration("name", e.target.value)}
                          required
                        />
                        <input
                          name="player_email"
                          ref={(el) => (registrationInputRefs.current.email = el)}
                          autoComplete="off"
                          className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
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
                          className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all md:col-span-2"
                          placeholder="Address"
                          value={registration.address}
                          onChange={(e) => updateRegistration("address", e.target.value)}
                          required
                        />
                        <div className="flex items-center gap-2 md:col-span-1 w-full">
                          <select
                            name="player_phone_country"
                            value={registration.phone_country}
                            onChange={(e) => updateRegistration("phone_country", e.target.value)}
                            className="w-28 flex-none rounded-md border border-white/10 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all appearance-auto"
                            aria-label="Phone country code"
                          >
                            <option value="+1">United States (+1)</option>
                            <option value="+1-CA">Canada (+1)</option>
                            <option value="+44">United Kingdom (+44)</option>
                            <option value="+33">France (+33)</option>
                            <option value="+49">Germany (+49)</option>
                            <option value="+39">Italy (+39)</option>
                            <option value="+34">Spain (+34)</option>
                            <option value="+31">Netherlands (+31)</option>
                            <option value="+32">Belgium (+32)</option>
                            <option value="+41">Switzerland (+41)</option>
                            <option value="+46">Sweden (+46)</option>
                            <option value="+45">Denmark (+45)</option>
                            <option value="+47">Norway (+47)</option>
                            <option value="+358">Finland (+358)</option>
                            <option value="+351">Portugal (+351)</option>
                            <option value="+48">Poland (+48)</option>
                            <option value="+420">Czech Republic (+420)</option>
                            <option value="+43">Austria (+43)</option>
                            <option value="+36">Hungary (+36)</option>
                            <option value="+40">Romania (+40)</option>
                            <option value="+359">Bulgaria (+359)</option>
                            <option value="+30">Greece (+30)</option>
                            <option value="+7">Russia (+7)</option>
                            <option value="+91">India (+91)</option>
                            <option value="+86">China (+86)</option>
                            <option value="+81">Japan (+81)</option>
                            <option value="+82">South Korea (+82)</option>
                            <option value="+66">Thailand (+66)</option>
                            <option value="+62">Indonesia (+62)</option>
                            <option value="+60">Malaysia (+60)</option>
                            <option value="+65">Singapore (+65)</option>
                            <option value="+852">Hong Kong (+852)</option>
                            <option value="+886">Taiwan (+886)</option>
                            <option value="+64">New Zealand (+64)</option>
                            <option value="+61">Australia (+61)</option>
                            <option value="+54">Argentina (+54)</option>
                            <option value="+55">Brazil (+55)</option>
                            <option value="+52">Mexico (+52)</option>
                            <option value="+56">Chile (+56)</option>
                            <option value="+57">Colombia (+57)</option>
                            <option value="+58">Venezuela (+58)</option>
                            <option value="+51">Peru (+51)</option>
                            <option value="+1-PR">Puerto Rico (+1)</option>
                            <option value="+1-DO">Dominican Republic (+1)</option>
                            <option value="+52">Central America / Mexico (+52)</option>
                            <option value="+234">Nigeria (+234)</option>
                            <option value="+233">Ghana (+233)</option>
                            <option value="+221">Senegal (+221)</option>
                            <option value="+27">South Africa (+27)</option>
                            <option value="+20">Egypt (+20)</option>
                            <option value="+254">Kenya (+254)</option>
                            <option value="+212">Morocco (+212)</option>
                            <option value="+213">Algeria (+213)</option>
                            <option value="+218">Libya (+218)</option>
                            <option value="+216">Tunisia (+216)</option>
                            <option value="+965">Kuwait (+965)</option>
                            <option value="+971">UAE (+971)</option>
                            <option value="+966">Saudi Arabia (+966)</option>
                            <option value="+974">Qatar (+974)</option>
                            <option value="+973">Bahrain (+973)</option>
                            <option value="+968">Oman (+968)</option>
                            <option value="+965">Kuwait (+965)</option>
                            <option value="+380">Ukraine (+380)</option>
                            <option value="+389">North Macedonia (+389)</option>
                            <option value="+48">Poland (+48)</option>
                            <option value="+351">Portugal (+351)</option>
                            <option value="+353">Ireland (+353)</option>
                            <option value="+358">Finland (+358)</option>
                          </select>
                          <input
                            name="player_phone"
                            ref={(el) => (registrationInputRefs.current.phone = el)}
                            autoComplete="off"
                            className="flex-1 min-w-0 rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                            placeholder="Phone number"
                            value={registration.phone}
                            onChange={(e) => updateRegistration("phone", e.target.value)}
                            required
                          />
                        </div>
                        <input
                          name="player_username"
                          ref={(el) => (registrationInputRefs.current.username = el)}
                          autoComplete="off"
                          className="w-full min-w-0 rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all md:col-span-1"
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
                          className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                          placeholder="Password"
                          value={registration.password}
                          onChange={(e) => updateRegistration("password", e.target.value)}
                          required
                        />
                        <div className="md:col-span-2">
                          <label className="inline-flex items-center gap-3 text-sm">
                            <input type="checkbox" checked={hasReferrerCode} onChange={(e) => setHasReferrerCode(e.target.checked)} />
                            <span>Do you have a referral code?</span>
                          </label>
                          {hasReferrerCode && (
                            <input
                              name="player_referral_code"
                              ref={(el) => (registrationInputRefs.current.referral_code = el)}
                              autoComplete="off"
                              className="mt-2 w-full rounded-md border border-white/10 bg-white/5 px-3 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
                              placeholder="Referral code"
                              value={registration.referral_code}
                              onChange={(e) => updateRegistration("referral_code", e.target.value)}
                            />
                          )}
                        </div>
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
                            className="bg-emerald-600 text-white px-6 py-3 text-sm font-bold rounded-[inherit] hover:bg-emerald-500 transition-colors"
                          >
                            {registrationSubmitting ? "Validating..." : "Register and play"}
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
                            className="bg-white/10 text-white px-6 py-3 text-sm font-semibold border border-white/10 rounded-[inherit] hover:bg-white/20 transition-colors"
                          >
                            {registrationSubmitting ? "Applying..." : "Register (test - bypass payment)"}
                          </HoverBorderGradient>
                          {/* "Log in with these details" removed — use summary login button instead */}
                        </div>
                      </form>
                      </>
                    )}

                    {registrationSummary && (
                      <>
                        {registrationError && (
                          <div className="mt-3">
                            <ErrorAlert error={registrationError} />
                          </div>
                        )}
                        <div className="mt-4 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
                          <div className="rounded-lg p-4 space-y-2 bg-white/5 border border-white/5">
                            <div className="text-sm text-gray-500 uppercase tracking-[0.18em]">Details</div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="w-full">
                                  <div className="text-xs text-gray-500">Full name</div>
                                  {editingField === "name" ? (
                                    <div className="flex flex-col gap-2">
                                      <input
                                        ref={editingField === "name" ? editFieldRef : null}
                                        className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                        value={registration.name}
                                        onChange={(e) => updateRegistration("name", e.target.value)}
                                      />
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={handleSaveEditedField}
                                          className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                                        >
                                          Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={handleCancelEdit}
                                          className="rounded-md border border-white/10 px-3 py-1 text-xs font-semibold text-gray-400 hover:bg-white/5"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-sm font-semibold text-white">{registrationSummary?.name || "—"}</div>
                                  )}
                                </div>
                                {editingField !== "name" && (
                                  <button
                                    type="button"
                                    onClick={() => handleEditField("name")}
                                    className="p-1 text-gray-500 hover:text-white rounded-md"
                                  >
                                    <Pencil className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="w-full">
                                  <div className="text-xs text-gray-500">Email</div>
                                  {editingField === "email" ? (
                                    <div className="flex flex-col gap-2">
                                      <input
                                        ref={editingField === "email" ? editFieldRef : null}
                                        className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                        type="email"
                                        value={registration.email}
                                        onChange={(e) => updateRegistration("email", e.target.value)}
                                      />
                                      <div className="flex items-center gap-2">
                                        <button onClick={handleSaveEditedField} className="rounded-md bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">Save</button>
                                        <button onClick={handleCancelEdit} className="rounded-md border border-white/10 px-3 py-1 text-xs font-semibold text-gray-400">Cancel</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-sm font-semibold text-white">{registrationSummary?.email || "—"}</div>
                                  )}
                                </div>
                                {editingField !== "email" && (
                                  <button onClick={() => handleEditField("email")} className="p-1 text-gray-500 hover:text-white">
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-start justify-between gap-2 sm:col-span-2">
                                <div className="w-full">
                                  <div className="text-xs text-gray-500">Address</div>
                                  {editingField === "address" ? (
                                    <div className="flex flex-col gap-2">
                                      <input ref={editingField === "address" ? editFieldRef : null} className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white" value={registration.address} onChange={(e) => updateRegistration("address", e.target.value)} />
                                      <div className="flex items-center gap-2"><button onClick={handleSaveEditedField} className="bg-emerald-600 text-white text-xs px-2 py-1 rounded">Save</button><button onClick={handleCancelEdit} className="text-gray-400 text-xs border border-white/10 px-2 py-1 rounded">Cancel</button></div>
                                    </div>
                                  ) : <div className="text-sm font-semibold text-white">{registrationSummary?.address || "—"}</div>}
                                </div>
                                {editingField !== "address" && <button onClick={() => handleEditField("address")} className="text-gray-500 hover:text-white"><Pencil className="h-4 w-4"/></button>}
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="w-full">
                                  <div className="text-xs text-gray-500">Phone</div>
                                  {editingField === "phone" ? (
                                    <div className="flex flex-col gap-2">
                                      <input ref={editingField === "phone" ? editFieldRef : null} className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white" value={registration.phone} onChange={(e) => updateRegistration("phone", e.target.value)} />
                                      <div className="flex items-center gap-2"><button onClick={handleSaveEditedField} className="bg-emerald-600 text-white text-xs px-2 py-1 rounded">Save</button><button onClick={handleCancelEdit} className="text-gray-400 text-xs border border-white/10 px-2 py-1 rounded">Cancel</button></div>
                                    </div>
                                  ) : <div className="text-sm font-semibold text-white">{registrationSummary?.phone_country ? `${registrationSummary.phone_country} ` : ""}{registrationSummary?.phone || "—"}</div>}
                                </div>
                                {editingField !== "phone" && <button onClick={() => handleEditField("phone")} className="text-gray-500 hover:text-white"><Pencil className="h-4 w-4"/></button>}
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="w-full">
                                  <div className="text-xs text-gray-500">Username</div>
                                  {editingField === "username" ? (
                                    <div className="flex flex-col gap-2">
                                      <input ref={editingField === "username" ? editFieldRef : null} className="w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-white" value={registration.username} onChange={(e) => updateRegistration("username", e.target.value)} />
                                      <div className="flex items-center gap-2"><button onClick={handleSaveEditedField} className="bg-emerald-600 text-white text-xs px-2 py-1 rounded">Save</button><button onClick={handleCancelEdit} className="text-gray-400 text-xs border border-white/10 px-2 py-1 rounded">Cancel</button></div>
                                    </div>
                                  ) : <div className="text-sm font-semibold text-white">{registrationSummary?.username || "—"}</div>}
                                </div>
                                {editingField !== "username" && <button onClick={() => handleEditField("username")} className="text-gray-500 hover:text-white"><Pencil className="h-4 w-4"/></button>}
                              </div>
                            </div>
                            <p className="text-sm text-gray-400 mt-2">
                              You can go ahead and start your attempt in the section above!
                            </p>
                              <div className="mt-4 flex items-center gap-3">
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={handlePlayerLogout}
                                    className="bg-emerald-600 text-white px-6 py-3 text-sm font-bold rounded-md hover:bg-emerald-500"
                                  >
                                    Log out
                                  </button>
                                </div>
                              
                              </div>
                              {showReturningAccess && (
                                <form onSubmit={handleReturningAccessSubmit} className="mt-3 grid gap-2" autoComplete="off">
                                  <input type="text" name="__autocomplete_username_hint" autoComplete="username" value="" style={{ display: "none" }} readOnly />
                                  <input type="password" name="__autocomplete_password_hint" autoComplete="new-password" value="" style={{ display: "none" }} readOnly />
                                  <input
                                    type="email"
                                    autoComplete="off"
                                    placeholder="Email"
                                    value={returningEmail}
                                    onChange={(e) => setReturningEmail(e.target.value)}
                                    className="rounded-md px-3 py-2 bg-white/5 text-white"
                                    required
                                  />
                                  <input
                                    type="password"
                                    autoComplete="off"
                                    placeholder="Password"
                                    value={returningPassword}
                                    onChange={(e) => setReturningPassword(e.target.value)}
                                    className="rounded-md px-3 py-2 bg-white/5 text-white"
                                    required
                                  />
                                  <div className="flex items-center gap-2">
                                    <button type="submit" disabled={returningLoading} className="rounded-md bg-emerald-600 px-4 py-2 text-sm text-white">
                                      {returningLoading ? "Signing in..." : "Access account"}
                                    </button>
                                    <button type="button" onClick={() => setShowReturningAccess(false)} className="text-sm text-white/60">
                                      Cancel
                                    </button>
                                  </div>
                                  {returningError && <div className="text-sm text-red-400">{String(returningError)}</div>}
                                </form>
                              )}
                          </div>
                          <div className="space-y-3">
                            <div className="rounded-lg p-4 shadow-sm bg-white/5 border border-white/5">
                              <div className="text-xs text-gray-500 uppercase tracking-[0.2em]">Your referral code</div>
                              <div className="mt-2 text-xl font-bold text-emerald-400">
                                {registrationSummary?.username || "Not set"}
                              </div>
                              <div className="text-xs text-gray-400 mt-1">
                                Share this code with friends to earn retries.
                              </div>
                            </div>
                            {registrationSummary?.referrer_code_used && (
                              <div className="rounded-lg p-4 shadow-sm bg-white/5 border border-white/5">
                                <div className="text-xs text-gray-500 uppercase tracking-[0.2em]">Referral code used</div>
                                <div className="mt-2 text-lg font-semibold text-white">{registrationSummary.referrer_code_used}</div>
                              </div>
                            )}
                            <div className="rounded-lg p-4 shadow-sm bg-white/5 border border-white/5">
                              <div className="text-xs text-gray-500 uppercase tracking-[0.2em]">Retries available</div>
                              <div className="mt-2 text-3xl font-bold text-white">{registrationSummary?.retries_available ?? 0}</div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                </div>
              </div>
            </div>

              {/* Leaderboard Section */}
              <div className="bg-white/5 rounded-3xl border border-white/10 overflow-hidden backdrop-blur-sm">
                <div className="flex items-center gap-3 text-gray-400 uppercase text-xs tracking-wide px-4 sm:px-6 lg:px-8 pt-6">
                  <span className="text-gray-400">Leaderboard</span>
                  <div className="flex-1 border-t border-white/10" />
                </div>

                <section className="p-4 sm:p-6 lg:p-8">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-white">Top attempts</h3>
                    </div>
                    <div className="text-sm text-gray-500">Showing latest {leaderboard.length} of {playersCount} players</div>
                  </div>
                  {bestEntry && (
                    <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-emerald-400">Live best score</p>
                        <p className="text-lg font-semibold text-white">
                          {bestEntry.username || `User #${bestEntry.user_id}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-emerald-400">Best time</p>
                        <p className="text-2xl font-bold text-white">{formatTimeMs(bestEntry.best_time_ms)}</p>
                      </div>
                    </div>
                  )}
                  {leaderboardLoading && <div className="mt-4"><Loading /></div>}
                  {!leaderboardLoading && (
                    <div className="mt-4">
                      <div className="grid grid-cols-3 px-4 py-3 text-xs font-semibold text-gray-500 border-b border-white/10">
                        <div>Rank</div>
                        <div>Username</div>
                        <div>Score</div>
                      </div>
                      {leaderboard.length === 0 ? (
                        <div className="p-4 text-sm text-gray-400">No attempts yet.</div>
                      ) : (
                        leaderboard.slice(0, 10).map((entry, idx) => (
                          <div key={entry.id || idx} className="grid grid-cols-3 px-4 py-4 text-sm text-gray-200 border-b border-white/5 last:border-b-0 hover:bg-white/5 transition-colors">
                            <div className="font-mono text-gray-500">#{idx + 1}</div>
                            <div className="font-medium">{entry.username || `User #${entry.user_id}`}</div>
                            <div className="font-mono text-emerald-400">{formatTimeMs(entry.best_time_ms)}</div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </section>
              </div>

              <div className="flex justify-center sm:justify-end">
                <HoverBorderGradient
                  as="a"
                  href="/"
                  containerClassName="inline-flex"
                  className="bg-white/10 text-white px-8 py-4 text-sm font-bold rounded-[inherit] hover:bg-white/20"
                >
                  Want to start a Feud?
                </HoverBorderGradient>
              </div>

              <Footer
                logo={<img src="/favicon.ico" alt="Feud" className="h-16 w-auto opacity-80 invert" />}
                brandName="FEUD"
                socialLinks={[]}
                mainLinks={user ? [] : [{ href: "/", label: "Want to start a Feud ?" }]}
                legalLinks={[]}
                copyright={{
                  text: "© 2026 FEUD",
                  license: "All rights reserved",
                }}
                className="text-gray-400"
              />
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
    </div>
  );
}






