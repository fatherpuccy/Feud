import { useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import GameCard from "../components/GameCard";
import { 
  feudGamingPlatformGetActiveGamesGET,
  feudGamingPlatformGetUpcomingGamesGET,
  SERVICE_BASE_URL,
} from "../api/feudgamingplatformService";

export default function Home() {
  const [active, setActive] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let intervalId = null;

    async function run({ showSpinner } = {}) {
      if (showSpinner) setLoading(true);
      setError(null);
      try {
        const loadUpcoming = (async () => {
          let list = null;
          try {
            const url = String(SERVICE_BASE_URL).replace(/\/$/, "") + "/get_upcoming_games";
            const r = await fetch(url, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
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
            const url = String(SERVICE_BASE_URL).replace(/\/$/, "") + "/get_active_games";
            const r = await fetch(url, { method: "GET", credentials: "omit", headers: { Accept: "application/json" } });
            if (r.ok) list = await r.json();
          } catch (_) {}
          if (!list) {
            try { list = await feudGamingPlatformGetActiveGamesGET(); } catch (_) {}
          }
          return list;
        })();

        const [uList, aList] = await Promise.all([loadUpcoming, loadActive]);

        const uItems = Array.isArray(uList) ? uList : (uList?.items ?? []);
        const aItems = Array.isArray(aList) ? aList : (aList?.items ?? []);
        if (!cancelled) {
          setActive(Array.isArray(aItems) ? aItems : []);
          setUpcoming(Array.isArray(uItems) ? uItems : []);
        }
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    run({ showSpinner: true });
    intervalId = setInterval(() => run({ showSpinner: false }), 30000);
    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4 text-primary-800">Featured Games</h1>
      {error && <ErrorAlert error={error} />}
      {loading && <Loading />}

      {!loading && (
        <>
          <section className="mt-6">
            <h2 className="text-lg font-medium mb-3">Active</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {active.map((g) => (
                <GameCard key={g.id || g.game_id} game={g} />
              ))}
              {!active.length && <div className="text-gray-500">No active games.</div>}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-medium mb-3">Upcoming</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcoming.map((g) => (
                <GameCard key={(g.id || g.game_id) + "u"} game={g} />
              ))}
              {!upcoming.length && <div className="text-gray-500">No upcoming games.</div>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
