import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { SERVICE_BASE_URL, feudGamingPlatformGameRoomGET } from "../api/feudgamingplatformService";

export default function PlayerProfile() {
  const { id } = useParams();
  const location = useLocation();
  const fallbackName = useMemo(() => {
    if (location.state?.winnerName) return location.state.winnerName;
    if (!id) return "Player";
    return `Player #${id}`;
  }, [location.state, id]);
  const [displayName, setDisplayName] = useState(fallbackName);
  const [stats, setStats] = useState({ played: 0, won: 0, avgRank: null });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setError({ message: "No player id provided." });
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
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
        const rows = Array.isArray(data) ? data : (data?.items ?? []);
        const mine = rows.filter((r) => String(r?.user_id) === String(id));
        const byGame = new Map();
        for (const r of mine) {
          const gid = r?.game_id != null ? String(r.game_id) : null;
          if (!gid) continue;
          if (!byGame.has(gid)) byGame.set(gid, []);
          byGame.get(gid).push(r);
        }
        const played = byGame.size;
        let won = 0;
        const ranks = [];
        const hist = [];
        const toMs = (v) => {
          if (!v) return undefined;
          if (typeof v === "number") return v;
          const d = Date.parse(v);
          return Number.isNaN(d) ? undefined : d;
        };
        for (const [, list] of byGame) {
          if (list.some((x) => x?.is_winner === true)) won += 1;
          const rankNums = list.map((x) => Number(x?.rank)).filter((n) => Number.isFinite(n) && n > 0);
          if (rankNums.length) ranks.push(Math.min(...rankNums));
          const bestRank = rankNums.length ? Math.min(...rankNums) : null;
          const dates = list
            .map((x) => toMs(x?.joined_at) ?? toMs(x?.created_at) ?? undefined)
            .filter((n) => Number.isFinite(n));
          const playedAt = dates.length ? Math.min(...dates) : undefined;
          const gid = list?.[0]?.game_id;
          hist.push({ game_id: gid, rank: bestRank, played_at: playedAt });
        }
        const avgRank = ranks.length ? Math.round((ranks.reduce((a, b) => a + b, 0) / ranks.length) * 10) / 10 : null;
        hist.sort((a, b) => (b.played_at ?? 0) - (a.played_at ?? 0));

        if (!cancelled) {
          setStats({ played, won, avgRank });
          setHistory(hist);
          const first = mine.find((r) => r?.winner_name || r?.username || r?.player_name || r?.user_name || r?.name);
          const guessedName =
            first?.winner_name ||
            first?.username ||
            first?.player_name ||
            first?.user_name ||
            first?.name;
          if (guessedName) setDisplayName(guessedName);
        }
      } catch (e) {
        if (!cancelled) setError({ message: e?.message || "Unable to load scores for this player." });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const Section = ({ children }) => (
    <div className="mt-6 border border-gray-200 rounded-xl p-4 sm:p-6 bg-white">
      {children}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 pb-16 pt-28 sm:pt-32">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-orange-600">Public profile</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{displayName}</h1>
          <p className="mt-2 text-sm text-gray-600">
            Scores are publicly visible for winners. Referral details remain private.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/"
            className="inline-flex items-center rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 shadow-sm hover:border-primary-400 hover:text-primary-700"
          >
            Home
          </Link>
          <Link
            to="/games"
            className="inline-flex items-center rounded-lg bg-primary-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
          >
            Games
          </Link>
        </div>
      </div>

      {loading && <Loading />}
      {!loading && error && <ErrorAlert error={error} />}

      {!loading && !error && (
        <>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 w-full">
            <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Feuds played</div>
              <div className="mt-1 text-2xl font-bold text-gray-900">{stats.played}</div>
            </div>
            <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Feuds won</div>
              <div className="mt-1 text-2xl font-bold text-gray-900">{stats.won}</div>
            </div>
            <div className="flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs text-gray-500">Average rank</div>
              <div className="mt-1 text-2xl font-bold text-gray-900">{stats.avgRank ?? "-"}</div>
            </div>
          </div>

          <Section>
            <h2 className="text-base sm:text-lg font-medium mb-3">Scores</h2>
            {history.length === 0 ? (
              <div className="text-sm text-gray-600">No games played yet.</div>
            ) : (
              <div className="mt-2 divide-y divide-gray-100">
                <div className="grid grid-cols-3 gap-2 py-2 text-xs font-medium text-gray-500">
                  <div>Game</div>
                  <div>Rank</div>
                  <div>Played on</div>
                </div>
                {history.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2 py-2 items-center text-sm">
                    <div className="text-gray-900">{row.game_id != null ? `Game #${row.game_id}` : "Game"}</div>
                    <div className="text-gray-800">{row.rank ?? "-"}</div>
                    <div className="text-gray-600">
                      {row.played_at ? new Date(row.played_at).toLocaleDateString() : "-"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
