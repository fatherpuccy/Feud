import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, Link as RouterLink, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BadgeCheck,
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  Info,
  ListOrdered,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import {
  feudGetByRef,
  feudGetList,
  feudGetTopPlayers,
  feudMarketplaceGetSections,
  gameLibraryList,
} from "../api/feudMarketplaceService";
import resolveImageUrl, { firstVideo, photoUrl } from "../lib/resolveImageUrl";
import CardVideo from "../components/CardVideo";
import { BeanheadAvatar } from "../components/BeanheadAvatar";
import { PlayerAvatar } from "../components/PlayerAvatar";
import HomeAuthModal from "../components/auth/HomeAuthModal";
import { useAuth } from "../hooks/useAuth";
import { useHostPanelBadges } from "../hooks/useHostPanelBadges";
import { ITEM_CATEGORIES } from "../constants/itemCategories";
import { languageDirection, setStoredAppLanguage } from "../lib/appLanguage";
import { useAppLanguage } from "../hooks/useAppLanguage";
import { HOME_TEXT } from "../constants/homeText";
import { localizeCategory, localizeCountry } from "../lib/marketplaceValueLocalization";

// Links that leave the home layout open in a new tab. Home and FEUD pages render
// inside the layout (HomeLayout), so links to them use RouterLink and stay here.
function Link(props) {
  return <RouterLink target="_blank" rel="noopener noreferrer" {...props} />;
}

const feudPath = (slug) => `/feud/${encodeURIComponent(slug)}`;

function openInNewTab(path) {
  window.open(path, "_blank", "noopener,noreferrer");
}

// Opens the login/signup dialog: openAuth("login" | "signup", pathToVisitAfterwards?).
const AuthModalContext = createContext(() => {});

// Text in the visitor's chosen language: { language, t(key, vars) }. Keys a
// language lacks fall back to English.
const fillText = (template, vars) => (vars ? String(template).replace(/\{(\w+)\}/g, (match, name) => (vars[name] ?? match)) : template);
const makeHomeText = (language) => ({
  language,
  t: (key, vars) => fillText(HOME_TEXT[language]?.[key] ?? HOME_TEXT.en[key] ?? key, vars),
});
const HomeTextContext = createContext(makeHomeText("en"));
const useHomeText = () => useContext(HomeTextContext);

// /create needs an account, so logged-out visitors log in through the dialog first
// and are then taken to the create page.
// `to` is accepted (and ignored) so it can stand in for <Link> in nav lists.
function CreateLink({ to, onClick, ...props }) {
  const { isAuthenticated } = useAuth();
  const openAuth = useContext(AuthModalContext);
  if (isAuthenticated) return <Link to="/create" onClick={onClick} {...props} />;
  return (
    <button
      type="button"
      onClick={(e) => { onClick?.(e); openAuth("login", "/create"); }}
      {...props}
    />
  );
}

// Kick-style home (design preview). Layout mirrors kick.com on desktop and
// the Kick app on mobile; the live stream hero becomes the leading FEUD with
// its item photos sliding, and the chat panel becomes its live leaderboard.

const FEATURED_COUNT = 6;
const RECOMMENDED_COUNT = 10;
const TOP_HOSTS_COUNT = 5;
const ROW_LIMIT = 8;
const SLIDE_INTERVAL_MS = 4000;
const LEADERBOARD_POLL_MS = 10000;

// Leaderboard name colors live in THEME_CSS (--k-name-0..7) so each theme keeps them readable.
const USERNAME_COLOR_COUNT = 8;

const txt = (v) => String(v ?? "").trim();
const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const tsMs = (v) => {
  if (v == null || v === "") return null;
  if (typeof v === "number") return v >= 1e12 ? Math.round(v) : Math.round(v * 1000);
  const n = Number(v);
  if (Number.isFinite(n) && n > 0) return tsMs(n);
  const d = new Date(v).getTime();
  return Number.isFinite(d) ? d : null;
};
const compact = (n) => {
  const v = Math.max(0, num(n));
  if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(v);
};
const formatTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "--";
  return `${(n / 1000).toFixed(3)}s`;
};
// What clock() returns once time is up; shown as the translated "Ended".
const ENDED = "ended";
const clock = (endTime, now) => {
  const end = tsMs(endTime);
  if (end == null) return "";
  const t = end - now;
  if (t <= 0) return ENDED;
  const d = Math.floor(t / 86400000);
  const h = Math.floor((t / 3600000) % 24);
  const m = Math.floor((t / 60000) % 60);
  const s = Math.floor((t / 1000) % 60);
  if (d > 0) return `${d}d ${String(h).padStart(2, "0")}h`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
export const colorFor = (seed) => {
  const s = txt(seed);
  let hash = 0;
  for (let i = 0; i < s.length; i += 1) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return `var(--k-name-${Math.abs(hash) % USERNAME_COLOR_COUNT})`;
};

function specVal(specs, keys) {
  for (const s of specs) {
    const label = txt(s?.label || s?.name || s?.key).toLowerCase();
    if (keys.some((k) => label.includes(k))) return txt(s?.value || s?.val || s?.content);
  }
  return "";
}

const mediaImages = (itemMedia) => {
  const list = Array.isArray(itemMedia) ? itemMedia : itemMedia ? [itemMedia] : [];
  return list
    .filter((m) => !String(m?.type || m?.mime || "").startsWith("video/"))
    .map((m) => resolveImageUrl(m))
    .filter(Boolean);
};

export function toFeud(raw) {
  if (!raw || typeof raw !== "object" || raw.id == null) return null;
  const specs = Array.isArray(raw.item_specifics) ? raw.item_specifics : [];
  // Same estimated-value parsing as the marketplace, for the High Value row.
  const valueRaw = txt(raw.estimated_item_value || specVal(specs, ["estimated", "value", "retail", "msrp"]));
  const value = Number(valueRaw.replace(/[^0-9.,-]/g, "").replace(/,/g, ""));
  return {
    id: raw.id,
    slug: raw.slug || raw.id,
    title: txt(raw.title) || "Untitled FEUD",
    image: photoUrl(raw.primary_image, raw.item_media, raw.image),
    // Played in place of the picture when the FEUD has only videos.
    // The sections endpoint sends only primary_image, which may be the video.
    video: firstVideo(raw.item_media) || firstVideo(raw.primary_image),
    game: txt(raw.game_type || raw?.game_library?.title),
    endTime: raw.end_time,
    createdAt: raw.created_at,
    players: Math.max(0, num(raw.players_count ?? raw.participants_count)),
    best: num(raw.best_completion_time, 0) || null,
    seller: txt(raw.seller_name || raw?.seller?.username || raw?.user?.username),
    sellerAvatar: resolveImageUrl(raw.seller_profile_picture || raw?.seller?.profile_picture) || "",
    verified: Boolean(raw.seller_verified),
    category: txt(raw.category || specVal(specs, ["category"])),
    condition: txt(raw.condition || specVal(specs, ["condition"])),
    ships: txt(raw.ships_from_country || specVal(specs, ["ship", "country"])),
    value: Number.isFinite(value) ? value : 0,
    media: mediaImages(raw.item_media),
    winnersCount: raw.winners_count ?? null,
  };
}

const isLive = (feud, now) => {
  const end = tsMs(feud?.endTime);
  return end == null || end > now;
};

const normalizeCategory = (value) => txt(value)
  .toLowerCase()
  .replace(/&/g, " and ")
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const CATEGORY_ALIASES = {
  [normalizeCategory("Electronics")]: ["electronics", "electronic"],
  [normalizeCategory("Gaming")]: ["gaming", "game", "video game"],
  [normalizeCategory("Fashion & Sneakers")]: ["fashion", "sneakers"],
  [normalizeCategory("Luxury")]: ["luxury"],
  [normalizeCategory("Vehicles")]: ["vehicle", "car", "motorcycle", "bike"],
  [normalizeCategory("Home & Living")]: ["home", "living"],
  [normalizeCategory("Tools")]: ["tool"],
  [normalizeCategory("Collectibles")]: ["collectible", "memorabilia", "trading cards"],
};

// Matches the marketplace's /marketplace/section/category-<slug> URLs.
const categorySlug = (category) => txt(category).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const categoryRowId = (category) => `category-${categorySlug(category)}`;

const matchesCategory = (feud, category) => {
  const value = normalizeCategory(feud?.category);
  if (!value) return false;
  const aliases = CATEGORY_ALIASES[normalizeCategory(category)] || [normalizeCategory(category)];
  return aliases.some((alias) => value.includes(alias));
};

// One shared 1s ticker for every countdown on the page.
const nowListeners = new Set();
let nowTimer = null;
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    nowListeners.add(setNow);
    if (!nowTimer) {
      nowTimer = setInterval(() => {
        const t = Date.now();
        nowListeners.forEach((fn) => fn(t));
      }, 1000);
    }
    return () => {
      nowListeners.delete(setNow);
      if (!nowListeners.size) {
        clearInterval(nowTimer);
        nowTimer = null;
      }
    };
  }, []);
  return now;
}

