import { useEffect, useState } from "react";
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
<<<<<<< HEAD
=======
  const [, setFeuds] = useState([]);
>>>>>>> 14f33dcdec29743033efbacd6b1fb2616712ed46
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [winners, setWinners] = useState([]);
  const [loadingWinners, setLoadingWinners] = useState(false);
  const [winnersError, setWinnersError] = useState(null);
  const [expandedFeudId, setExpandedFeudId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadFeuds() {
      setLoading(true);
      setError(null);
      try {
        const res = await feudGetList({ per_page: 100 });
        const list = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
        
        // Filter only completed/ended feuds with winners
        const completedFeuds = list.filter(feud => 
          feud.status === 'completed' || 
          feud.status === 'ended' || 
          feud.winner_user_id != null
        );
        
        if (!cancelled) {
          setLoadingWinners(true);
          setWinnersError(null);
          try {
            const sorted = [...completedFeuds].sort((a, b) => {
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

  const toggleDetails = (feudId) => {
    setExpandedFeudId(expandedFeudId === feudId ? null : feudId);
  };

  if (loading) return <Loading />;
  if (error) return <ErrorAlert error={error} />;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">Winners</h1>
      <p className="text-sm text-gray-600 mb-8">View completed feuds and their winners. Click "Details" to see winner registration information.</p>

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
            const isExpanded = expandedFeudId === feud_id;

            return (
              <div key={`${feud_id}-${winner.user_id}`} className="rounded-lg bg-white shadow-sm border border-gray-200 overflow-hidden">
                {/* Feud Summary */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          Feud #{feud_id}
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 uppercase">
                          {feud_status}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1">{feud_title || "Untitled feud"}</h3>
                      <div className="flex items-center gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Winner: </span>
                          <span className="font-semibold text-gray-900">
                            {winner.full_name || winner.username || `User #${winner.user_id}`}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">Best time: </span>
                          <span className="font-bold text-orange-600">{formatTime(winner.best_time_ms)}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleDetails(feud_id)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-orange-500 rounded-lg hover:bg-orange-600 transition-colors"
                    >
                      {isExpanded ? "Hide Details" : "View Details"}
                      <svg 
                        className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Winner Details - Collapsible */}
                {isExpanded && (
                  <div className="border-t border-gray-200 bg-gray-50 p-5">
                    <h4 className="text-sm font-semibold text-gray-900 mb-4">Winner Registration Information</h4>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Full Name</div>
                        <div className="text-sm font-semibold text-gray-900">
                          {winner.full_name || "N/A"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Username</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.username || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Email</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.email || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Phone</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.phone || "N/A"}</div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="text-xs font-medium text-gray-500 mb-1">Shipping Address</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.address || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Referral Code</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.referral_code || "N/A"}</div>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-gray-500 mb-1">Code Used</div>
                        <div className="text-sm font-semibold text-gray-900">{winner.referrer_code_used || "None"}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
