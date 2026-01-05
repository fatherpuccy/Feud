import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { useAuth } from "../hooks/useAuth";
import { feudGetList } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";

const STATUS_FILTERS = [
  { id: "upcoming", label: "Upcoming", statuses: ["scheduled"] },
  { id: "active", label: "Active", statuses: ["active"] },
  { id: "closed", label: "Closed", statuses: ["ended", "completed", "cancelled", "disputed", "refunded"] },
];

const formatDateTime = (value) => {
  if (!value) return "TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return date.toLocaleString();
};

export default function Profile() {
  const { user, loading, refresh } = useAuth();
  const [filter, setFilter] = useState(STATUS_FILTERS[0]);
  const [feuds, setFeuds] = useState([]);
  const [loadingFeuds, setLoadingFeuds] = useState(false);
  const [error, setError] = useState(null);
  const [menuOpenId, setMenuOpenId] = useState(null);

  useEffect(() => {
    if (!user && !loading) refresh();
  }, [user, loading, refresh]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadFeuds() {
      setLoadingFeuds(true);
      setError(null);
      try {
        const results = await Promise.all(
          filter.statuses.map((status) => feudGetList({ seller_user_id: user.id, status, page: 1, per_page: 50 }))
        );
        const merged = results.flatMap((res) => (Array.isArray(res) ? res : res?.items ?? []));
        if (!cancelled) setFeuds(merged);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setLoadingFeuds(false);
      }
    }
    loadFeuds();
    return () => {
      cancelled = true;
    };
  }, [user, filter]);

  const profileImage = useMemo(() => resolveImageUrl(user?.profile_picture), [user?.profile_picture]);
  const username = useMemo(() => user?.username || user?.email || "", [user]);

  if (loading && !user) return <Loading />;

  return (
    <div className="mx-0 w-full px-4 sm:px-6 lg:px-8 py-10 bg-white">
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 overflow-hidden rounded-full border border-gray-200 bg-white">
          {profileImage ? (
            <img src={profileImage} alt={username || "Profile"} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">No photo</div>
          )}
        </div>
        <div className="text-lg font-semibold text-gray-900">@{username}</div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {STATUS_FILTERS.map((option) => {
          const isActive = option.id === filter.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                isActive ? "border-orange-500 bg-orange-50 text-orange-700" : "border-gray-200 text-gray-600"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {error && <ErrorAlert error={error} />}
        {loadingFeuds && <Loading />}
        {!loadingFeuds && feuds.length === 0 && (
          <div className="rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-600">
            No feuds found for this filter.
          </div>
        )}
        <div className="mt-4 divide-y divide-gray-200 border-t border-gray-200">
          {feuds.map((feud) => {
            const media = Array.isArray(feud.item_media) ? feud.item_media : [];
            const firstMedia = media.find(Boolean);
            const mediaUrl = firstMedia ? resolveImageUrl(firstMedia) : null;
            return (
              <div key={feud.id} className="relative py-4">
                <div className="flex gap-4 items-start">
                  <div className="h-16 w-24 overflow-hidden rounded-lg border border-gray-200 bg-white">
                    {mediaUrl ? (
                      <img src={mediaUrl} alt={feud.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-gray-400">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-[220px] pr-28">
                    <Link
                      to={`/feud/${feud.id}`}
                      className="text-sm font-semibold text-orange-500 hover:text-orange-600"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {feud.title}
                    </Link>
                    <div className="mt-1 text-xs text-gray-600">{feud.description}</div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-600">
                      <span>
                        <span className="font-semibold text-gray-700">Start:</span> {formatDateTime(feud.start_time)}
                      </span>
                      <span>
                        <span className="font-semibold text-gray-700">Entry fee:</span> ${feud.entry_fee_usd ?? "0"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="absolute top-3 right-4">
                  <button
                    type="button"
                    onClick={() => setMenuOpenId(menuOpenId === feud.id ? null : feud.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-gray-600 hover:bg-gray-100"
                    aria-label="Open feud actions"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {menuOpenId === feud.id && (
                    <div className="absolute right-0 mt-2 w-32 rounded-lg border border-gray-200 bg-white shadow-lg z-10">
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
                <div className="absolute bottom-3 right-4 text-right text-xs text-gray-600">
                  <div>
                    <span className="font-semibold text-gray-700">Players:</span>{" "}
                    {feud.players_count ?? 0}
                  </div>
                  <div className="mt-1">
                    <span className="font-semibold text-gray-700">Revenue:</span>{" "}
                    ${feud.revenue_usd ?? "0"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