function Countdown({ endTime, className }) {
  const { t } = useHomeText();
  const now = useNow();
  const label = clock(endTime, now);
  if (!label) return null;
  return <span className={className}>{label === ENDED ? t("ended") : label}</span>;
}

const asList = (res) => (Array.isArray(res) ? res : res?.items ?? []);

async function fetchAllFeuds() {
  const perPage = 100;
  const rows = [];
  for (let page = 1; page <= 5; page += 1) {
    const batch = asList(await feudGetList({ page, per_page: perPage }));
    rows.push(...batch);
    if (batch.length < perPage) break;
  }
  return rows;
}

// The full list is the only source for Recommended Hosts, it is a slow request
// (several seconds, ~150 KB), and the API client never retries a timeout. One
// blip used to leave the sidebar on "No hosts yet." for the whole visit, since
// the layout holding it stays mounted. So it gets a few tries with backoff.
async function fetchAllFeudsWithRetry(tries = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await fetchAllFeuds();
    } catch (err) {
      if (attempt >= tries) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1500 * 2 ** (attempt - 1)));
    }
  }
}

// Same rows the sections endpoint returns, built from the raw feud list.
function deriveSections(rawFeuds, gameTitles, country) {
  const now = Date.now();
  const live = rawFeuds
    .filter((raw) => txt(raw?.status).toLowerCase() === "active" && !raw?.is_private && txt(raw?.moderation_status) !== "removed")
    .map((raw) => toFeud({ ...raw, game_type: raw.game_type || gameTitles.get(String(raw.game_id)) || "" }))
    .filter((f) => f && isLive(f, now));
  const endsIn = (f) => (tsMs(f.endTime) ?? Infinity) - now;
  return {
    endingSoon: live.filter((f) => endsIn(f) <= 86400000).sort((a, b) => endsIn(a) - endsIn(b)).slice(0, 20),
    newlyCreated: [...live].sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0)).slice(0, 20),
    mostCompetitive: [...live].sort((a, b) => b.players - a.players).slice(0, 20),
    highValue: [...live].sort((a, b) => b.value - a.value).slice(0, 20),
    shipsFromCountry: country
      ? live.filter((f) => f.ships.toLowerCase().includes(String(country).toLowerCase())).slice(0, 20)
      : [],
    otherLive: live,
  };
}

// Hosts ranked by total players across every FEUD they created, whatever its status.
function deriveTopHosts(rawFeuds, limit) {
  const byHost = new Map();
  rawFeuds.forEach((raw) => {
    if (raw?.user_id == null || txt(raw?.moderation_status) === "removed") return;
    const key = String(raw.user_id);
    const host = byHost.get(key) || {
      id: raw.user_id,
      name: txt(raw.seller_name) || "host",
      avatar: resolveImageUrl(raw.seller_profile_picture) || "",
      players: 0,
      feuds: 0,
    };
    host.players += Math.max(0, num(raw.players_count));
    host.feuds += 1;
    byHost.set(key, host);
  });
  return Array.from(byHost.values())
    .sort((a, b) => b.players - a.players || b.feuds - a.feuds)
    .slice(0, limit);
}

function useHomeData(country) {
  const [state, setState] = useState({ loading: true, error: null, sections: null });
  const [hosts, setHosts] = useState({ loading: true, list: [] });

  useEffect(() => {
    let stop = false;
    let haveServerSections = false;
    setState((s) => ({ ...s, loading: true, error: null }));
    setHosts((h) => ({ ...h, loading: true }));

    const list = (arr) => (Array.isArray(arr) ? arr.map(toFeud).filter(Boolean) : []);
    const fromServer = feudMarketplaceGetSections({ country: country || undefined }).then((res) => {
      haveServerSections = true;
      if (stop) return;
      setState({
        loading: false,
        error: null,
        sections: {
          endingSoon: list(res?.ending_soon),
          newlyCreated: list(res?.newly_created),
          mostCompetitive: list(res?.most_competitive),
          highValue: list(res?.high_value),
          shipsFromCountry: list(res?.ships_from_user_country),
          // Not shown as rows; only widens the pool for the hero, sidebar and categories.
          otherLive: Array.isArray(res?.by_game_type) ? res.by_game_type.flatMap((g) => list(g?.items)) : [],
        },
      });
    });

    // The raw feud list renders first; server sections replace it when they arrive.
    const fromList = Promise.all([fetchAllFeudsWithRetry(), gameLibraryList().catch(() => [])]).then(([rawFeuds, games]) => {
      if (stop) return;
      setHosts({ loading: false, failed: false, list: deriveTopHosts(rawFeuds, TOP_HOSTS_COUNT) });
      if (haveServerSections) return;
      const gameTitles = new Map(asList(games).map((g) => [String(g?.id), txt(g?.title)]));
      setState({ loading: false, error: null, sections: deriveSections(rawFeuds, gameTitles, country) });
    });
    fromList.catch((err) => {
      if (stop) return;
      // Not "no hosts": the list couldn't be loaded. The recovery effect below
      // keeps trying, and the sidebar hides the section until it works.
      console.warn("Recommended hosts: the feud list failed to load", err);
      setHosts({ loading: false, failed: true, list: [] });
    });

    Promise.allSettled([fromServer, fromList]).then((results) => {
      if (stop || results.some((r) => r.status === "fulfilled")) return;
      setState({ loading: false, error: results[0].reason, sections: null });
    });
    return () => { stop = true; };
  }, [country]);

  // After a failed load: try again every 30s while the tab is visible, and
  // straight away when the visitor comes back to the tab or the connection
  // returns, until the hosts arrive.
  useEffect(() => {
    if (!hosts.failed) return undefined;
    let stop = false;
    let busy = false;
    const retry = () => {
      if (stop || busy || document.visibilityState === "hidden") return;
      busy = true;
      fetchAllFeudsWithRetry(2)
        .then((rawFeuds) => {
          if (!stop) setHosts({ loading: false, failed: false, list: deriveTopHosts(rawFeuds, TOP_HOSTS_COUNT) });
        })
        .catch(() => {})
        .finally(() => { busy = false; });
    };
    const intervalId = setInterval(retry, 30000);
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      stop = true;
      clearInterval(intervalId);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [hosts.failed]);

  return { ...state, hosts };
}

function useLeaderboard(slug) {
  const [state, setState] = useState({ slug: null, rows: [], loading: false });

  useEffect(() => {
    if (!slug) return undefined;
    let stop = false;
    setState({ slug, rows: [], loading: true });
    const load = () => feudGetTopPlayers(slug, { limit: 25 })
      .then((res) => { if (!stop) setState({ slug, rows: Array.isArray(res) ? res : [], loading: false }); })
      .catch(() => { if (!stop) setState((s) => ({ ...s, loading: false })); });
    load();
    const id = setInterval(load, LEADERBOARD_POLL_MS);
    return () => { stop = true; clearInterval(id); };
  }, [slug]);

  return state.slug === slug ? state : { rows: [], loading: true };
}

// Full feud record per slug (item_media + winners_count), cached for the session.
function useFeudDetail(slug) {
  const cache = useRef(new Map());
  const [, force] = useState(0);

  useEffect(() => {
    if (!slug || cache.current.has(slug)) return;
    let stop = false;
    cache.current.set(slug, null);
    feudGetByRef(slug)
      .then((feud) => {
        cache.current.set(slug, feud || {});
        if (!stop) force((n) => n + 1);
      })
      .catch(() => {
        cache.current.set(slug, {});
        if (!stop) force((n) => n + 1);
      });
    return () => { stop = true; };
  }, [slug]);

  return slug ? cache.current.get(slug) || null : null;
}

/* ---------- Shared bits ---------- */

// feud-logo.png pads the word with wide white margins; crop to the word and its glow.
function Logo({ className = "" }) {
  return (
    <span className={`relative block aspect-[1070/430] select-none overflow-hidden rounded-md ${className}`}>
      <img
        src="/feud-logo.png"
        alt="FEUD"
        className="absolute max-w-none"
        style={{ width: "143.55%", left: "-20.56%", top: "-62.79%" }}
      />
    </span>
  );
}

const THEME_STORAGE_KEY = "feudHomeTheme";

// Same font as the marketplace and the public FEUD page.
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,700&display=swap');
.feud-home { font-family: 'Poppins', sans-serif; }
.feud-home[data-theme="light"] {
  --k-bg: #ffffff; --k-header: rgba(255,255,255,0.95); --k-surface: #f4f4f5; --k-surface-2: #ededf0;
  --k-elevated: #e6e6ea; --k-elevated-2: #dadade; --k-border: #d4d4d8; --k-fg: #0b0e0f;
  --k-muted: #5f6368; --k-soft: #3f4247; --k-faint: #9ca3af; --k-live-text: #15803d;
  --k-nav: rgba(255,255,255,0.92);
  --k-danger: #b91c1c; --k-warn: #92400e; --k-success: #14532d;
  --k-name-0: #c2410c; --k-name-1: #15803d; --k-name-2: #1d4ed8; --k-name-3: #be185d;
  --k-name-4: #0f766e; --k-name-5: #a16207; --k-name-6: #6d28d9; --k-name-7: #b91c1c;
}
.feud-home[data-theme="dark"] {
  --k-bg: #0b0e0f; --k-header: rgba(11,14,15,0.95); --k-surface: #141517; --k-surface-2: #1d1f22;
  --k-elevated: #24272c; --k-elevated-2: #2a2d31; --k-border: #3a3d42; --k-fg: #ffffff;
  --k-muted: #adb0b4; --k-soft: #d5d7da; --k-faint: #5c6066; --k-live-text: #53fc18;
  --k-nav: rgba(29,31,34,0.9);
  --k-danger: #fc8181; --k-warn: #f6c453; --k-success: #86efac;
  --k-name-0: #ff9f43; --k-name-1: #53fc18; --k-name-2: #7aa2ff; --k-name-3: #ff6b9d;
  --k-name-4: #4fd1c5; --k-name-5: #f6e05e; --k-name-6: #b794f4; --k-name-7: #fc8181;
}
`;

function useHomeTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
    } catch (_) {
      return "light";
    }
  });
  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch (_) { /* storage unavailable */ }
      return next;
    });
  }, []);
  return [theme, toggleTheme];
}

function LiveCount({ count, className = "" }) {
  const { t } = useHomeText();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-sm font-bold text-white backdrop-blur-sm ${className}`}>
      <span className="h-2 w-2 rounded-full bg-[#53fc18]" aria-hidden="true" />
      {compact(count)}
      <span className="sr-only">{t("players")}</span>
    </span>
  );
}

