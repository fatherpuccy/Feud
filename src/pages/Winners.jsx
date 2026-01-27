import { useEffect, useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetMyWinners } from "../api/feudMarketplaceService";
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [winners, setWinners] = useState([]);
  const [expandedFeudId, setExpandedFeudId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadWinners() {
      setLoading(true);
      setError(null);
      try {
        const res = await feudGetMyWinners({ per_page: 100 });
        const items = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
        const mapped = items.map((row) => ({
          feud_id: row.feud_id,
          feud_title: row.feud_title,
          feud_status: row.feud_status,
          winner: {
            feud_player_id: row.feud_player_id,
            best_time_ms: row.best_time_ms,
            username: row.username,
            full_name: row.full_name,
            email: row.email,
            address: row.address,
            phone: row.phone,
            referral_code: row.referral_code,
            referrer_code_used: row.referrer_code_used,
          },
        }));
        if (!cancelled) setWinners(mapped);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (user?.id) loadWinners();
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
        {loading && <Loading />}
        {!loading && error && <ErrorAlert error={error} />}
        {!loading && !error && winners.length === 0 && (
          <div className="rounded-lg bg-white shadow-sm p-4 text-sm text-gray-500">No winners recorded yet.</div>
        )}
        {!loading &&
          !error &&
          winners.map((entry) => {
            const { feud_id, feud_title, feud_status, winner } = entry;
            const isExpanded = expandedFeudId === feud_id;

            return (
              <div key={`${feud_id}-${winner.feud_player_id || winner.user_id || "winner"}`} className="rounded-lg bg-white shadow-sm border border-gray-200 overflow-hidden">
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
                            {winner.full_name || winner.username || `Player #${winner.feud_player_id || winner.user_id}`}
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
