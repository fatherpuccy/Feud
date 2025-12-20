import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import AuthModal from "../components/AuthModal";
import BuyAccessModal from "../components/BuyAccessModal";
import AttemptResultPopup from "../components/AttemptResultPopup";
import { motion, AnimatePresence } from "framer-motion";
import { feudGamingPlatformCheckGameStatusGET, feudGamingPlatformGetUpcomingGamesGET, feudGamingPlatformGetWinnerResultsGET, feudGamingPlatformGameGET, feudGamingPlatformSubmitGameScorePOST, SERVICE_BASE_URL, feudGamingPlatformGameRoomGET } from "../api/feudgamingplatformService";
import { paymentPaymentCheckoutPOST } from "../api/paymentService";
import { track } from "@vercel/analytics";
import apiClient from "../api/apiClient";
import { Loading } from "../components/Loading";
import resolveImageUrl from "../lib/resolveImageUrl";
import { ErrorAlert } from "../components/ErrorAlert";
import { useCountdown } from "../hooks/useCountdown";

const isVideoUrl = (url) => typeof url === "string" && /\.(mp4|webm|ogg|mov|mkv)(\?|$)/i.test(url);

// Listen for completion events from the embedded game iframe.
function MessageListener({ playingGame, iframeRef, onComplete, allowedOrigin = "*", fallbackStartTs }) {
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
        if (!timeMs && fallbackStartTs) timeMs = Date.now() - Number(fallbackStartTs);
        try { onComplete?.(timeMs); } catch (_) {}
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [playingGame, iframeRef, onComplete, allowedOrigin, fallbackStartTs]);
  return null;
}