function SellerAvatar({ feud, size = 40, ring = false }) {
  const initial = (feud?.seller || "F").charAt(0).toUpperCase();
  const ringClass = ring ? "ring-2 ring-[#ff5a1f] ring-offset-2 ring-offset-[color:var(--k-bg)]" : "";
  if (feud?.sellerAvatar) {
    return (
      <img
        src={feud.sellerAvatar}
        alt=""
        className={`shrink-0 rounded-full object-cover ${ringClass}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[color:var(--k-elevated)] font-bold text-[color:var(--k-fg)] ${ringClass}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}

function Chip({ children }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-full bg-[color:var(--k-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--k-soft)]">
      {children}
    </span>
  );
}

// Chip for text that sits directly on a photo, so it reads the same in both themes.
function PhotoChip({ children }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-full bg-black/45 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
      {children}
    </span>
  );
}

function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded-lg bg-[color:var(--k-surface-2)] ${className}`} />;
}

function SectionHeading({ title, accent, href, linkLabel }) {
  const { t } = useHomeText();
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-[26px] font-bold leading-tight text-[color:var(--k-fg)] md:text-2xl">
        {accent && <span className="text-[#ff5a1f] md:text-[color:var(--k-fg)]">{accent} </span>}
        {title}
      </h2>
      {href && (
        <Link to={href} className="shrink-0 text-sm font-bold text-[color:var(--k-fg)] transition-colors hover:text-[#ff5a1f]">
          {linkLabel || t("viewAll")}
        </Link>
      )}
    </div>
  );
}

/* ---------- Header ---------- */

// Same rotating words and "Deliver to" country as the marketplace header.
const HEADER_WORD_KEYS = ["wordRegister", "wordCompete", "wordWin"];

// The visitor's country name: null while loading, false if it can't be found.
function useVisitorCountry() {
  const [country, setCountry] = useState(null);
  useEffect(() => {
    let stop = false;
    fetch("https://ipapi.co/json/")
      .then((res) => res.json())
      .then((data) => { if (!stop && data?.country_name) setCountry(data.country_name); })
      .catch(() => { if (!stop) setCountry(false); });
    return () => { stop = true; };
  }, []);
  return country;
}

// Same languages and short labels as the marketplace header's picker.
const LANGUAGE_OPTIONS = [
  { value: "en", label: "EN" },
  { value: "fr", label: "FR" },
  { value: "es", label: "ES" },
  { value: "pt", label: "PT" },
  { value: "de", label: "DE" },
  { value: "it", label: "IT" },
  { value: "zh", label: "ZH" },
  { value: "ja", label: "JP" },
  { value: "ar", label: "AR" },
];

function LanguageSelect() {
  const { language, t } = useHomeText();
  // Storing it broadcasts the change, which updates this picker and every page.
  const choose = (value) => setStoredAppLanguage(value);
  return (
    <div className="relative">
      <Globe className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--k-fg)]" />
      <select
        value={language}
        onChange={(e) => choose(e.target.value)}
        aria-label={t("chooseLanguage")}
        className="h-9 cursor-pointer appearance-none rounded-full bg-[color:var(--k-elevated)] pl-8 pr-8 text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated-2)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f]"
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} className="bg-[color:var(--k-bg)] text-[color:var(--k-fg)]">{option.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--k-fg)]" />
    </div>
  );
}

