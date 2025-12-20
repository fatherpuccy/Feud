import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loading } from "../components/Loading";
import { ErrorAlert } from "../components/ErrorAlert";
import { useAuth } from "../hooks/useAuth";
import {
  SERVICE_BASE_URL,
  feudGamingPlatformGameRoomGET,
  feudGamingPlatformGetReferralGET,
  feudGamingPlatformGetLoggedInUserGET,
  feudGamingPlatformGameGameIdGET,
} from "../api/feudgamingplatformService";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Activity, BarChart3, Clock, Medal, Repeat2, ShieldCheck, Sparkles } from "lucide-react";

const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl bg-white shadow-sm dark:bg-[#0a0a0a] dark:text-white ${className}`}>{children}</div>
);

const CardHeader = ({ className = "", children }) => (
  <div className={`p-4 border-b border-gray-100 ${className}`}>{children}</div>
);

const CardTitle = ({ className = "", children }) => (
  <div className={`text-base font-semibold text-gray-900 dark:text-white ${className}`}>{children}</div>
);

const CardDescription = ({ className = "", children }) => (
  <div className={`text-sm text-gray-600 dark:text-white ${className}`}>{children}</div>
);

const CardContent = ({ className = "", children }) => <div className={`p-4 ${className}`}>{children}</div>;

const CardFooter = ({ className = "", children }) => (
  <div className={`p-4 border-t border-gray-100 ${className}`}>{children}</div>
);

const MetricCard = ({ title, value, icon, description, valueClassName }) => (
  <Card className="flex-1 min-w-[220px]">
    <CardHeader className="flex items-center justify-between">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      {icon}
    </CardHeader>
    <CardContent>
      <div className={`text-2xl font-bold text-gray-900 dark:text-white ${valueClassName || ""}`}>
        {typeof value === "number" && !Number.isNaN(value)
          ? value.toLocaleString(undefined, { maximumFractionDigits: 2 })
          : value || 0}
      </div>
      {description && <p className="text-xs text-gray-500 dark:text-white mt-1">{description}</p>}
    </CardContent>
  </Card>
);

const PerformanceChart = ({ data, title, lineKey, color, formatter, legend }) => (
  <Card className="flex-1 min-w-[300px]">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-blue-600" />
        {title}
      </CardTitle>
      <CardDescription>Recent performance across your games.</CardDescription>
    </CardHeader>
    <CardContent>
      <div style={{ width: "100%", height: "320px" }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-gray-600">No data yet.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 20, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={formatter} />
              <RechartsTooltip
                formatter={(v) => (formatter ? formatter(v) : v)}
                contentStyle={{ borderRadius: "0.75rem", borderColor: "#e5e7eb" }}
              />
              <Legend />
              <Line type="monotone" dataKey={lineKey} stroke={color} strokeWidth={2} dot={false} name={legend} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </CardContent>
  </Card>
);

const formatCurrency = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "$0";
  return num.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
};

