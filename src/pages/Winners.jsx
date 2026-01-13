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
  const [winners, setWinners] = useState([]);
  const [loadingWinners, setLoadingWinners] = useState(false);
  const [winnersError, setWinnersError] = useState(null);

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
          // After feuds load, pull winners for each feud and sort newest first
          setLoadingWinners(true);
          setWinnersError(null);
          try {
            const sorted = [...list].sort((a, b) => {
              const aTime = a?.created_at ? new Date(a.created_at).getTime() : 0;
              const bTime = b?.created_at ? new Date(b.created_at).getTime() : 0;
              return bTime - aTime || (Number(b.id) - Number(a.id));
            });
            const results = await Promise.all(
              sorted.map(async (feud) => {
                try {
                  const res = await feudGetWinnerResults(feud.id);
                  if (res?.winner) {
                    return {
                      feud_id: feud.id,
                      feud_title: feud.title,
                      feud_status: feud.status,
                      winner: res.winner,
                    };
                  }
                  return null;
                } catch (_) {
                  return null;
                }
              })
            );
            const filtered = results.filter(Boolean);
            if (!cancelled) setWinners(filtered);
          } catch (e) {
            if (!cancelled) setWinnersError(e);
          } finally {
            if (!cancelled) setLoadingWinners(false);
          }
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
  }, [user?.id]);

  if (loading) return <Loading />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">

      <h1 className="text-2xl font-bold text-gray-900 mb-4">Latest Feuds winners</h1>

      <div className="mt-8 space-y-4">
        {loadingWinners && <Loading />}
        {!loadingWinners && winnersError && <ErrorAlert error={winnersError} />}
        {!loadingWinners && !winnersError && winners.length === 0 && (
          <div className="rounded-lg bg-white shadow-sm p-4 text-sm text-gray-500">No winners recorded yet.</div>
        )}
        {!loadingWinners &&
          !winnersError &&
          winners.map((entry) => {
            const { feud_id, feud_title, feud_status, winner } = entry;
            return (
              <div key={`${feud_id}-${winner.user_id}`} className="rounded-lg bg-white shadow-sm p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-orange-600">Feud #{feud_id}</p>
                    <h3 className="text-lg font-semibold text-gray-900">{feud_title || "Untitled feud"}</h3>
                    <p className="text-xs uppercase tracking-[0.15em] text-gray-500 mt-1">{feud_status}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Best time</p>
                    <p className="text-2xl font-bold text-gray-900">{formatTime(winner.best_time_ms)}</p>
                  </div>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="text-xs text-gray-500">Winner</div>
                    <div className="text-sm font-semibold text-gray-900">
                      {winner.full_name || winner.username || `User #${winner.user_id}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Username</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.username || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Email</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.email || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Phone</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.phone || "N/A"}</div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-xs text-gray-500">Address</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.address || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Referral code</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.referral_code || "N/A"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Code used</div>
                    <div className="text-sm font-semibold text-gray-900">{winner.referrer_code_used || "None"}</div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