function UserAvatar({ user, size }) {
  if (user?.profile_picture) {
    return <img src={resolveImageUrl(user.profile_picture)} alt="" className="block shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return <BeanheadAvatar seed={user?.id || user?.username} size={size} />;
}

// Avatar button with a dropdown of shortcuts to every host panel page.
function ProfileMenu({ size, badges }) {
  const { user, logout } = useAuth();
  const { t } = useHomeText();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("touchstart", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("touchstart", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Same pages, order and badges as the host panel sidebar in App.js, minus its
  // Home entry: this menu already lives on the home page.
  const items = [
    { label: t("create"), href: "/create", Icon: Plus },
    { label: t("profile"), href: "/profile", Icon: User },
    { label: t("myPublicPage"), href: `/host/${user?.id}`, Icon: Globe },
    { label: t("settings"), href: "/settings", Icon: Settings, badge: badges.missingSettingsFieldsCount, badgeKey: "badgeSettings" },
    { label: t("winners"), href: "/winners", Icon: Trophy, badge: badges.pendingWinnerOrdersCount, badgeKey: "badgeWinners" },
    { label: t("notifications"), href: "/notifications", Icon: Bell, badge: badges.commentNotificationCount, badgeKey: "badgeNotifications" },
    { label: t("contact"), href: "/contact", Icon: Mail },
    { label: t("disclaimer"), href: "/disclaimer", Icon: Info },
  ];
  const needsAction = items.some((item) => item.badge > 0);
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ");
  const itemClass = "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition-colors hover:bg-[color:var(--k-surface-2)]";

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("accountMenu")}
        style={{ width: size, height: size }}
        className={`relative flex shrink-0 items-center justify-center rounded-full transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff5a1f] focus-visible:ring-offset-2 focus-visible:ring-offset-[color:var(--k-bg)] ${open ? "ring-2 ring-[#ff5a1f] ring-offset-2 ring-offset-[color:var(--k-bg)]" : ""}`}
      >
        <UserAvatar user={user} size={size} />
        {needsAction && (
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--k-bg)] bg-[#ff5a1f]" aria-hidden="true" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={t("account")}
            className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-88px)] w-64 overflow-y-auto rounded-lg border border-[color:var(--k-elevated)] bg-[color:var(--k-bg)] p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.28)] no-scrollbar"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            style={{ transformOrigin: "top right" }}
          >
            <div className="flex items-center gap-3 px-3 pb-3 pt-2">
              <UserAvatar user={user} size={40} />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[color:var(--k-fg)]">{fullName || user?.username || t("hostFallbackName")}</p>
                <p className="truncate text-xs text-[color:var(--k-muted)]">{user?.username ? `@${user.username}` : user?.email}</p>
              </div>
            </div>
            <div className="mx-1.5 mb-1.5 border-t border-[color:var(--k-elevated)]" />

            {items.map(({ label, href, Icon, badge, badgeKey }) => (
              <Link key={href} to={href} role="menuitem" onClick={() => setOpen(false)} className={`${itemClass} text-[color:var(--k-fg)]`}>
                <Icon className="h-[18px] w-[18px] shrink-0 text-[color:var(--k-muted)]" />
                <span className="flex-1 truncate">{label}</span>
                {badge > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff5a1f] px-1.5 text-[11px] font-bold text-black" aria-label={t(badgeKey, { n: badge })}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            ))}

            <div className="mx-1.5 my-1.5 border-t border-[color:var(--k-elevated)]" />
            <button
              type="button"
              role="menuitem"
              onClick={() => { setOpen(false); logout(); }}
              className={`${itemClass} text-[#e5484d]`}
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" />
              <span className="flex-1 text-left">{t("logOut")}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DesktopHeader({ onToggleSidebar, onSearch, theme, onToggleTheme, badges }) {
  const { language, t } = useHomeText();
  const { isAuthenticated } = useAuth();
  const openAuth = useContext(AuthModalContext);
  const [q, setQ] = useState("");
  const visitorCountry = useVisitorCountry();
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setWordIndex((i) => (i + 1) % HEADER_WORD_KEYS.length), 3000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 hidden h-[60px] items-center justify-between gap-4 bg-[color:var(--k-bg)] px-4 md:flex">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={t("toggleNav")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated)]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <RouterLink to="/" aria-label={t("homeAria")}>
          <Logo className="w-[100px]" />
        </RouterLink>
        <div className="hidden flex-col items-start lg:flex">
          <span className="flex items-center gap-1 text-xs text-[color:var(--k-muted)]">
            <MapPin className="h-4 w-4" />
            {t("deliverTo")}
          </span>
          <span className="text-sm font-medium text-[color:var(--k-fg)]">{visitorCountry === false ? t("yourRegion") : visitorCountry ? localizeCountry(visitorCountry, language) : t("loading")}</span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 items-center justify-center gap-3">
        <form
          className="relative w-full max-w-[300px]"
          onSubmit={(e) => { e.preventDefault(); onSearch(q); }}
          role="search"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--k-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search")}
            aria-label={t("searchFeuds")}
            className="h-9 w-full rounded-md border border-[color:var(--k-border)] bg-[color:var(--k-bg)] pl-9 pr-3 text-sm text-[color:var(--k-fg)] placeholder:text-[color:var(--k-muted)] focus:border-[#ff5a1f] focus:outline-none"
          />
        </form>
        <div className="relative hidden h-10 w-[120px] shrink-0 overflow-hidden lg:block" aria-hidden="true">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={wordIndex}
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -15, opacity: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="absolute inset-0 flex items-center justify-start text-[11px] font-medium uppercase tracking-widest text-[color:var(--k-muted)]"
            >
              {t(HEADER_WORD_KEYS[wordIndex])}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <LanguageSelect />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated)]"
        >
          {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        {isAuthenticated ? (
          <>
            <Link
              to="/create"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#ff5a1f] px-3 text-sm font-bold text-black transition-colors hover:bg-[#ff7a45]"
            >
              <Plus className="h-4 w-4" />
              {t("create")}
            </Link>
            <div className="ml-1">
              <ProfileMenu size={36} badges={badges} />
            </div>
          </>
        ) : (
          <>
            <button type="button" onClick={() => openAuth("login")} className="inline-flex h-9 items-center rounded-md px-3 text-sm font-bold text-[color:var(--k-fg)] transition-colors hover:bg-[color:var(--k-elevated)]">
              {t("logIn")}
            </button>
            <button type="button" onClick={() => openAuth("signup")} className="inline-flex h-9 items-center rounded-md bg-[#ff5a1f] px-3 text-sm font-bold text-black transition-colors hover:bg-[#ff7a45]">
              {t("signUp")}
            </button>
          </>
        )}
      </div>
    </header>
  );
}

// True while the visitor is scrolling down the page (past the header's own
// height); false again as soon as they scroll back up or reach the top.
const SCROLL_HIDE_OFFSET = 64;
const SCROLL_DELTA = 6;
function useHiddenOnScrollDown(enabled) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setHidden(false);
      return undefined;
    }
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (y <= SCROLL_HIDE_OFFSET) setHidden(false);
      else if (y - lastY > SCROLL_DELTA) setHidden(true);
      else if (lastY - y > SCROLL_DELTA) setHidden(false);
      else return;
      lastY = y;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [enabled]);
  return hidden;
}

