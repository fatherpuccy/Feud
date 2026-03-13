import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, MessageSquare, ChevronRight } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGamingPlatformHostCommentNotificationsGET } from "../api/feudgamingplatformService";
import { useAuth } from "../hooks/useAuth";

const truncate = (value, length = 120) => {
  const text = String(value || "").trim();
  if (text.length <= length) return text;
  return `${text.slice(0, Math.max(0, length - 1)).trim()}...`;
};

export default function Notifications() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unaddressedCount, setUnaddressedCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setUnaddressedCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await feudGamingPlatformHostCommentNotificationsGET({ query: { page: 1, per_page: 100 } });
      console.log("[Notifications] API response:", JSON.stringify(response, null, 2));

      setNotifications(Array.isArray(response?.items) ? response.items : []);
      setUnaddressedCount(Math.max(0, Number(response?.unaddressed_count || 0)));
    } catch (err) {
      console.error("[Notifications] API error:", err);
      setError(err?.message || "Unable to load notifications.");
      setNotifications([]);
      setUnaddressedCount(0);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadNotifications();
    const intervalId = setInterval(loadNotifications, 30000);
    return () => clearInterval(intervalId);
  }, [loadNotifications]);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-neutral-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col gap-4 rounded-2xl border border-black/10 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-neutral-900">Notifications</h1>
              <p className="mt-1 text-sm text-neutral-500">
                Ask the Host activity across your active Feuds.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-600">
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-2 text-xs text-white">
              {unaddressedCount}
            </span>
            Unaddressed
          </div>
        </div>

        {error && <ErrorAlert message={error} onRetry={loadNotifications} />}

        <div className="rounded-2xl border border-black/10 bg-white shadow-sm">
          {notifications.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-neutral-500">
              No Ask the Host notifications for your active Feuds right now.
            </div>
          ) : (
            <div className="divide-y divide-black/10">
              {notifications.map((item) => {
                const commentId = item?.id;
                const feudId = item?.feud_id;
                const feudSlug = item?.feud?.slug || item?.feud_slug_snapshot;
                const feudTitle = item?.feud?.title || item?.feud_title_snapshot || `Feud ${feudId}`;
                const isAddressed = String(item?.status || "").toLowerCase() === "replied";

                return (
                  <button
                    key={commentId || `${feudId}-${item?.created_at}`}
                    type="button"
                    onClick={() => navigate(`/feud/${encodeURIComponent(feudSlug || feudId)}?commentId=${encodeURIComponent(commentId)}#ask-host`)}
                    className="flex w-full flex-col gap-4 px-6 py-5 text-left transition-colors hover:bg-neutral-50 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-neutral-900">{feudTitle}</span>
                        <span className="text-xs uppercase tracking-widest text-neutral-400">Feud ID {feudId}</span>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${isAddressed ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                          {isAddressed ? "Addressed" : "Needs reply"}
                        </span>
                      </div>

                      <div className="mt-3 flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600">
                          <MessageSquare className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-neutral-800">
                            {item?.player_username_snapshot || "Player"}
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-neutral-500">
                            {truncate(item?.message, 160)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm font-medium text-neutral-500">
                      Open
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}