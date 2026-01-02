import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { gameLibraryList, feudCreate } from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";

export default function CreateFeud() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [gameId, setGameId] = useState("");
  const [files, setFiles] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      setLoading(true);
      setError(null);
      try {
        const res = await gameLibraryList({ status: "active", page: 1, per_page: 100 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setGames(list);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadGames();
    return () => {
      cancelled = true;
    };
  }, []);

  const canSubmit = useMemo(() => {
    return title.trim() && description.trim() && startTime && gameId && !saving;
  }, [title, description, startTime, gameId, saving]);

  const handleFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setFiles(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      const payload = new FormData();
      payload.append("title", title.trim());
      payload.append("description", description.trim());
      payload.append("game_id", String(gameId));
      payload.append("start_time", new Date(startTime).toISOString());
      files.forEach((file) => payload.append("item_media", file));

      const created = await feudCreate(payload);
      const id = created?.id ?? created?.feud_id ?? created?.data?.id;
      if (id) {
        navigate(`/feud/${id}`);
      } else {
        navigate("/feuds");
      }
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="text-xs uppercase tracking-[0.3em] text-orange-600">Create</div>
      <h1 className="text-3xl font-bold text-gray-900 mt-2">Create a Feud</h1>
      <p className="text-sm text-gray-600 mt-2">
        Add item details, pick a game, and schedule the 24 hour feud window.
      </p>
      <div className="mt-4 rounded-lg border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-800">
        Entry fee defaults to $6 and the play window runs 24 hours from your start time.
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div>
            <label className="block text-sm font-medium text-gray-700">Item title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
              placeholder="PlayStation 5 bundle"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Item description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
              placeholder="Describe condition, included items, and delivery details."
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Item photos or videos</label>
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleFiles}
              className="mt-1 block w-full text-sm text-gray-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Start time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Game</label>
              <select
                value={gameId}
                onChange={(e) => setGameId(e.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                required
              >
                <option value="">Select a game</option>
                {games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4">
            <Link to="/feuds" className="text-orange-600 hover:underline text-sm">
              Back to Feuds
            </Link>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Feud"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
