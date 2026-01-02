import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetById, feudSubmitAttempt, gameLibraryGetById } from "../api/feudMarketplaceService";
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

const parseCompletionTime = (data) => {
  if (typeof data === "string") {
    const lower = data.toLowerCase();
    if (lower.includes("time")) {
      const match = data.match(/time(?:ms)?=([0-9]+)/i);
      if (match) return Number(match[1]);
    }
  }
  if (data && typeof data === "object") {
    const candidates = [data.timeMs, data.time_ms, data.time, data.duration, data.completion_time, data.completionTime];
    for (const value of candidates) {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
};

export default function FeudPlay() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const iframeRef = useRef(null);
  const startRef = useRef(null);
  const [feud, setFeud] = useState(null);
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lastTime, setLastTime] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const feudData = await feudGetById(id);
      setFeud(feudData);
      if (feudData?.game_id) {
        const gameData = await gameLibraryGetById(feudData.game_id);
        setGame(gameData);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    if (!game?.play_url) return;
    const handler = async (event) => {
      const iframeWin = iframeRef.current?.contentWindow;
      if (iframeWin && event.source !== iframeWin) return;
      const timeMs = parseCompletionTime(event?.data);
      if (!timeMs) return;
      await submitAttempt(timeMs);
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [game?.play_url, user]);

  const canPlay = useMemo(() => {
    if (!user) return false;
    if (!feud) return false;
    return feud.status === "active";
  }, [user, feud]);

  const submitAttempt = async (timeMs) => {
    if (!Number.isFinite(timeMs) || timeMs <= 0) return;
    setSubmitting(true);
    setError(null);
    setSuccess("");
    try {
      const entry = await feudSubmitAttempt(id, { time_ms: Math.round(timeMs) });
      setLastTime(entry?.best_time_ms ?? timeMs);
      setSuccess("Attempt submitted. Your best time has been updated.");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStart = () => {
    startRef.current = Date.now();
    setSuccess("");
  };

  const handleManualSubmit = async () => {
    if (!startRef.current) return;
    const elapsed = Date.now() - startRef.current;
    await submitAttempt(elapsed);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 text-sm text-gray-500">
        <Link to={`/feud/${id}`} className="hover:text-orange-600">Feud</Link>
        <span>/</span>
        <span>Play</span>
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && feud && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Play</div>
                <h1 className="text-xl font-semibold text-gray-900">{feud.title}</h1>
              </div>
              <Link
                to={`/feud/${id}`}
                className="text-sm font-semibold text-gray-600 hover:text-orange-600"
              >
                Back to feud
              </Link>
            </div>

            <div className="p-4">
              {!user && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Please log in to play this feud.
                </div>
              )}
              {user && feud.status !== "active" && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
                  This feud is not active yet. You can only play during the live 24 hour window.
                </div>
              )}
              {user && canPlay && (
                <>
                  {game?.play_url ? (
                    <div className="relative mt-4 overflow-hidden rounded-xl border border-gray-200">
                      <iframe
                        ref={iframeRef}
                        title="feud-play"
                        src={game.play_url}
                        className="h-[520px] w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        onLoad={handleStart}
                      />
                    </div>
                  ) : (
                    <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-600">
                      No playable URL is configured for this game.
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleManualSubmit}
                      disabled={submitting}
                      className="inline-flex items-center rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Submit best time
                    </button>
                    <p className="text-xs text-gray-500">Use if the game does not send a completion signal.</p>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs uppercase tracking-[0.25em] text-gray-500">Your best time</div>
              <div className="mt-2 text-3xl font-semibold text-gray-900">{formatTimeMs(lastTime)}</div>
              <div className="text-xs text-gray-500 mt-1">Best attempt only counts toward the leaderboard.</div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="text-xs uppercase tracking-[0.25em] text-gray-500">Game</div>
              <div className="mt-2 text-lg font-semibold text-gray-900">{game?.title || "Game"}</div>
              <p className="mt-2 text-sm text-gray-600">
                Complete the game as fast as possible. Your shortest time is the only one that matters.
              </p>
            </div>

            {success && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {success}
              </div>
            )}
            {submitting && <Loading />}
          </div>
        </div>
      )}
    </div>
  );
}