const formatDateLabel = (ms, fallback) => {
  if (!ms) return fallback;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function Profile() {
  const navigate = useNavigate();
  const { user, loading, refresh, logout } = useAuth();
  const [stats, setStats] = useState({ played: 0, won: 0, avgRank: null, totalEarnings: 0 });
  const [statsLoading, setStatsLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [retriesLeft, setRetriesLeft] = useState(0);
  const [referrals, setReferrals] = useState([]);
  const [refLoading, setRefLoading] = useState(false);

  useEffect(() => {
    if (!user) refresh();
  }, [user, refresh]);

  const displayName = useMemo(
    () =>
      user?.username ||
      user?.user_name ||
      user?.handle ||
      user?.name ||
      (user?.email ? String(user.email).split("@")[0] : null) ||
      "Player",
    [user]
  );

  const userId = useMemo(() => user?.id ?? user?.user_id ?? user?.uid ?? user?.sub ?? null, [user]);

  const handleLogout = () => {
    try {
      logout();
    } finally {
      navigate("/");
    }
  };

  // Load stats, history, referrals
  useEffect(() => {
    let cancelled = false;
    async function loadStats() {
      if (!userId) {
        setStats({ played: 0, won: 0, avgRank: null, totalEarnings: 0 });
        setHistory([]);
        return;
      }
      setStatsLoading(true);
      setHistoryLoading(true);
      setRefLoading(true);
      try {
        let meData = null;
        try {
          meData = await feudGamingPlatformGetLoggedInUserGET();
        } catch (_) {}

        let data = null;
        try {
          data = await feudGamingPlatformGameRoomGET();
        } catch (_) {}
        if (!data) {
          try {
            const url = String(SERVICE_BASE_URL).replace(/\/$/, "") + "/game_room";
            const resp = await fetch(url, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (resp.ok) data = await resp.json();
          } catch (_) {}
        }
        const rows = Array.isArray(data) ? data : data?.items ?? [];
        const mine = rows.filter((r) => String(r?.user_id) === String(userId));

        const toMs = (v) => {
          if (!v) return undefined;
          if (typeof v === "number") return v;
          const d = Date.parse(v);
          return Number.isNaN(d) ? undefined : d;
        };

        const uniqueGameIds = Array.from(new Set(mine.map((r) => (r?.game_id != null ? String(r.game_id) : null)).filter(Boolean)));
        const gameDetails = new Map();
        await Promise.all(
          uniqueGameIds.map(async (gid) => {
            if (!gid) return;
            try {
              const detail = await feudGamingPlatformGameGameIdGET({ pathParams: { game_id: gid } });
              if (detail && typeof detail === "object") {
                gameDetails.set(gid, detail);
                return;
              }
            } catch (_) {}
            try {
              const url = `${String(SERVICE_BASE_URL).replace(/\/$/, "")}/game/${encodeURIComponent(gid)}`;
              const resp = await fetch(url, { method: "GET", headers: { Accept: "application/json" } });
              if (resp.ok) {
                const json = await resp.json();
                gameDetails.set(gid, json);
              }
            } catch (_) {}
          })
        );

        const isClosed = (row, detail) => {
          const status = (row?.status || detail?.status || row?.state || detail?.state || "").toString().toLowerCase();
          if (["closed", "ended", "finished", "complete", "completed"].includes(status)) return true;
          if (row?.is_closed === true || detail?.is_closed === true) return true;
          const endMs = toMs(row?.end_time || row?.end_at || row?.end || detail?.end_time || detail?.end_at || detail?.end);
          if (endMs && Date.now() > endMs) return true;
          return false;
        };

        const hist = [];
        let won = 0;
        const rankValues = [];
        for (const r of mine) {
          const gid = r?.game_id != null ? String(r.game_id) : null;
          if (!gid) continue;
          const detail = gameDetails.get(gid) || {};
          if (!isClosed(r, detail)) continue;

          const startAt = toMs(
            detail?.start_time || detail?.start_at || detail?.start || r?.start_time || r?.start_at || r?.joined_at || r?.created_at
          );
          const scoreVal =
            r?.score ??
            r?.completion_time ??
            r?.time ??
            r?.time_ms ??
            r?.timeMs ??
            (Number.isFinite(Number(r?.rank)) ? Number(r.rank) : null);
          const prize =
            r?.is_winner === true
              ? detail?.winner_prize ?? detail?.prize_per_winner ?? detail?.prize ?? detail?.prize_per_winner_amount ?? null
              : null;
          if (r?.is_winner === true) won += 1;
          if (Number.isFinite(Number(r?.rank))) rankValues.push(Number(r.rank));

          hist.push({
            game_id: gid,
            game_name: detail?.title || detail?.name || detail?.game_name || `Game #${gid}`,
            start_at: startAt,
            score: scoreVal,
            prize,
            is_winner: r?.is_winner === true,
          });
        }

        hist.sort((a, b) => (b.start_at ?? 0) - (a.start_at ?? 0));
        const playedFromHistory = hist.length;
        const avgRank = rankValues.length
          ? Math.round((rankValues.reduce((a, b) => a + b, 0) / rankValues.length) * 10) / 10
          : null;

        const totalsFromUser = {
          played: Number.isFinite(Number(meData?.total_games_played)) ? Number(meData.total_games_played) : null,
          won: Number.isFinite(Number(meData?.total_games_won)) ? Number(meData.total_games_won) : null,
          totalEarnings: Number.isFinite(Number(meData?.total_earnings)) ? Number(meData.total_earnings) : 0,
        };

        if (!cancelled) {
          setStats({
            played: totalsFromUser.played != null ? totalsFromUser.played : playedFromHistory,
            won: totalsFromUser.won != null ? totalsFromUser.won : won,
            avgRank,
            totalEarnings: totalsFromUser.totalEarnings,
          });
          setHistory(hist);
        }

        let refs = [];
        try {
          const res = await feudGamingPlatformGetReferralGET({ query: { user_id: userId, type: "referrer", approved: true } });
          refs = Array.isArray(res) ? res : res?.items ?? [];
        } catch (_) {
          try {
            const u = new URL(String(SERVICE_BASE_URL).replace(/\/$/, "") + "/get_referral");
            u.searchParams.set("user_id", String(userId));
            u.searchParams.set("type", "referrer");
            u.searchParams.set("approved", "true");
            const r = await fetch(u.toString(), { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (r.ok) refs = await r.json();
          } catch (_) {}
        }
        const clean = Array.isArray(refs) ? refs : [];

        let retries = null;
        if (meData && meData.retries_available != null) {
          const n = Number(meData.retries_available);
          if (Number.isFinite(n)) retries = n;
        }

        const left =
          retries != null ? retries : clean.filter((x) => x?.retry_granted === true && x?.retry_used !== true).length;

        if (!cancelled) {
          setReferrals(clean);
          setRetriesLeft(left);
        }
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
          setHistoryLoading(false);
          setRefLoading(false);
        }
      }
    }
    loadStats();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const winRate = useMemo(() => {
    if (!stats.played) return 0;
    return Math.round((stats.won / stats.played) * 1000) / 10;
  }, [stats.played, stats.won]);

  const historyForCharts = useMemo(() => {
    const list = Array.isArray(history) ? history.slice().reverse() : [];
    return list.map((row, idx) => {
      const label = formatDateLabel(row.start_at, `Game ${list.length - idx}`);
      const scoreNum = Number(row.score);
      const prizeNum = Number(row.prize);
      return {
        label,
        score: Number.isFinite(scoreNum) ? scoreNum : 0,
        prize: Number.isFinite(prizeNum) ? prizeNum : 0,
        win: row.is_winner ? 1 : 0,
      };
    });
  }, [history]);

  return (
    <div className="min-h-screen bg-[#f7f7f2] dark:bg-[#0c0c0f]">
      <div className="max-w-6xl mx-auto px-4 pb-16 pt-24 sm:pt-28 flex flex-col gap-6">
        {loading && <Loading />}
        {!loading && !user && <ErrorAlert error={{ message: "Please log in to view your performance." }} />}
        {!loading && user && (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 dark:text-blue-300 flex items-center gap-2">
                  <Sparkles className="h-4 w-4" />
                  Performance Report
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-slate-100 mt-1">
                  {displayName}
                </h1>
                <p className="text-sm text-gray-600 dark:text-slate-300 mt-1">
                  Track your Feud results, referrals, and retries in one view.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Log out
                </button>
              </div>
            </div>

            <Card className="bg-gradient-to-r from-blue-50 via-white to-blue-50 dark:from-[#0a0a0a] dark:via-[#0a0a0a] dark:to-[#0a0a0a]">
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-xl">Overall status</CardTitle>
                  <CardDescription>Games, wins, rank, and retries in real time.</CardDescription>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-white">
                  <div className="flex items-center gap-1">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
                    </span>
                    Live
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4 text-gray-500" />
                    Updated just now
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <MetricCard
                title="Feuds played"
                value={statsLoading ? "..." : stats.played}
                icon={<Activity className="h-4 w-4 text-gray-500" />}
                description="Completed games"
              />
              <MetricCard
                title="Feuds won"
                value={statsLoading ? "..." : stats.won}
                icon={<Medal className="h-4 w-4 text-amber-500" />}
                description="Total victories"
              />
              <MetricCard
                title="Win rate"
                value={statsLoading ? "..." : `${winRate}%`}
                icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
                description="Wins divided by total games"
                valueClassName="text-emerald-600"
              />
              <MetricCard
                title="Average rank"
                value={statsLoading ? "..." : stats.avgRank ?? "--"}
                icon={<BarChart3 className="h-4 w-4 text-blue-500" />}
                description="Lower is better"
              />
              <MetricCard
                title="Retries left"
                value={refLoading ? "..." : retriesLeft}
                icon={<Repeat2 className="h-4 w-4 text-purple-500" />}
                description="Available to apply on active games"
              />
              <MetricCard
                title="Total prize won"
                value={statsLoading ? "..." : formatCurrency(stats.totalEarnings)}
                icon={<Sparkles className="h-4 w-4 text-orange-500" />}
                description="Total earnings across all Feuds"
                valueClassName="text-orange-600"
              />
            </div>

            <div className="flex flex-wrap gap-4 justify-center">
              <PerformanceChart
                data={historyForCharts}
                title="Score trend"
                lineKey="score"
                color="#2563eb"
                formatter={(v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString() : v)}
                legend="Score"
              />
              <PerformanceChart
                data={historyForCharts}
                title="Prizes and wins"
                lineKey="prize"
                color="#16a34a"
                formatter={(v) => formatCurrency(v)}
                legend="Prize"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Repeat2 className="h-5 w-5 text-purple-600" />
                    Referrals
                  </CardTitle>
                  <CardDescription>Share your code to grant retries.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-white mb-1">Referral code</div>
                    <div className="w-full rounded-lg border border-gray-200 bg-gray-50 dark:bg-[#0a0a0a] px-3 py-2 font-mono text-sm text-gray-800 dark:text-white">
                      {user?.referral_code || user?.referral || displayName}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-white mb-1">Retries left</div>
                    <div className="text-xl font-semibold text-gray-900 dark:text-white">{refLoading ? "..." : retriesLeft}</div>
                  </div>
                </CardContent>
                <CardFooter className="text-xs text-gray-500 dark:text-white">
                  Copy your code and share it with new players. Approved referrals add retries you can apply to games you have access to.
                </CardFooter>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Repeat2 className="h-5 w-5 text-purple-600" />
                    Referred users
                  </CardTitle>
                  <CardDescription>Players you have invited.</CardDescription>
                </CardHeader>
                <CardContent>
                  {refLoading ? (
                    <div className="text-sm text-gray-600 dark:text-white">Loading...</div>
                  ) : referrals.length === 0 ? (
                    <div className="text-sm text-gray-600 dark:text-white">No referrals yet.</div>
                  ) : (
                    <ul className="space-y-1 text-sm text-gray-800 dark:text-white max-h-64 overflow-y-auto pr-2">
                      {referrals.map((r) => (
                        <li key={r?.id || `${r?.referrer_user_id}-${r?.referred_user_id}-${r?.created_at}`}>
                          User #{r?.referred_user_id} {r?.approved === false ? "(pending)" : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-blue-600" />
                  Recent games
                </CardTitle>
                <CardDescription>All finished Feuds with scores and prizes.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {historyLoading ? (
                  <div className="p-6 text-sm text-gray-600 dark:text-white">Loading your games...</div>
                ) : !history.length ? (
                  <div className="p-6 text-sm text-gray-600 dark:text-white">No games played yet.</div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {history.map((row, idx) => (
                      <div key={row.game_id || idx} className="grid grid-cols-4 gap-2 px-4 py-3 text-sm">
                        <div className="font-medium text-gray-900 dark:text-white truncate">
                          {row.game_name || (row.game_id ? `Game #${row.game_id}` : "Game")}
                        </div>
                        <div className="text-gray-800 dark:text-white">
                          {row.score != null && row.score !== "" ? row.score : row.is_winner ? "Winner" : "--"}
                        </div>
                        <div className="text-gray-600 dark:text-white">
                          {row.start_at ? new Date(row.start_at).toLocaleDateString() : "--"}
                        </div>
                        <div className="text-gray-800 dark:text-white">
                          {row.prize != null && row.prize !== "" ? formatCurrency(row.prize) : "--"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
