import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetList, feudGetWinnerResults } from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";

const formatTime = (ms) => {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const seconds = n / 1000;
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return `${minutes}m ${rem.toFixed(2)}s`;
  }
  return `${seconds.toFixed(2)}s`;
};

export default function Winners() {
  const { user } = useAuth();
  const [feuds, setFeuds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFeudId, setSelectedFeudId] = useState(null);
  const [standings, setStandings] = useState([]);
  const [winner, setWinner] = useState(null);
  const [loadingStandings, setLoadingStandings] = useState(false);
  const [standingsError, setStandingsError] = useState(null);

  const selectedFeud = useMemo(
    () => feuds.find((f) => String(f.id) === String(selectedFeudId)),
    [feuds, selectedFeudId]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadFeuds() {
      setLoading(true);
      setError(null);
      try {
        const res = await feudGetList({ seller_user_id: user?.id, per_page: 100 });
        const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
        if (!cancelled) {
          setFeuds(list);
          if (list.length && !selectedFeudId) setSelectedFeudId(list[0].id);
        }
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (user?.id) loadFeuds();
    return () => {
      cancelled = true;
    };
  }, [user?.id, selectedFeudId]);

  useEffect(() => {
    if (!selectedFeudId) return undefined;
    let cancelled = false;
    async function loadStandings() {
      setLoadingStandings(true);
      setStandingsError(null);
      setWinner(null);
      try {
        const res = await feudGetWinnerResults(selectedFeudId);
        const list = Array.isArray(res?.standings) ? res.standings : [];
        const winner = res?.winner || null;
        if (!cancelled) {
          setStandings(list);
          setWinner(winner);
        }
      } catch (e) {
        if (!cancelled) setStandingsError(e);
      } finally {
        if (!cancelled) setLoadingStandings(false);
      }
    }
    loadStandings();
    return () => {
      cancelled = true;
    };
  }, [selectedFeudId]);

  if (loading) return <Loading />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-orange-600">Winners</p>
          <h1 className="text-3xl font-bold text-gray-900">Feud standings</h1>
          <p className="text-sm text-gray-600 mt-2">
            Monitor live best times and identify your winners across feuds.
          </p>
        </div>
        <Link
          to="/create"
          className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
        >
          New Feud
        </Link>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1.2fr]">
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-900">Your feuds</h2>
          </div>
          <div className="max-h-[480px] overflow-y-auto divide-y divide-gray-100">
            {feuds.length === 0 && <div className="p-4 text-sm text-gray-500">No feuds yet.</div>}
            {feuds.map((feud) => {
              const active = String(feud.id) === String(selectedFeudId);
              return (
                <button
                  key={feud.id}
                  type="button"
                  onClick={() => setSelectedFeudId(feud.id)}
                  className={`w-full text-left p-4 flex flex-col gap-1 hover:bg-orange-50 ${
                    active ? "bg-orange-50" : "bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-gray-900">{feud.title}</span>
                    <span className="text-xs uppercase tracking-[0.15em] text-gray-500">{feud.status}</span>
                  </div>
                  <div className="text-xs text-gray-500">ID: {feud.id}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-4 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900">
              {selectedFeud ? selectedFeud.title : "Select a feud"}
            </h2>
            {selectedFeud && (
              <span className="text-xs uppercase tracking-[0.18em] text-gray-500">Live standings</span>
            )}
          </div>
          <div className="p-4">
            {loadingStandings && <Loading />}
            {!loadingStandings && standingsError && <ErrorAlert error={standingsError} />}
            {!loadingStandings && !standingsError && (
              <>
                {winner ? (
                  <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 mb-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-orange-600">Winner</p>
                    <div className="mt-2 text-lg font-semibold text-gray-900">
                      {winner.full_name || winner.username || `User #${winner.user_id}`}
                    </div>
                    <div className="mt-1 text-sm text-gray-700">Best time: {formatTime(winner.best_time_ms)}</div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <div className="text-xs text-gray-500">Email</div>
                      <div className="text-sm text-gray-900">{winner.email || "N/A"}</div>
                      <div className="text-xs text-gray-500">Phone</div>
                      <div className="text-sm text-gray-900">{winner.phone || "N/A"}</div>
                      <div className="text-xs text-gray-500">Address</div>
                      <div className="text-sm text-gray-900">{winner.address || "N/A"}</div>
                      <div className="text-xs text-gray-500">Referral code</div>
                      <div className="text-sm text-gray-900">{winner.referral_code || "N/A"}</div>
                      <div className="text-xs text-gray-500">Code used</div>
                      <div className="text-sm text-gray-900">{winner.referrer_code_used || "None"}</div>
                    </div>
                  </div>
                ) : (
                  <div className="mb-4 text-sm text-gray-500">
                    No winner recorded yet. This will populate once the feud ends and the top entry is saved.
                  </div>
                )}

                {standings.length === 0 ? (
                  <div className="text-sm text-gray-500">No attempts recorded yet.</div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-gray-100">
                    <div className="grid grid-cols-5 bg-gray-50 text-xs font-semibold text-gray-700 px-3 py-2">
                      <div>Rank</div>
                      <div>Player</div>
                      <div>Best time</div>
                      <div>User ID</div>
                      <div>Feud ID</div>
                    </div>
                    <div className="divide-y divide-gray-100">
                      {standings.map((row, idx) => (
                        <div key={`${row.user_id}-${idx}`} className="grid grid-cols-5 px-3 py-2 text-sm">
                          <div className="font-semibold text-gray-900">{row.rank ?? idx + 1}</div>
                          <div className="text-gray-900">{row.full_name || row.username || `User #${row.user_id}`}</div>
                          <div className="text-gray-800">{formatTime(row.best_time_ms)}</div>
                          <div className="text-gray-700">{row.user_id}</div>
                          <div className="text-gray-700">{row.feud_id}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