function FeudOfWeekCard({ game, cta, onJoin, onBuy, onPlay }) {
  const id = game?.id ?? game?.game_id;
  const title = game?.title || game?.name || (id ? `Game #${id}` : "Upcoming Feud");
  const description = game?.description || game?.summary || "";
  const startAt = game?.start_time || game?.start_at || game?.start;
  const countdown = useCountdown(startAt, { remainingMs: game?.time_until_start_ms });
  const countdownParts = countdown?.parts;
  const formatted = {
    days: countdownParts?.days ?? "—",
    hours: countdownParts?.hours ?? "—",
    minutes: countdownParts?.minutes ?? "—",
    seconds: countdownParts?.seconds != null ? String(countdownParts.seconds).padStart(2, "0") : "—",
  };
  const image = resolveImageUrl(
    game?.video ?? game?.picture ?? game?.thumbnail ?? game?.image_url ?? game?.banner ?? game?.cover ?? game?.image
  );
  const prize = game?.winner_prize ?? game?.prize_per_winner ?? game?.prize ?? null;
  const winners = game?.num_winners || game?.winners || 50;

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-white shadow-sm">
      <div className="relative h-48 sm:h-56 md:h-64 bg-gradient-to-br from-primary-100 to-white">
        {image
          ? isVideoUrl(image)
            ? (
              <video
                src={image}
                className="absolute inset-0 h-full w-full object-cover"
                autoPlay
                loop
                muted
                playsInline
              />
            )
            : <img src={image} alt={title} className="absolute inset-0 h-full w-full object-cover" />
          : <div className="absolute inset-0 h-full w-full bg-gradient-to-br from-primary-200 to-primary-300" />}
        <div className="absolute inset-0 bg-black/10" />
      </div>
      <div className="p-4 sm:p-5">
        <div className="min-w-0">
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 truncate">{title}</h3>
          {description && (
            <p className="mt-1 text-sm text-gray-600 line-clamp-2">{description}</p>
          )}
        </div>
        <div className="mt-4">
          <div className="text-xs text-gray-500 mb-2">Starts in</div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: "Days", value: formatted.days },
              { label: "Hours", value: formatted.hours },
              { label: "Minutes", value: formatted.minutes },
              { label: "Seconds", value: formatted.seconds },
            ].map((item) => (
              <div key={item.label} className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5">
                <div className="text-lg font-semibold text-gray-900">{item.value}</div>
                <div className="text-[10px] uppercase text-gray-500 tracking-wide">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm text-gray-900">
          <div className="rounded-lg bg-gray-50 p-3">
            <div className="text-gray-500 text-xs">Prize / winner</div>
            <div className="font-semibold">{prize ?? "TBA"}</div>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <div className="text-gray-500 text-xs">Winners</div>
            <div className="font-semibold">{winners}</div>
          </div>
          <div className="rounded-lg bg-gray-50 p-3 hidden sm:block">
            <div className="text-gray-500 text-xs">Game ID</div>
            <div className="font-semibold">{id ?? "—"}</div>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          {cta?.type === 'text' ? (
            <div className="text-sm font-medium text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-md">
              {cta?.label}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!id) return;
                if (cta?.label === 'Join Game') return onJoin?.(id);
                if (typeof cta?.label === 'string' && cta.label.startsWith('Buy Access')) return onBuy?.(id);
                if (cta?.label === 'Play Now') return onPlay?.(game);
              }}
              disabled={!id || cta?.disabled}
      className={`inline-flex items-center px-4 py-2 rounded-md text-white font-medium disabled:opacity-50 ${
        typeof cta?.label === 'string' && cta.label.startsWith('Buy Access')
          ? 'bg-green-600 hover:bg-green-700'
          : cta?.label === 'Play Now'
            ? 'bg-orange-600 hover:bg-orange-700 animate-pulse'
            : 'bg-blue-600 hover:bg-blue-700'
      }`}
            >
              {cta?.label || 'Join Game'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PreviousResultRow({ item, onSelect, selected }) {
  const id = item?.id;
  const title = item?.title || (id ? `Game #${id}` : "Feud");
  const date = item?.endedAt ? new Date(item.endedAt) : null;
  const dateText = date ? date.toLocaleDateString() : "";
  const winnersCount = item?.winnersCount ?? item?.total_winners ?? 0;
  const prize = item?.prizePerWinner ?? item?.winner_prize ?? item?.prize_per_winner ?? null;

  return (
    <div
      className={`flex items-center justify-between gap-4 py-3 px-3 rounded-lg border cursor-pointer ${selected ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
      onClick={() => id && onSelect?.(item)}
    >
      <div className="min-w-0">
        <div className="text-gray-900 font-medium truncate">{title}</div>
        <div className="text-xs text-gray-500">{dateText}</div>
      </div>
      <div className="flex items-center gap-4 text-sm text-gray-900">
        <div className="hidden sm:block"><span className="text-gray-500">Prize</span> {prize ?? "TBA"}</div>
        <div><span className="text-gray-500">Winners</span> {winnersCount}</div>
        <button className="text-orange-500 hover:text-orange-700 font-medium" onClick={(e) => { e.stopPropagation(); id && onSelect?.(item); }}>
          View Winners
        </button>
      </div>
    </div>
  );
}

function WinnersTable({ items, defaultPrize }) {
  const rows = Array.isArray(items) ? items : [];
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-700">
          <tr>
            <th className="px-4 py-2 text-left font-semibold">Rank</th>
            <th className="px-4 py-2 text-left font-semibold">Winner</th>
            <th className="px-4 py-2 text-left font-semibold">Amount Won</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((w, idx) => {
            const rank = w?.rank ?? w?.position ?? w?.place ?? (idx + 1);
            const amount = w?.winner_prize ?? w?.prize_per_winner ?? defaultPrize ?? 'TBA';
            const name = w?.username || w?.user?.username || w?.user_name || w?.display_name || w?.user?.name || (w?.user_id ? `User #${w.user_id}` : `Winner #${idx+1}`);
            const userId = w?.user_id ?? w?.userId ?? w?.player_id ?? null;
            return (
              <tr key={w?.id ?? `${name}-${idx}`} className="text-gray-900">
                <td className="px-4 py-2">{rank}</td>
                <td className="px-4 py-2">
                  {userId ? (
                    <RouterLink
                      to={`/player/${userId}`}
                      state={{ winnerName: name }}
                      className="text-orange-600 hover:text-orange-800 hover:underline"
                    >
                      {name}
                    </RouterLink>
                  ) : (
                    name
                  )}
                </td>
                <td className="px-4 py-2">{amount}</td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-4 text-center text-gray-600">No winners found for this game.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function EventPlanner({ events = [], initialDate, renderCard }) {
  const [currentDate, setCurrentDate] = useState(initialDate || new Date());
  const [search, setSearch] = useState("");
  const [hoveredGame, setHoveredGame] = useState(null);

  // When events change, jump calendar to the first event month if provided.
  useEffect(() => {
    if (!initialDate) return;
    setCurrentDate(initialDate);
  }, [initialDate]);

  const monthLabel = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = Array.isArray(events) ? events : [];
    return list.filter((e) => {
      if (!e?.date) return false;
      if (!q) return true;
      return String(e.title || "").toLowerCase().includes(q);
    });
  }, [events, search]);

  const startOfMonth = useMemo(() => new Date(currentDate.getFullYear(), currentDate.getMonth(), 1), [currentDate]);
  const startDay = startOfMonth.getDay();
  const calendarStart = useMemo(
    () => new Date(currentDate.getFullYear(), currentDate.getMonth(), 1 - startDay),
    [currentDate, startDay]
  );

  const days = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(calendarStart);
      d.setDate(calendarStart.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [calendarStart]);

  const eventsForDay = (day) => {
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    return filteredEvents.filter((e) => e.dateKey === key);
  };

  const isToday = (d) => {
    const now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  };

  const goPrevMonth = () =>
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  const goNextMonth = () =>
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl font-semibold text-gray-900">{monthLabel}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={goToday}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
            >
              ›
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-100 px-1 py-1 text-sm text-gray-700">
            <span className="px-2 py-1 rounded-md bg-white shadow-sm border border-gray-200">Month</span>
            <span className="px-2 py-1 rounded-md hover:bg-white cursor-not-allowed text-gray-400">Week</span>
            <span className="px-2 py-1 rounded-md hover:bg-white cursor-not-allowed text-gray-400">Day</span>
            <span className="px-2 py-1 rounded-md hover:bg-white cursor-not-allowed text-gray-400">List</span>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div className="relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events..."
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3" />

      <div className="mt-4 overflow-visible rounded-lg border border-gray-200 relative">
        <div className="grid grid-cols-7 border-b bg-gray-50 text-center text-xs font-semibold text-gray-600">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2 border-r last:border-r-0">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, idx) => {
            const inMonth = day.getMonth() === currentDate.getMonth();
            const dayEvents = eventsForDay(day);
            return (
              <div
                key={idx}
                className={`min-h-[120px] border-r border-b p-2 text-xs ${
                  inMonth ? "bg-white" : "bg-gray-50"
                } ${idx % 7 === 6 ? "border-r-0" : ""}`}
              >
                <div className="flex items-center justify-between text-gray-700">
                  <span className="font-semibold">{day.getDate()}</span>
                  {isToday(day) && (
                    <span className="h-6 w-6 rounded-full bg-black text-white flex items-center justify-center text-[10px]">
                      ●
                    </span>
                  )}
                </div>
                <div className="mt-2 space-y-2 min-h-[5rem]">
                  {dayEvents.map((e) => (
                    <div
                      key={e.id}
                      className="relative rounded-md overflow-visible border border-gray-200 shadow-sm bg-white"
                      onMouseEnter={() => setHoveredGame(e.game || e)}
                      onMouseLeave={() => setHoveredGame(null)}
                    >
                      {e.image
                        ? isVideoUrl(e.image)
                          ? (
                            <video
                              src={e.image}
                              className="h-24 w-full object-cover"
                              autoPlay
                              loop
                              muted
                              playsInline
                            />
                          )
                          : <img src={e.image} alt={e.title || "Game"} className="h-24 w-full object-cover" />
                        : (
                          <div className="px-2 py-2 text-[11px] font-semibold text-white bg-orange-600 h-24 flex items-center">
                            {e.title}
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {hoveredGame && (
        <div className="fixed inset-0 z-[200] pointer-events-none flex items-center justify-center px-4">
          <div className="pointer-events-auto max-w-3xl w-[420px] sm:w-[520px]">
            {renderCard ? (
              renderCard(hoveredGame)
            ) : (
              <div className="rounded-xl border border-gray-200 bg-white shadow-2xl p-4">
                <div className="text-lg font-semibold text-gray-900">{hoveredGame.title}</div>
                {hoveredGame.startMs && (
                  <div className="text-sm text-gray-600">
                    {new Date(hoveredGame.startMs).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  </div>
                )}
                {hoveredGame.image && (
                  isVideoUrl(hoveredGame.image) ? (
                    <video
                      src={hoveredGame.image}
                      className="mt-3 w-full h-40 object-cover rounded-lg"
                      autoPlay
                      loop
                      muted
                      playsInline
                    />
                  ) : (
                    <img src={hoveredGame.image} alt={hoveredGame.title} className="mt-3 w-full h-40 object-cover rounded-lg" />
                  )
                )}
                {hoveredGame.description && <p className="mt-2 text-sm text-gray-700">{hoveredGame.description}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Games() {
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState(null);
  const [resultPopupOpen, setResultPopupOpen] = useState(false);
  const [latestRank, setLatestRank] = useState(null);
  const [rankImprovement, setRankImprovement] = useState(null);
  const [rankLoading, setRankLoading] = useState(false);
  const [top50Score, setTop50Score] = useState(null);
  const [lastScore, setLastScore] = useState(null);
  const [purchasedIds, setPurchasedIds] = useState(() => new Set());
  const [playOpen, setPlayOpen] = useState(false);
  const [playingGame, setPlayingGame] = useState(null);
  const iframeRef = useRef(null);
  const allowedOriginRef = useRef("*");
  const gameOpenedAtRef = useRef(null);
  const playSessionActiveRef = useRef(false);
  const scoreSubmitInFlightRef = useRef(false);
  const lastGameIdRef = useRef(null);
  const [loadingTop, setLoadingTop] = useState(true);
  const [loadingPrev, setLoadingPrev] = useState(true);
  const [errorTop, setErrorTop] = useState(null);
  const [errorPrev, setErrorPrev] = useState(null);
  const [upcoming, setUpcoming] = useState([]);
  const [previous, setPrevious] = useState([]);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchCategory, setSearchCategory] = useState("Title");
  const [selectedPrev, setSelectedPrev] = useState(null);
  const [winnersPrev, setWinnersPrev] = useState([]);
  const [winnersPrevLoading, setWinnersPrevLoading] = useState(false);
  const [winnersPrevError, setWinnersPrevError] = useState(null);
  const [upcomingAll, setUpcomingAll] = useState([]);
  const userId = useMemo(() => user?.id ?? user?.user_id ?? user?.uid ?? user?.sub ?? null, [user]);
  const toMsCalendar = (v) => {
    if (!v) return undefined;
    if (typeof v === "number") return v < 1e12 ? v * 1000 : v;
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
        const num = Number(trimmed);
        if (!Number.isNaN(num)) return num < 1e12 ? num * 1000 : num;
      }
    }
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d.getTime();
  };
  const calendarEvents = useMemo(() => {
    const source = (Array.isArray(upcomingAll) && upcomingAll.length ? upcomingAll : upcoming) || [];
    return source
      .map((g) => {
        const rawDate =
          g?.start_time ||
          g?.start_at ||
          g?.start ||
          g?.start_window;
        const dateMs = toMsCalendar(rawDate);
        const dateObj = dateMs && !Number.isNaN(dateMs) ? new Date(dateMs) : null;
        let dateKey = null;
        if (typeof rawDate === "string") {
          const m = rawDate.match(/(\d{4})-(\d{2})-(\d{2})/);
          if (m) {
            dateKey = `${m[1]}-${m[2]}-${m[3]}`;
          }
        }
        if (!dateKey && dateObj) {
          dateKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`;
        }
        if (!dateObj || !dateKey) return null;
        const rawImg = g?.video ?? g?.picture ?? g?.thumbnail ?? g?.image_url ?? g?.banner ?? g?.cover ?? g?.image;
        let resolvedImage = resolveImageUrl(rawImg);
        if (!resolvedImage && typeof rawImg === "string" && rawImg.trim()) {
          const cleaned = rawImg.trim().replace(/^\/+/, "");
          resolvedImage = cleaned.startsWith("http") ? cleaned : `/${cleaned}`;
        }
        return {
          id: g?.id ?? g?.game_id ?? Math.random(),
          title: g?.title || g?.name || "Upcoming Feud",
          date: dateObj,
          dateKey,
          image: resolvedImage || rawImg || null,
          startMs: dateObj ? dateObj.getTime() : null,
          status: g?.status || g?.state || g?.phase || null,
          description: g?.description || g?.summary || "",
          prize: g?.prize_per_winner || g?.winner_prize || g?.prize || null,
          game: g,
        };
      })
      .filter(Boolean);
  }, [upcomingAll, upcoming]);

  const calendarInitialDate = useMemo(() => {
    if (!calendarEvents.length) return null;
    const earliest = calendarEvents.reduce((min, e) => (e.date < min ? e.date : min), calendarEvents[0].date);
    return earliest;
  }, [calendarEvents]);
  const renderHoverCard = useCallback(
    (game) => (
      <FeudOfWeekCard
        game={game}
        cta={{ type: "text", label: "Upcoming Game" }}
      />
    ),
    []
  );

  useEffect(() => {
    let cancelled = false;
    let intervalId = null;
    async function loadUpcoming() {
      setLoadingTop(true);
      setErrorTop(null);
      try {
        const res = await feudGamingPlatformGetUpcomingGamesGET();
        const list = Array.isArray(res) ? res : (res?.items ?? []);
        // Sort by closest start and take top 2
        list.sort((a, b) => (Date.parse(a?.start_time || a?.start_at || a?.start) || Infinity) - (Date.parse(b?.start_time || b?.start_at || b?.start) || Infinity));

        // Enrich with server-calculated countdown (time_until_start_ms) for all, then slice top 2 for cards.
        const withStatusAll = await Promise.all(list.map(async (g) => {
          const gid = g?.id ?? g?.game_id;
          if (!gid) return g;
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
        }));

        const top2 = withStatusAll.slice(0, 2);

        if (!cancelled) {
          setUpcoming(top2);
          setUpcomingAll(withStatusAll);
        }
      } catch (e) {
        if (!cancelled) setErrorTop(e);
      } finally {
        if (!cancelled) setLoadingTop(false);
      }
    }
    loadUpcoming();
    intervalId = setInterval(loadUpcoming, 30000);
    return () => { cancelled = true; if (intervalId) clearInterval(intervalId); };
  }, []);

  // Load all games once so we can search by id/title/date for winners
  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      setLoadingPrev(true);
      setErrorPrev(null);
      try {
        const res = await feudGamingPlatformGameGET();
        const list = Array.isArray(res) ? res : (res?.items ?? []);
        const mapped = list.map((g) => ({
          id: g?.id ?? g?.game_id,
          title: g?.title || g?.name || (g?.id ? `Game #${g.id}` : "Game"),
          endedAt: g?.end_time || g?.end_at || g?.ended_at || null,
          startAt: g?.start_time || g?.start_at || g?.start || null,
          prizePerWinner: g?.prize_per_winner ?? g?.winner_prize ?? null,
          winnersCount: g?.winners_count ?? g?.num_winners ?? g?.total_winners ?? 0,
        })).filter((g) => g.id != null);
        if (!cancelled) setPrevious(mapped);
      } catch (e) {
        if (!cancelled) setErrorPrev(e);
      } finally {
        if (!cancelled) setLoadingPrev(false);
      }
    }
    loadGames();
    return () => { cancelled = true; };
  }, []);

  const filteredPrevious = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return previous.filter((p) => {
      const idMatch = String(p?.id ?? "").toLowerCase().includes(term);
      const title = (p?.title || "").toLowerCase();
      if (idMatch || title.includes(term)) return true;
      const start = p?.startAt ? new Date(p.startAt) : null;
      const end = p?.endedAt ? new Date(p.endedAt) : null;
      const dateStrings = [start, end].filter(Boolean).map((d) => [
        d.toLocaleDateString().toLowerCase(),
        `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      ]).flat();
      return dateStrings.some((s) => s.includes(term));
    });
  }, [q, previous]);

  // Load winners when a previous result is selected
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!selectedPrev?.id) return;
      setWinnersPrevLoading(true);
      setWinnersPrevError(null);
      try {
        let list = null;
        try {
          const res = await feudGamingPlatformGetWinnerResultsGET({ query: { game_id: selectedPrev.id } });
          list = Array.isArray(res) ? res : (res?.result1 ?? res?.items ?? []);
        } catch (_) {
          // Fallback to GET /winner and filter
          try {
            const base = String(SERVICE_BASE_URL).replace(/\/$/, "");
            const r = await fetch(`${base}/winner`, { method: 'GET', credentials: 'omit', headers: { Accept: 'application/json' } });
            if (r.ok) {
              const all = await r.json();
              list = (Array.isArray(all) ? all : []).filter((w) => String(w?.game_id) === String(selectedPrev.id));
            }
          } catch (_) {}
        }
        if (!cancelled) setWinnersPrev(Array.isArray(list) ? list : []);
      } catch (e) {
        if (!cancelled) setWinnersPrevError(e);
      } finally {
        if (!cancelled) setWinnersPrevLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [selectedPrev?.id]);

  const handleJoin = (gid) => {
    if (!gid) return;
    track("join_game", { game_id: gid });
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setSelectedGameId(gid);
    setBuyOpen(true);
  };

  const handleBuy = (gid) => {
    if (!gid) return;
    setSelectedGameId(gid);
    setBuyOpen(true);
  };

  const handlePlay = (g) => {
    if (!g) return;
    setPlayingGame(g);
    setPlayOpen(true);
    playSessionActiveRef.current = true;
    setLastScore(null);
    setLatestRank(null);
    setRankImprovement(null);
    setTop50Score(null);
    setResultPopupOpen(false);
    gameOpenedAtRef.current = Date.now();
    try {
      allowedOriginRef.current = g?.play_url ? new URL(g.play_url, window.location.href).origin : "*";
    } catch (_) {
      allowedOriginRef.current = "*";
    }
  };

  const endPlaySession = useCallback(() => {
    playSessionActiveRef.current = false;
    setPlayOpen(false);
    setPlayingGame(null);
  }, []);

  const fetchLatestRankForGame = useCallback(async (gameId) => {
    if (!gameId || !userId) {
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
      let bestRank = null;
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
      } catch (_) {
        // ignore
      }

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

  const handleGameFinished = useCallback(async (timeMs) => {
    if (!playSessionActiveRef.current || scoreSubmitInFlightRef.current) return;
    const gid =
      playingGame?.id ||
      playingGame?.game_id ||
      null;
    const numericTime = Number(timeMs);
    if (gid == null || !Number.isFinite(numericTime) || numericTime <= 0) {
      endPlaySession();
      return;
    }

    track("finished_attempt", { game_id: gid, time_ms: Math.round(numericTime) });
    scoreSubmitInFlightRef.current = true;
    let submissionAccepted = false;
    try {
      lastGameIdRef.current = gid;
      setLastScore(Math.round(numericTime));
      const payload = {
        game_id: Number(gid),
        completion_time: Math.round(numericTime),
      };
      if (user) {
        if (user.username || user.name) payload.username = user.username || user.name;
        if (user.email) payload.email = user.email;
      }
      const res = await feudGamingPlatformSubmitGameScorePOST({ data: payload });
      submissionAccepted = res != null;
    } catch (_) {
      submissionAccepted = false;
    } finally {
      scoreSubmitInFlightRef.current = false;
    }

    // Only close and treat as an attempt when the backend confirms submission.
    if (submissionAccepted) {
      endPlaySession();
      try {
        await fetchLatestRankForGame(gid);
      } catch (_) {
        setResultPopupOpen(true);
      }
    } else {
      // Invalid/abandoned attempt: keep state clean, do not count.
      endPlaySession();
    }
  }, [endPlaySession, fetchLatestRankForGame, playingGame, user]);

  const toMs = (v) => {
    if (!v) return undefined;
    if (typeof v === 'number') return v;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? undefined : d.getTime();
  };

  const isActive = (g) => {
    const status = (g?.status || g?.state || g?.phase || '').toString().toLowerCase();
    const activeFlag = g?.is_active || g?.active || g?.live;
    const startMs = toMs(g?.start_time || g?.start_at || g?.start);
    const endMs = toMs(g?.end_time || g?.end_at || g?.end);
    const now = Date.now();
    const inWindow = startMs && now >= startMs && (!endMs || now <= endMs);
    return Boolean(activeFlag || status === 'active' || status === 'running' || status === 'live' || inWindow);
  };

  const isUpcoming = (g) => {
    const status = (g?.status || g?.state || g?.phase || '').toString().toLowerCase();
    const startMs = toMs(g?.start_time || g?.start_at || g?.start);
    return Boolean(status === 'upcoming' || (startMs && startMs > Date.now()));
  };

  const ctaFor = (g) => {
    const gid = g?.id || g?.game_id || null;
    if (!user) return { type: 'button', label: 'Join Game', disabled: false };
    if (!gid || !purchasedIds.has(String(gid))) return { type: 'button', label: 'Buy Access - $6', disabled: false };
    if (purchasedIds.has(String(gid)) && isUpcoming(g)) return { type: 'text', label: 'Access successfully purchased', disabled: true };
    if (purchasedIds.has(String(gid)) && isActive(g)) return { type: 'button', label: 'Play Now', disabled: false };
    return { type: 'text', label: 'Access successfully purchased', disabled: true };
  };

  const handlePreviousSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) {
      setSelectedPrev(null);
      return;
    }
    const matches = filteredPrevious;
    if (matches.length === 1) {
      setSelectedPrev(matches[0]);
    } else {
      setSelectedPrev(null);
      return;
    }
  };

  const handleRetryFromPopup = useCallback(async () => {
    setResultPopupOpen(false);
    const gid =
      lastGameIdRef.current ||
      playingGame?.id ||
      playingGame?.game_id ||
      selectedGameId ||
      null;
    if (!gid) return;
    try {
      await paymentPaymentCheckoutPOST({ data: { game_id: Number(gid) } });
      setSelectedGameId(gid);
      setBuyOpen(true);
    } catch (_) {
      setSelectedGameId(gid);
      setBuyOpen(true);
    }
  }, [playingGame, selectedGameId]);

  return (
    <div className="games-shell -mt-20 pt-20 min-h-screen bg-white dark:bg-[#0b0b0d]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-orange-200">Games</h1>

        {/* This Week's Feuds */}
        <section className="mt-6">
          <h2 className="text-xl font-semibold text-orange-200">This Week's Feuds</h2>
          {errorTop && <div className="mt-3"><ErrorAlert error={errorTop} /></div>}
          {loadingTop && <div className="mt-4"><Loading /></div>}
          {!loadingTop && !errorTop && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
              {upcoming.map((g) => (
                <FeudOfWeekCard
                  key={g?.id ?? g?.game_id ?? Math.random()}
                  game={g}
                  cta={ctaFor(g)}
                  onJoin={handleJoin}
                  onBuy={handleBuy}
                  onPlay={handlePlay}
                />
              ))}
              {!upcoming.length && (
                <div className="text-gray-600">No upcoming feuds available.</div>
              )}
            </div>
          )}
        </section>

        {/* Schedule / Planner */}
        <section className="mt-10">
          <EventPlanner events={calendarEvents} initialDate={calendarInitialDate} renderCard={renderHoverCard} />
        </section>

        {/* Previous Feuds Results */}
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-orange-200">Previous Feuds Results</h2>
          <div className="mt-3">
            <form className="w-full" onSubmit={handlePreviousSearch}>
              <div className="flex">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSearchOpen((v) => !v)}
                    className="shrink-0 z-10 inline-flex items-center py-2.5 px-4 text-sm font-medium text-center text-gray-900 bg-gray-100 border border-gray-300 rounded-l-lg hover:bg-gray-200 focus:ring-4 focus:outline-none focus:ring-gray-100"
                  >
                    {searchCategory}
                    <svg className="w-2.5 h-2.5 ml-2.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 10 6">
                      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 1 4 4 4-4" />
                    </svg>
                  </button>
                  {searchOpen && (
                    <div className="absolute z-10 mt-1 bg-white divide-y divide-gray-100 rounded-lg shadow-sm w-44">
                      <ul className="py-2 text-sm text-gray-700">
                        {['Title','Date'].map((cat) => (
                          <li key={cat}>
                            <button
                              type="button"
                              className="inline-flex w-full px-4 py-2 hover:bg-gray-100"
                              onClick={() => { setSearchCategory(cat); setSearchOpen(false); }}
                            >
                              {cat}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="relative w-full">
                  <input
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="block p-2.5 w-full z-20 text-sm text-gray-900 bg-gray-50 rounded-r-lg border border-gray-300 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={searchCategory === 'Date' ? 'Search dates (e.g., 2025-11-05)...' : 'Search previous games...'}
                  />
                  <button
                    type="submit"
                    className="absolute top-0 right-0 p-2.5 text-sm font-medium h-full text-white bg-blue-700 rounded-r-lg border border-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300"
                  >
                    <svg className="w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20">
                      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" />
                    </svg>
                    <span className="sr-only">Search</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
          {errorPrev && <div className="mt-3"><ErrorAlert error={errorPrev} /></div>}
          {loadingPrev && <div className="mt-4"><Loading /></div>}
          {!loadingPrev && !errorPrev && (
            <div className="mt-4 flex flex-col gap-3">
              {q.trim()
                ? (
                  filteredPrevious.length
                    ? filteredPrevious.map((p) => (
                        <PreviousResultRow key={p.id} item={p} onSelect={setSelectedPrev} selected={selectedPrev?.id === p.id} />
                      ))
                    : <div className="text-gray-600">No results match your search.</div>
                  )
                : <div className="text-gray-600">Search by game ID, title, or start time to load winners.</div>
              }
            </div>
          )}

        {/* Winners table for selected previous game */}
        {selectedPrev?.id && (
          <div className="mt-6">
            <div className="text-lg font-semibold text-orange-200">Winners for {selectedPrev.title || `Game #${selectedPrev.id}`}</div>
            {winnersPrevError && <div className="mt-2"><ErrorAlert error={winnersPrevError} /></div>}
            {winnersPrevLoading ? (
              <div className="mt-3"><Loading /></div>
            ) : (
              <WinnersTable items={winnersPrev} defaultPrize={selectedPrev.prizePerWinner} />
            )}
          </div>
        )}
      </section>
        {/* Auth + Buy modals */}
        <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => setAuthOpen(false)} />
        <BuyAccessModal
          open={buyOpen}
          onClose={() => setBuyOpen(false)}
          gameId={selectedGameId}
          onPurchased={(id) => {
            if (id != null) {
              setPurchasedIds((prev) => {
                const next = new Set(prev);
                next.add(String(id));
                return next;
              });
            }
            setBuyOpen(false);
          }}
        />

        <AttemptResultPopup
          open={resultPopupOpen}
          rank={latestRank}
          top50Score={top50Score}
          userScore={lastScore}
          isTop50={Number.isFinite(latestRank) && latestRank > 0 ? latestRank <= 50 : false}
          improvedBy={rankImprovement}
          onClose={() => setResultPopupOpen(false)}
          onRetry={handleRetryFromPopup}
          onShareReferral={() => {}}
          shareStatus=""
          rankLoading={rankLoading}
        />

        {/* Play modal (simplified) */}
        <AnimatePresence>
          {playOpen && (
            <div className="fixed inset-0 z-50">
              <motion.div
                className="absolute inset-0 bg-black/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => { endPlaySession(); }}
              />
              <motion.div
                className="absolute right-0 top-0 bottom-0 w-full sm:w-[900px]"
                initial={{ x: "100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
              >
                <div className="h-full bg-white/90 backdrop-blur-md border-l border-white/40 shadow-xl p-5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold text-gray-900">{playingGame?.title || playingGame?.name || 'Play'}</h3>
                    <button className="text-gray-600 hover:text-gray-800" onClick={() => { endPlaySession(); }}>Close</button>
                  </div>
                  <div className="mt-4 flex-1">
                    {playingGame?.play_url ? (
                      <iframe ref={iframeRef} title="feud-play" src={playingGame.play_url} className="w-full h-full rounded-md border" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-700">No play URL available.</div>
                    )}
                  </div>
                  {playOpen && (
                    <MessageListener
                      playingGame={playingGame}
                      iframeRef={iframeRef}
                      onComplete={handleGameFinished}
                      allowedOrigin={allowedOriginRef.current}
                      fallbackStartTs={gameOpenedAtRef.current}
                    />
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

