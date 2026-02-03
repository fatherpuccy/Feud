import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGetList, gameLibraryList } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { formatMoney } from "../lib/money";

const formatDateTime = (value) => {
  if (!value) return "TBA";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString();
};

const getMediaThumb = (media) => {
  if (!media) return null;
  if (Array.isArray(media)) {
    for (const item of media) {
      const url = resolveImageUrl(item);
      if (url) return url;
    }
  }
  return resolveImageUrl(media);
};

export default function Feuds() {
  const [items, setItems] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [gameLoading, setGameLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [gameFilter, setGameFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const statusOptions = [
    "all",
    "active",
      "completed",
      "cancelled",
  ];

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = { page: 1, per_page: 50 };
        if (statusFilter !== "all") params.status = statusFilter;
        if (gameFilter !== "all") params.game_id = gameFilter;
        const res = await feudGetList(params);
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setItems(list);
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
  }, [statusFilter, gameFilter]);

  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      setGameLoading(true);
      try {
        const res = await gameLibraryList({ status: "active", page: 1, per_page: 100 });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setGames(list);
      } finally {
        if (!cancelled) setGameLoading(false);
      }
    }
    loadGames();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return items;
    return items.filter((feud) => {
      const title = `${feud?.title || ""}`.toLowerCase();
      const desc = `${feud?.description || ""}`.toLowerCase();
      return title.includes(term) || desc.includes(term);
    });
  }, [items, searchTerm]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-orange-600">Feud Marketplace</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Live and Upcoming Feuds</h1>
          <p className="text-sm text-gray-600 mt-2">
            Choose a feud, buy access, and post your best time in the 24 hour window.
          </p>
        </div>
        <Link
          to="/create"
          className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
        >
          Create a Feud
        </Link>
      </div>

      {error && <div className="mt-6"><ErrorAlert error={error} /></div>}
      {loading && <Loading />}

      {!loading && (
        <>
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === status
                      ? "border-orange-500 bg-orange-50 text-orange-700"
                      : "border-gray-200 text-gray-600 hover:border-orange-200"
                  }`}
                >
                  {status === "all" ? "all" : status.replace(/_/g, " ")}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={gameFilter}
                onChange={(event) => setGameFilter(event.target.value)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700"
                disabled={gameLoading}
              >
                <option value="all">All games</option>
                {games.map((game) => (
                  <option key={game.id} value={game.id}>
                    {game.title}
                  </option>
                ))}
              </select>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by title or description"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 sm:w-64"
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((feud) => {
            const thumb = getMediaThumb(feud?.item_media);
            const status = feud?.status || "unknown";
            const feudPath = feud?.slug || feud?.id;
            return (
              <Link
                key={feud?.id}
                to={`/feud/${feudPath}`}
                className="group rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm hover:shadow-md transition"
              >
                <div className="relative h-44 bg-white">
                  {thumb ? (
                    <img src={thumb} alt={feud?.title || "Feud item"} className="absolute inset-0 h-full w-full object-cover" />
                  ) : null}
                  <div className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-gray-700">
                    {status}
                  </div>
                </div>
                <div className="p-4">
                  <div className="text-lg font-semibold text-gray-900 truncate">{feud?.title || "Untitled feud"}</div>
                  <div className="text-sm text-gray-600 line-clamp-2 mt-1">{feud?.description || "No description yet."}</div>
                  <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
                    <span>Starts: {formatDateTime(feud?.start_time)}</span>
                    <span>
                      Entry:{" "}
                      {formatMoney(feud?.entry_fee_amount ?? 0, feud?.entry_fee_currency || "usd")}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
          {!filteredItems.length && (
            <div className="text-sm text-gray-600">No feuds available yet.</div>
          )}
        </div>
        </>
      )}
    </div>
  );
}
