import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import { feudGetById, feudGetLeaderboard } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { useAuth } from "../hooks/useAuth";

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

const formatDateTime = (value) => {
  if (!value) return "TBA";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString();
};

const getMediaList = (media) => {
  if (!media) return [];
  const list = Array.isArray(media) ? media : [media];
  return list.map((item) => resolveImageUrl(item)).filter(Boolean);
};

export default function FeudDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [feud, setFeud] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const fetchFeud = useCallback(async () => {
    const data = await feudGetById(id);
    setFeud(data);
  }, [id]);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await feudGetLeaderboard(id, { page: 1, per_page: 25 });
      const list = Array.isArray(res) ? res : res?.items ?? [];
      setLeaderboard(list);
    } finally {
      setLeaderboardLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        await fetchFeud();
        await fetchLeaderboard();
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
  }, [fetchFeud, fetchLeaderboard]);

  useEffect(() => {
    if (!feud || feud.status !== "active") return undefined;
    const intervalId = setInterval(() => {
      fetchLeaderboard();
    }, 30000);
    return () => clearInterval(intervalId);
  }, [feud, fetchLeaderboard]);

  const bestEntry = leaderboard.length ? leaderboard[0] : null;
  const media = useMemo(() => getMediaList(feud?.item_media), [feud?.item_media]);
  const isWinner = user && feud && String(user.id) === String(feud.winner_user_id);
  const canConfirm = isWinner && ["pending_confirmation", "disputed"].includes(feud?.status);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <Link to="/feuds" className="hover:text-orange-600">Feuds</Link>
        <span>/</span>
        <span>{feud?.title || "Feud detail"}</span>
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && feud && (
        <>
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Feud</div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{feud.title}</h1>
              <p className="text-gray-600">{feud.description}</p>
              <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                <span>Status: {feud.status || "unknown"}</span>
                <span>Start: {formatDateTime(feud.start_time)}</span>
                <span>End: {formatDateTime(feud.end_time)}</span>
              </div>

              <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4">
                <div className="text-xs uppercase tracking-[0.25em] text-gray-500">Live best score</div>
                <div className="mt-2 text-3xl font-bold text-gray-900">
                  {bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {feud.status === "active" ? "Updates every 30 seconds while live." : "Live updates start when feud is active."}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      navigate("/login");
                      return;
                    }
                    setCheckoutOpen(true);
                  }}
                  className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
                >
                  Join Feud - $6
                </button>
                {feud.status === "active" && (
                  <Link
                    to={`/feud/${feud.id}/play`}
                    className="inline-flex items-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Play now
                  </Link>
                )}
                {canConfirm && (
                  <Link
                    to={`/feud/${feud.id}/confirm`}
                    className="inline-flex items-center rounded-lg border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    Confirm receipt
                  </Link>
                )}
                <Link
                  to="/feuds"
                  className="inline-flex items-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Back to Feuds
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {media.length ? (
                media.map((url, index) => (
                  <img
                    key={`${url}-${index}`}
                    src={url}
                    alt={`Item ${index + 1}`}
                    className="h-40 w-full rounded-xl object-cover border border-gray-200"
                  />
                ))
              ) : (
                <div className="col-span-2 h-40 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-sm text-gray-500">
                  No media uploaded yet.
                </div>
              )}
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900">Leaderboard</h2>
            {leaderboardLoading && <Loading />}
            {!leaderboardLoading && (
              <div className="mt-4 rounded-xl border border-gray-200 bg-white">
                <div className="grid grid-cols-3 px-4 py-3 text-xs font-semibold text-gray-500 border-b">
                  <div>Rank</div>
                  <div>User</div>
                  <div>Best Time</div>
                </div>
                {leaderboard.length === 0 ? (
                  <div className="p-4 text-sm text-gray-600">No attempts yet.</div>
                ) : (
                  leaderboard.slice(0, 10).map((entry, idx) => (
                    <div key={entry.id || idx} className="grid grid-cols-3 px-4 py-3 text-sm text-gray-900 border-b last:border-b-0">
                      <div>#{idx + 1}</div>
                      <div>User #{entry.user_id}</div>
                      <div>{formatTimeMs(entry.best_time_ms)}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </>
      )}

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        onPurchased={() => {
          setCheckoutOpen(false);
        }}
      />
    </div>
  );
}