// `fadeOnScroll` (FEUD pages): the header stays pinned but fades out while the
// visitor scrolls down, and comes back as soon as they scroll up.
// `showBack` (FEUD pages): a back button leads the bar, and "Host a FEUD"
// shrinks to its orange + to make room for it.
function MobileHeader({ badges, theme, onToggleTheme, fadeOnScroll = false, showBack = false }) {
  const { t } = useHomeText();
  const navigate = useNavigate();
  // Back through the visitor's own history; a FEUD opened straight from a
  // shared link has nothing behind it, so that goes home instead.
  const goBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate("/");
  };
  const { isAuthenticated } = useAuth();
  const openAuth = useContext(AuthModalContext);
  const faded = useHiddenOnScrollDown(fadeOnScroll);
  return (
    <header
      className={`sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b border-[color:var(--k-surface-2)] bg-[color:var(--k-header)] px-4 backdrop-blur transition-opacity duration-300 md:hidden ${faded ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {showBack && (
          <button
            type="button"
            onClick={goBack}
            aria-label={t("goBack")}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]"
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
          </button>
        )}
        <RouterLink to="/" aria-label={t("homeAria")}>
          <Logo className="w-[100px]" />
        </RouterLink>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]"
        >
          {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>
        {showBack ? (
          <CreateLink
            aria-label={t("hostAFeud")}
            title={t("hostAFeud")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#ff5a1f] text-black"
          >
            <Plus className="h-5 w-5" strokeWidth={3} />
          </CreateLink>
        ) : (
          <CreateLink className="inline-flex h-10 items-center gap-2 rounded-full bg-[color:var(--k-elevated)] pl-1.5 pr-3.5 text-sm font-semibold text-[color:var(--k-fg)]">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#ff5a1f] text-black">
              <Plus className="h-4 w-4" strokeWidth={3} />
            </span>
            {t("hostAFeud")}
          </CreateLink>
        )}
        {isAuthenticated ? (
          <ProfileMenu size={40} badges={badges} />
        ) : (
          <button
            type="button"
            onClick={() => openAuth("login")}
            aria-label={t("logInAria")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]"
          >
            <User className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>
    </header>
  );
}

/* ---------- Sidebar ---------- */

function SidebarContent({ collapsed, recommended, loading, hosts, hostsLoading, hostsFailed, onNavigate }) {
  const { language, t } = useHomeText();
  const { pathname } = useLocation();
  const navItems = [
    { label: t("home"), href: "/", Icon: Home },
    { label: t("create"), href: "/create", Icon: Plus },
    { label: t("about"), href: "/about", Icon: Info },
  ];
  return (
    <nav className="flex h-full flex-col overflow-y-auto px-2 py-2 no-scrollbar" aria-label={t("mainNav")}>
      <div className="space-y-1">
        {navItems.map(({ label, href, Icon }) => {
          const active = pathname === href || (href === "/" && pathname === "/home");
          const NavLink = href === "/create" ? CreateLink : href === "/" ? RouterLink : Link;
          return (
            <NavLink
              key={href}
              to={href}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={`flex h-12 w-full items-center gap-3 rounded-md px-3 text-[17px] font-bold text-[color:var(--k-fg)] transition-colors ${active ? "bg-[color:var(--k-elevated)]" : "hover:bg-[color:var(--k-surface-2)]"} ${collapsed ? "justify-center px-0" : ""}`}
            >
              <Icon className="h-5 w-5 shrink-0" fill={active && Icon === Home ? "currentColor" : "none"} />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          );
        })}
      </div>

      <div className="mx-2 my-3 border-t border-[color:var(--k-elevated)]" />

      {!collapsed && <h3 className="px-2 pb-2 pt-1 text-[17px] font-bold text-[color:var(--k-fg)]">{t("recommendedFeuds")}</h3>}
      <ul className="space-y-0.5">
        {loading && Array.from({ length: 6 }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            {!collapsed && <Skeleton className="h-8 flex-1" />}
          </li>
        ))}
        {!loading && recommended.map((feud) => {
          const href = feudPath(feud.slug);
          const current = pathname === href;
          return (
          <li key={feud.id}>
            <RouterLink
              to={href}
              onClick={onNavigate}
              title={collapsed ? feud.title : undefined}
              aria-current={current ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors ${current ? "bg-[color:var(--k-elevated)]" : "hover:bg-[color:var(--k-surface-2)]"} ${collapsed ? "justify-center" : ""}`}
            >
              {feud.image ? (
                <img src={feud.image} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
              ) : (
                <SellerAvatar feud={feud} size={32} />
              )}
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold leading-tight text-[color:var(--k-fg)]">{feud.title}</span>
                    <span className="block truncate text-sm leading-tight text-[color:var(--k-muted)]">{feud.game || localizeCategory(feud.category, language) || t("skillGame")}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[color:var(--k-fg)]">
                    <span className="h-2 w-2 rounded-full bg-[#53fc18]" aria-hidden="true" />
                    {compact(feud.players)}
                  </span>
                </>
              )}
            </RouterLink>
          </li>
          );
        })}
        {!loading && !recommended.length && !collapsed && (
          <li className="px-2 py-2 text-sm text-[color:var(--k-muted)]">{t("noLiveFeuds")}</li>
        )}
      </ul>

      {/* Hidden, rather than claiming "No hosts yet.", while the list can't be
          loaded: it retries in the background and the section comes back. */}
      {!hostsFailed && (
      <>
      <div className="mx-2 my-3 border-t border-[color:var(--k-elevated)]" />

      {!collapsed && <h3 className="px-2 pb-2 pt-1 text-[17px] font-bold text-[color:var(--k-fg)]">{t("recommendedHosts")}</h3>}
      <ul className="space-y-0.5">
        {hostsLoading && Array.from({ length: TOP_HOSTS_COUNT }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 px-2 py-2">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            {!collapsed && <Skeleton className="h-8 flex-1" />}
          </li>
        ))}
        {!hostsLoading && hosts.map((host) => (
          <li key={host.id}>
            <Link
              to={`/host/${encodeURIComponent(host.id)}`}
              onClick={onNavigate}
              title={collapsed ? host.name : undefined}
              className={`flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors hover:bg-[color:var(--k-surface-2)] ${collapsed ? "justify-center" : ""}`}
            >
              <SellerAvatar feud={{ seller: host.name, sellerAvatar: host.avatar }} size={32} />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 text-[15px] font-bold leading-tight text-[color:var(--k-fg)]">
                      <span className="truncate">{host.name}</span>
                      <BadgeCheck className="h-4 w-4 shrink-0 text-[#3b82f6]" aria-label={t("verifiedHost")} />
                    </span>
                    <span className="block truncate text-sm leading-tight text-[color:var(--k-muted)]">
                      {t(host.feuds === 1 ? "feudCountOne" : "feudCountMany", { n: host.feuds })}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-[color:var(--k-fg)]" title={t("totalPlayers")}>
                    <Users className="h-3.5 w-3.5 text-[color:var(--k-muted)]" aria-hidden="true" />
                    {compact(host.players)}
                    <span className="sr-only">{t("players")}</span>
                  </span>
                </>
              )}
            </Link>
          </li>
        ))}
        {!hostsLoading && !hosts.length && !collapsed && (
          <li className="px-2 py-2 text-sm text-[color:var(--k-muted)]">{t("noHosts")}</li>
        )}
      </ul>
      </>
      )}
    </nav>
  );
}

/* ---------- Featured hero ---------- */

function FeaturedHero({ feuds, activeIndex, onSelect, detail }) {
  const { language, t } = useHomeText();
  const reduceMotion = useReducedMotion();
  const feud = feuds[activeIndex];
  const [paused, setPaused] = useState(false);
  const [slide, setSlide] = useState(0);

  const images = useMemo(() => {
    if (feud?.media?.length) return feud.media;
    const fromDetail = mediaImages(detail?.item_media);
    if (fromDetail.length) return fromDetail;
    return feud?.image ? [feud.image] : [];
  }, [detail, feud]);

  useEffect(() => { setSlide(0); }, [feud?.id]);

  useEffect(() => {
    if (paused || reduceMotion || images.length < 2) return undefined;
    const id = setInterval(() => setSlide((s) => (s + 1) % images.length), SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, reduceMotion, images.length]);

  if (!feud) return null;
  const go = (delta) => onSelect((activeIndex + delta + feuds.length) % feuds.length);
  const current = images[slide % Math.max(1, images.length)];
  // A FEUD with only videos plays its first one instead.
  const heroVideo = feud.video || firstVideo(detail?.item_media);

  return (
    <section className="relative aspect-video w-full overflow-hidden rounded-lg bg-[color:var(--k-surface)]" aria-roledescription="carousel" aria-label={t("featuredAria")}>
      <AnimatePresence initial={false}>
        {current ? (
          <motion.div
            key={`${feud.id}-${slide}`}
            className="absolute inset-0"
            initial={reduceMotion ? { opacity: 0 } : { x: "100%" }}
            animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { x: "-100%" }}
            transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
          >
            <img src={current} alt={feud.title} className="h-full w-full object-cover" />
          </motion.div>
        ) : heroVideo ? (
          <CardVideo key={feud.id} url={heroVideo.url} type={heroVideo.type} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold uppercase tracking-widest text-[color:var(--k-faint)]">{t("noImage")}</div>
        )}
      </AnimatePresence>

      {/* Darkens the bottom so the title and controls read straight off the photo. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 via-45% to-black/20" />

      <div className="absolute left-4 top-4 flex items-center gap-2">
        <LiveCount count={feud.players} />
        {images.length > 1 && (
          <span className="rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
            {(slide % images.length) + 1}/{images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t("playSlideshow") : t("pauseSlideshow")}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-md bg-black/60 text-white transition-colors hover:bg-black/80"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      )}

      <div className="absolute inset-x-0 bottom-0 p-5 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.6)]">
        <div className="flex items-start gap-4">
          <SellerAvatar feud={feud} size={56} ring />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold text-white">{feud.title}</h2>
                <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-white/85">
                  <span className="inline-flex items-center gap-1 truncate">
                    @{feud.seller || t("hostFallback")}
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[#60a5fa]" aria-label={t("verifiedHost")} />
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Timer className="h-3.5 w-3.5" />
                    <Countdown endTime={feud.endTime} className="font-mono" />
                  </span>
                </p>
              </div>
              <RouterLink
                to={feudPath(feud.slug)}
                className="inline-flex h-10 shrink-0 items-center rounded-md bg-[#ff5a1f] px-4 text-sm font-bold text-black transition-colors hover:bg-[#ff7a45]"
              >
                {t("playNow")}
              </RouterLink>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap gap-2 [text-shadow:none]">
                {feud.game && <PhotoChip>{feud.game}</PhotoChip>}
                {feud.category && <PhotoChip>{localizeCategory(feud.category, language)}</PhotoChip>}
              </div>
              {feuds.length > 1 && (
                <div className="flex shrink-0 items-center gap-3">
                  <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label={t("chooseFeatured")}>
                    {feuds.map((f, i) => (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={i === activeIndex}
                        aria-label={t("featuredN", { n: i + 1, title: f.title })}
                        onClick={() => onSelect(i)}
                        className={`h-2 rounded-full transition-all ${i === activeIndex ? "w-12 bg-white" : "w-2 bg-white/40 hover:bg-white/70"}`}
                      />
                    ))}
                  </div>
                  <button type="button" onClick={() => go(-1)} aria-label={t("prevFeatured")} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-white/15">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label={t("nextFeatured")} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white hover:bg-white/15">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Leaderboard (chat panel) ---------- */

export const RANK_BADGE = {
  1: "bg-[#f5c542] text-black",
  2: "bg-[#c9ced6] text-black",
  3: "bg-[#cd7f32] text-black",
};

function LiveLeaderboard({ feud, detail }) {
  const { t } = useHomeText();
  const { rows, loading } = useLeaderboard(feud?.slug);
  const winnersCount = Math.max(1, num(feud?.winnersCount ?? detail?.winners_count, 1));
  const leader = rows[0];

  return (
    <aside className="relative hidden min-h-0 lg:block" aria-label={t("liveLeaderboard")}>
      <div className="absolute inset-0 flex flex-col rounded-lg border border-[color:var(--k-elevated)] bg-[color:var(--k-bg)] p-3">
        <div className="flex items-center justify-between rounded-md border border-[color:var(--k-elevated)] bg-[color:var(--k-surface)] px-3 py-2.5">
          <span className="flex items-center gap-2 text-lg font-bold text-[color:var(--k-fg)]">
            <ListOrdered className="h-5 w-5" />
            {t("leaderboard")}
          </span>
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[color:var(--k-live-text)]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#53fc18]" aria-hidden="true" />
            {t("live")}
          </span>
        </div>

        <ol className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 no-scrollbar" aria-live="polite">
          {loading && !rows.length && Array.from({ length: 8 }).map((_, i) => (
            <li key={i}><Skeleton className="h-6" /></li>
          ))}
          {!loading && !rows.length && (
            <li className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-[color:var(--k-muted)]">
              <Trophy className="h-8 w-8 text-[color:var(--k-border)]" />
              {t("noTimes")}
            </li>
          )}
          {rows.map((entry, idx) => {
            const rank = idx + 1;
            const name = entry.username || entry.full_name || t("anonymous");
            const prev = entry.prev_rank ?? null;
            const delta = prev != null ? prev - rank : 0;
            return (
              <li key={entry.id || idx} className="flex items-center gap-2 rounded px-1 py-1 text-[15px] leading-snug hover:bg-[color:var(--k-surface)]">
                <span className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded px-1 text-[11px] font-black ${RANK_BADGE[rank] || "bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]"}`}>
                  {rank}
                </span>
                {rank <= winnersCount && <Trophy className="h-3.5 w-3.5 shrink-0 text-[#f5c542]" aria-label={t("winningPosition")} />}
                <PlayerAvatar picture={entry.profile_picture} seed={entry.id || name} size={20} />
                <span className="min-w-0 truncate font-bold" style={{ color: colorFor(name) }}>{name}:</span>
                <span className="ml-auto shrink-0 font-mono text-sm font-semibold text-[color:var(--k-fg)]">{formatTimeMs(entry.best_time_ms ?? entry.score_time_ms)}</span>
                {delta > 0 && <span className="shrink-0 text-[11px] font-bold text-[color:var(--k-live-text)]">{"\u25B2"}{delta}</span>}
                {delta < 0 && <span className="shrink-0 text-[11px] font-bold text-[#fc8181]">{"\u25BC"}{Math.abs(delta)}</span>}
              </li>
            );
          })}
        </ol>

        <RouterLink
          to={feud ? feudPath(feud.slug) : "/marketplace"}
          className="mt-2 flex items-center justify-between gap-2 rounded-md border border-[color:var(--k-border)] bg-[color:var(--k-surface)] px-3 py-2.5 text-sm text-[color:var(--k-muted)] transition-colors hover:border-[#ff5a1f]"
        >
          <span className="truncate">
            {leader ? (() => {
              const [before, after] = t("beatToTake").split("{time}");
              return <>{before}<span className="font-mono font-bold text-[color:var(--k-fg)]">{formatTimeMs(leader.best_time_ms ?? leader.score_time_ms)}</span>{after}</>;
            })() : t("setFirstTime")}
          </span>
          <span className="inline-flex h-8 shrink-0 items-center rounded bg-[#ff5a1f] px-3 text-xs font-bold text-black">{t("play")}</span>
        </RouterLink>
      </div>
    </aside>
  );
}

/* ---------- Categories ---------- */

// Scrolls down to the category's FEUD row on this page; empty categories have no row.
function CategoryCard({ category }) {
  const { language, t } = useHomeText();
  const categoryName = localizeCategory(category.name, language);
  const liveLabel = t(category.count === 1 ? "liveFeudsOne" : "liveFeudsMany", { n: category.count });
  const reduceMotion = useReducedMotion();
  const rowId = categoryRowId(category.name);
  const empty = category.count === 0;
  const jump = () => {
    document.getElementById(rowId)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };
  return (
    <button
      type="button"
      onClick={jump}
      disabled={empty}
      aria-controls={empty ? undefined : rowId}
      aria-label={`${categoryName}: ${liveLabel}${empty ? "" : `, ${t("jumpToSection")}`}`}
      className="group block w-full text-left disabled:cursor-default"
    >
      <div className={`relative aspect-[3/4] overflow-hidden rounded-lg bg-gradient-to-br from-[color:var(--k-elevated-2)] to-[color:var(--k-surface)] transition-transform duration-200 ${empty ? "" : "group-hover:-translate-y-1"}`}>
        {category.cover && <img src={category.cover} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <LiveCount count={category.players} className="absolute left-2 top-2 text-[13px]" />
        <span className="absolute inset-x-2 bottom-2 text-center text-[11px] font-black uppercase leading-[1.05] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] [overflow-wrap:anywhere] sm:text-xs">
          {categoryName}
        </span>
      </div>
      <p className="mt-2 truncate text-sm font-bold text-[color:var(--k-fg)]">{categoryName}</p>
      <p className="truncate text-xs text-[color:var(--k-muted)]">{liveLabel}</p>
    </button>
  );
}

function CategoriesRow({ categories, loading }) {
  const { t } = useHomeText();
  return (
    <section>
      <SectionHeading title={t("categoriesTitle")} accent={t("categoriesAccent")} href="/marketplace" />
      <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:grid md:grid-cols-6 md:gap-4 md:overflow-visible md:px-0 xl:grid-cols-8">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="w-[30%] shrink-0 snap-start md:w-auto">
              <Skeleton className="aspect-[3/4]" />
            </div>
          ))
          : categories.map((c, i) => (
            <div key={c.name} className={`w-[30%] shrink-0 snap-start md:w-auto ${i >= 6 ? "md:hidden xl:block" : ""}`}>
              <CategoryCard category={c} />
            </div>
          ))}
      </div>
    </section>
  );
}

/* ---------- FEUD rows ---------- */

export function FeudCard({ feud }) {
  const { language, t } = useHomeText();
  return (
    <RouterLink to={feudPath(feud.slug)} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-[color:var(--k-surface)] transition-transform duration-200 group-hover:-translate-y-1 group-hover:shadow-[-6px_6px_0_#ff5a1f]">
        {feud.image ? (
          <img src={feud.image} alt="" className="h-full w-full object-cover" />
        ) : feud.video ? (
          <CardVideo url={feud.video.url} type={feud.video.type} />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-widest text-[color:var(--k-faint)]">{t("noImage")}</div>
        )}
        <span className="absolute left-2 top-2 rounded bg-[#53fc18] px-1.5 py-0.5 text-xs font-black uppercase text-black">{t("live")}</span>
        <span className="absolute bottom-2 left-2 rounded bg-black/70 px-1.5 py-0.5 text-xs font-semibold text-white">
          {t(feud.players === 1 ? "playerOne" : "playerMany", { n: compact(feud.players) })}
        </span>
        <Countdown endTime={feud.endTime} className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-white" />
      </div>
      <div className="mt-2.5 flex gap-2.5">
        <SellerAvatar feud={feud} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-bold text-[color:var(--k-fg)]">{feud.title}</h3>
          <p className="flex items-center gap-1 truncate text-sm text-[color:var(--k-muted)]">
            {feud.seller || t("hostFallback")}
            <BadgeCheck className="h-4 w-4 shrink-0 text-[#3b82f6]" aria-label={t("verifiedHost")} />
          </p>
          {feud.game && <p className="truncate text-sm text-[color:var(--k-muted)]">{feud.game}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {feud.category && <Chip>{localizeCategory(feud.category, language)}</Chip>}
            {feud.best && <Chip>{t("best", { time: formatTimeMs(feud.best) })}</Chip>}
          </div>
        </div>
      </div>
    </RouterLink>
  );
}

function FeudRow({ id, title, accent, href, items }) {
  if (!items?.length) return null;
  return (
    // scroll-mt keeps the heading clear of the fixed/sticky header when jumped to.
    <section id={id} className="scroll-mt-20">

      <SectionHeading title={title} accent={accent} href={href} />
      <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-6 md:overflow-visible md:px-0 lg:grid-cols-3 2xl:grid-cols-4">
        {items.slice(0, ROW_LIMIT).map((feud) => (
          <div key={feud.id} className="w-[80%] shrink-0 snap-start md:w-auto">
            <FeudCard feud={feud} />
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Mobile featured ---------- */

function MobileFeaturedCard({ feud }) {
  const { t } = useHomeText();
  return (
    <RouterLink to={feudPath(feud.slug)} className="block">
      <article className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[color:var(--k-surface)]">
        {feud.image ? (
          <img src={feud.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : feud.video ? (
          <CardVideo url={feud.video.url} type={feud.video.type} />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <LiveCount count={feud.players} className="absolute left-3 top-3 text-base" />
        {feud.best && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 font-mono text-xs font-bold text-[#f5c542]">
            <Trophy className="h-3.5 w-3.5" />
            {formatTimeMs(feud.best)}
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4">
          <SellerAvatar feud={feud} size={52} />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-lg font-bold text-white">{feud.seller || t("hostFallback")}</span>
              <BadgeCheck className="-ml-1 h-[18px] w-[18px] shrink-0 text-[#60a5fa]" aria-label={t("verifiedHost")} />
              {feud.game && <Chip>{feud.game}</Chip>}
            </div>
            <p className="truncate text-[15px] text-white/75">{feud.title}</p>
          </div>
        </div>
      </article>
    </RouterLink>
  );
}

function MobileFeatured({ feuds, loading }) {
  const { t } = useHomeText();
  return (
    <section className="md:hidden">
      <SectionHeading title={t("featuredTitle")} accent={t("featuredAccent")} />
      <div className="-mx-4 flex snap-x scroll-px-4 snap-mandatory gap-3 overflow-x-auto px-4 no-scrollbar">
        {loading
          ? <Skeleton className="aspect-[4/3] w-[88%] shrink-0 rounded-2xl" />
          : feuds.map((feud) => (
            <div key={feud.id} className="w-[88%] shrink-0 snap-start">
              <MobileFeaturedCard feud={feud} />
            </div>
          ))}
      </div>
    </section>
  );
}

function MobileBottomNav({ onSearch }) {
  const { t } = useHomeText();
  const { pathname } = useLocation();
  const homeActive = pathname === "/" || pathname === "/home";
  return (
    <nav className="fixed inset-x-4 bottom-4 z-40 md:hidden" aria-label={t("primaryNav")}>
      <div className="flex h-16 items-center justify-around rounded-full border border-[color:var(--k-border)] bg-[color:var(--k-nav)] px-2 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-xl">
        <RouterLink to="/" aria-label={t("home")} className={`inline-flex h-12 w-12 items-center justify-center ${homeActive ? "text-[#ff5a1f]" : "text-[color:var(--k-fg)]"}`}>
          <Home className="h-6 w-6" fill={homeActive ? "currentColor" : "none"} />
        </RouterLink>
        <CreateLink aria-label={t("createFeudAria")} className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--k-elevated-2)] text-[color:var(--k-fg)]">
          <Plus className="h-6 w-6" />
        </CreateLink>
        <Link to="/about" aria-label={t("about")} className="inline-flex h-12 w-12 items-center justify-center text-[color:var(--k-fg)]">
          <Info className="h-6 w-6" />
        </Link>
        <button type="button" onClick={onSearch} aria-label={t("search")} className="inline-flex h-12 w-12 items-center justify-center text-[color:var(--k-fg)]">
          <Search className="h-6 w-6" />
        </button>
      </div>
    </nav>
  );
}

function MobileSearchSheet({ open, onClose, onSearch }) {
  const { t } = useHomeText();
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 bg-[color:var(--k-bg)] p-4 md:hidden"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.2 }}
        >
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); onSearch(q); }} role="search">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--k-muted)]" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("searchFeuds")}
                aria-label={t("searchFeuds")}
                className="h-11 w-full rounded-full border border-[color:var(--k-border)] bg-[color:var(--k-surface)] pl-9 pr-3 text-base text-[color:var(--k-fg)] placeholder:text-[color:var(--k-muted)] focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
            <button type="button" onClick={onClose} aria-label={t("closeSearch")} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]">
              <X className="h-5 w-5" />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Page ---------- */

// Shell shared by the home page and every FEUD page (see the routes in App.js):
// header, left menu, theme and login dialog. It stays mounted while visitors
// move between those pages, so the sidebar data only loads once.
export function HomeLayout() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { loading, error, sections, hosts } = useHomeData(user?.country_of_residence);
  const badges = useHostPanelBadges(user, authLoading);
  // { view: "login" | "signup", redirect: path to open after auth, or null }
  const [authModal, setAuthModal] = useState(null);
  const openAuth = useCallback((view = "login", redirect = null) => setAuthModal({ view, redirect }), []);
  const closeAuth = useCallback(() => setAuthModal(null), []);
  const handleAuthenticated = useCallback(() => {
    const redirect = authModal?.redirect;
    setAuthModal(null);
    if (redirect) navigate(redirect);
  }, [authModal, navigate]);
  const [theme, toggleTheme] = useHomeTheme();
  // The left menu starts collapsed on FEUD pages so the FEUD gets the room, and
  // expanded on the home page. Visitors can still toggle it from the header; that
  // choice holds while they move between FEUDs and resets when they switch areas.
  const { pathname } = useLocation();
  const isFeudPage = pathname.startsWith("/feud/");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(isFeudPage);
  const [sidebarArea, setSidebarArea] = useState(isFeudPage);
  if (sidebarArea !== isFeudPage) {
    setSidebarArea(isFeudPage);
    setSidebarCollapsed(isFeudPage);
  }
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const language = useAppLanguage("en");
  const homeText = useMemo(() => makeHomeText(language), [language]);

  // Every live FEUD from the sections, de-duplicated in the marketplace's section order.
  const liveInSectionOrder = useMemo(() => {
    if (!sections) return [];
    const now = Date.now();
    const byId = new Map();
    [sections.endingSoon, sections.newlyCreated, sections.mostCompetitive, sections.highValue, sections.shipsFromCountry, sections.otherLive]
      .flat()
      .forEach((f) => { if (f && !byId.has(f.id) && isLive(f, now)) byId.set(f.id, f); });
    return Array.from(byId.values());
  }, [sections]);
  const allLive = useMemo(() => [...liveInSectionOrder].sort((a, b) => b.players - a.players), [liveInSectionOrder]);
  const recommended = useMemo(() => allLive.slice(0, RECOMMENDED_COUNT), [allLive]);

  const outletContext = useMemo(
    () => ({ loading, error, sections, liveInSectionOrder, allLive }),
    [loading, error, sections, liveInSectionOrder, allLive],
  );

  const runSearch = useCallback((q) => {
    const query = txt(q);
    setSearchOpen(false);
    openInNewTab(query ? `/marketplace?q=${encodeURIComponent(query)}` : "/marketplace");
  }, []);

  const toggleSidebar = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) setSidebarCollapsed((c) => !c);
    else setDrawerOpen(true);
  };

  return (
    <HomeTextContext.Provider value={homeText}>
    <AuthModalContext.Provider value={openAuth}>
    <div
      className="feud-home min-h-screen bg-[color:var(--k-bg)] text-[color:var(--k-fg)]"
      data-theme={theme}
      dir={languageDirection(language)}
      lang={language}
    >
      <style>{THEME_CSS}</style>
      <DesktopHeader onToggleSidebar={toggleSidebar} onSearch={runSearch} theme={theme} onToggleTheme={toggleTheme} badges={badges} />
      <MobileHeader badges={badges} theme={theme} onToggleTheme={toggleTheme} fadeOnScroll={isFeudPage} showBack={isFeudPage} />

      <div className="flex md:pt-[60px]">
        <aside
          className={`sticky top-[60px] hidden h-[calc(100vh-60px)] shrink-0 bg-[color:var(--k-bg)] transition-[width] duration-200 lg:block ${sidebarCollapsed ? "w-[72px]" : "w-[260px]"}`}
        >
          <SidebarContent
            collapsed={sidebarCollapsed}
            recommended={recommended}
            loading={loading}
            hosts={hosts.list}
            hostsLoading={hosts.loading}
            hostsFailed={Boolean(hosts.failed)}
          />
        </aside>

        <div className="min-w-0 flex-1">
          {/* The page chunk loads here, so the header and menu stay up meanwhile. */}
          <Suspense fallback={<div className="px-4 pt-4 md:px-6 lg:pl-3 lg:pr-6"><Skeleton className="h-[70vh] w-full" /></div>}>
            <Outlet context={outletContext} />
          </Suspense>
        </div>
      </div>

      {/* Drawer for the sidebar below lg */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="backdrop"
              className="fixed inset-0 z-50 bg-black/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.div
              key="drawer"
              className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col bg-[color:var(--k-bg)] pt-3 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
            >
              <div className="flex items-center justify-between px-4 pb-2">
                <Logo className="w-[90px]" />
                <button type="button" onClick={() => setDrawerOpen(false)} aria-label={homeText.t("closeNav")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[color:var(--k-fg)] hover:bg-[color:var(--k-elevated)]">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1">
                <SidebarContent
                  collapsed={false}
                  recommended={recommended}
                  loading={loading}
                  hosts={hosts.list}
                  hostsLoading={hosts.loading}
                  hostsFailed={Boolean(hosts.failed)}
                  onNavigate={() => setDrawerOpen(false)}
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Home page only; FEUD pages keep the bottom of the screen for the FEUD itself. */}
      {!isFeudPage && <MobileBottomNav onSearch={() => setSearchOpen(true)} />}
      <MobileSearchSheet open={searchOpen} onClose={() => setSearchOpen(false)} onSearch={runSearch} />

      <AnimatePresence>
        {authModal && (
          <HomeAuthModal
            key="auth"
            initialView={authModal.view}
            theme={theme}
            logo={<Logo className="w-[90px]" />}
            onClose={closeAuth}
            onAuthenticated={handleAuthenticated}
          />
        )}
      </AnimatePresence>
    </div>
    </AuthModalContext.Provider>
    </HomeTextContext.Provider>
  );
}

export default function FeudHome() {
  const { loading, error, sections, liveInSectionOrder, allLive } = useOutletContext();
  const { language, t } = useHomeText();
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    const prev = document.title;
    document.title = t("pageTitle");
    return () => { document.title = prev; };
  }, [t]);

  const featured = useMemo(() => allLive.slice(0, FEATURED_COUNT), [allLive]);

  const categories = useMemo(() => ITEM_CATEGORIES
    .map((name) => {
      const items = allLive.filter((f) => matchesCategory(f, name));
      return {
        name,
        count: items.length,
        players: items.reduce((sum, f) => sum + f.players, 0),
        cover: items.find((f) => f.image)?.image || "",
      };
    })
    .sort((a, b) => b.players - a.players || b.count - a.count), [allLive]);

  const activeFeatured = featured[Math.min(featuredIndex, Math.max(0, featured.length - 1))];
  // Server sections only carry the first photo; the raw list already has every photo.
  const needsDetail = activeFeatured && (!activeFeatured.media.length || activeFeatured.winnersCount == null);
  const activeDetail = useFeudDetail(needsDetail ? activeFeatured.slug : null);

  // Same rows, order and "View all" pages as the marketplace below its hero.
  const rows = sections ? [
    { key: "ending", accent: t("endingAccent"), title: t("endingTitle"), href: "/marketplace/section/ending-soon", items: sections.endingSoon },
    { key: "new", accent: t("newAccent"), title: t("newTitle"), href: "/marketplace/section/newly-created", items: sections.newlyCreated },
    { key: "competitive", accent: t("competitiveAccent"), title: t("competitiveTitle"), href: "/marketplace/section/most-competitive", items: sections.mostCompetitive },
    { key: "high-value", accent: t("highValueAccent"), title: t("highValueTitle"), href: "/marketplace/section/high-value", items: sections.highValue },
    { key: "ships", accent: t("shipsAccent"), title: t("shipsTitle"), href: "/marketplace/section/ships-from-country", items: sections.shipsFromCountry },
    ...ITEM_CATEGORIES.map((category) => ({
      key: `category-${category}`,
      id: categoryRowId(category),
      title: localizeCategory(category, language),
      href: `/marketplace/section/category-${categorySlug(category)}`,
      items: liveInSectionOrder.filter((f) => matchesCategory(f, category)).slice(0, 20),
    })),
  ] : [];

  return (
    <main className="min-w-0 space-y-8 px-4 pb-28 pt-4 md:space-y-10 md:px-6 md:pb-12 lg:pl-3 lg:pr-6">
      {error && !loading && (
        <div className="rounded-lg border border-[color:var(--k-border)] bg-[color:var(--k-surface)] px-4 py-3 text-sm text-[color:var(--k-soft)]">
          {t("loadError")}
        </div>
      )}

      {/* Desktop: featured FEUD + live leaderboard (Kick's stream + chat) */}
      <div className="hidden md:block">
        {loading ? (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="hidden lg:block" />
          </div>
        ) : featured.length > 0 ? (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
            <FeaturedHero
              feuds={featured}
              activeIndex={Math.min(featuredIndex, featured.length - 1)}
              onSelect={setFeaturedIndex}
              detail={activeDetail}
            />
            <LiveLeaderboard feud={activeFeatured} detail={activeDetail} />
          </div>
        ) : (
          <div className="flex aspect-[21/9] flex-col items-center justify-center gap-3 rounded-lg bg-[color:var(--k-surface)] text-center">
            <p className="text-lg font-bold">{t("noLiveTitle")}</p>
            <CreateLink className="rounded-md bg-[#ff5a1f] px-4 py-2 text-sm font-bold text-black">{t("hostFirst")}</CreateLink>
          </div>
        )}
      </div>

      {/* Mobile: Kick app's "Featured Creators" carousel */}
      <MobileFeatured feuds={featured} loading={loading} />

      {/* Mobile counterpart of Kick's "Streams For You" */}
      <div className="md:hidden">
        <FeudRow accent={t("forYouAccent")} title={t("forYouTitle")} href="/marketplace" items={sections?.newlyCreated} />
      </div>

      <CategoriesRow categories={categories} loading={loading} />

      {rows.map((row) => (
        <div key={row.key} className={row.key === "new" ? "hidden md:block" : undefined}>
          <FeudRow id={row.id} accent={row.accent} title={row.title} href={row.href} items={row.items} />
        </div>
      ))}
    </main>
  );
}
