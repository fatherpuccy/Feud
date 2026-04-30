import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCheck, Clock, Inbox } from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { feudGamingPlatformHostCommentNotificationsGET } from "../api/feudgamingplatformService";
import { useAuth } from "../hooks/useAuth";

const truncate = (value, length = 120) => {
  const text = String(value || "").trim();
  if (text.length <= length) return text;
  return `${text.slice(0, Math.max(0, length - 1)).trim()}…`;
};

const TABS = [
  { id: "all", label: "All" },
  { id: "open", label: "Needs reply" },
  { id: "replied", label: "Replied" },
  { id: "followup", label: "Follow-ups" },
];

function timeAgo(timestamp) {
  if (!timestamp) return "";
  const ms = typeof timestamp === "number" && timestamp > 1e12 ? timestamp : Number(timestamp) * 1000;
  const diff = Date.now() - ms;
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 2_592_000_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function Notifications() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unaddressedCount, setUnaddressedCount] = useState(0);
  const [activeTab, setActiveTab] = useState("all");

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
      const commentItems = Array.isArray(response?.items) ? response.items : [];
      const followupItems = Array.isArray(response?.followup_items) ? response.followup_items : [];
      // Merge and sort all items newest-first
      const allItems = [...commentItems, ...followupItems].sort(
        (a, b) => new Date(b?.created_at || 0) - new Date(a?.created_at || 0)
      );
      setNotifications(allItems);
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

  const filtered = useMemo(() => {
    if (activeTab === "all") return notifications;
    if (activeTab === "followup") return notifications.filter((n) => String(n?.notification_type || "") === "followup");
    if (activeTab === "open") return notifications.filter((n) => {
      const status = String(n?.status || "").toLowerCase();
      return status !== "replied" && status !== "followup";
    });
    // replied
    return notifications.filter((n) => String(n?.status || "").toLowerCase() === "replied");
  }, [notifications, activeTab]);

  const followupCount = useMemo(
    () => notifications.filter((n) => String(n?.notification_type || "") === "followup").length,
    [notifications]
  );

  const repliedCount = useMemo(
    () => notifications.filter((n) => String(n?.status || "").toLowerCase() === "replied").length,
    [notifications]
  );

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="min-h-screen bg-neutral-50/80 px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl space-y-5">

        {/* Header */}
        <div className="flex items-end justify-between pb-1">
          <div>
            <h1 className="text-[1.65rem] font-bold tracking-tight text-neutral-900">
              Notifications
            </h1>
            <p className="mt-0.5 text-[13px] text-neutral-400">
              Player questions across your active Feuds
            </p>
          </div>
          {unaddressedCount > 0 && (
            <span className="mb-0.5 inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60" />
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-white" />
              </span>
              {unaddressedCount} awaiting reply
            </span>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 rounded-lg bg-neutral-100 p-1">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count =
              tab.id === "all" ? notifications.length :
              tab.id === "open" ? unaddressedCount :
              tab.id === "followup" ? followupCount :
              repliedCount;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 rounded-md px-3 py-2 text-[13px] font-medium transition-all ${
                  isActive
                    ? "bg-white text-neutral-900 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-700"
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1 py-px text-[10px] font-bold leading-none ${
                  isActive ? "bg-neutral-900 text-white" : "bg-neutral-200/80 text-neutral-500"
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {error && <ErrorAlert message={error} onRetry={loadNotifications} />}

        {/* List */}
        <div className="space-y-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-white py-20 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100">
                <Inbox className="h-5 w-5 text-neutral-400" />
              </div>
              <p className="mt-4 text-sm font-medium text-neutral-500">
                {activeTab === "open"
                  ? "All caught up — no questions waiting for a reply."
                  : activeTab === "replied"
                  ? "No replied questions yet."
                  : activeTab === "followup"
                  ? "No player follow-ups yet."
                  : "No player questions on your active Feuds yet."}
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const commentId = item?.id;
              const feudId = item?.feud_id;
              const feudSlug = item?.feud?.slug || item?.feud_slug_snapshot;
              const feudTitle = item?.feud?.title || item?.feud_title_snapshot || `Feud ${feudId}`;
              const isFollowup = String(item?.notification_type || "") === "followup";
              const isAddressed = !isFollowup && String(item?.status || "").toLowerCase() === "replied";
              const player = item?.player_username_snapshot || "Player";
              const initial = (player[0] || "?").toUpperCase();
              // For follow-ups, link to the parent comment thread
              const linkCommentId = isFollowup ? item?.parent_comment_id : commentId;

              return (
                <button
                  key={commentId || `${feudId}-${item?.created_at}`}
                  type="button"
                  onClick={() =>
                    window.open(
                      `/feud/${encodeURIComponent(feudSlug || feudId)}?commentId=${encodeURIComponent(linkCommentId)}#ask-host`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                  className={`group flex w-full items-start gap-3.5 rounded-xl border bg-white px-4 py-4 text-left transition-all hover:shadow-md sm:px-5 ${
                    isFollowup
                      ? "border-blue-200 ring-1 ring-blue-100"
                      : isAddressed
                      ? "border-neutral-200/80"
                      : "border-orange-200 ring-1 ring-orange-100"
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${
                      isFollowup
                        ? "bg-blue-50 text-blue-600"
                        : isAddressed
                        ? "bg-neutral-100 text-neutral-500"
                        : "bg-orange-50 text-orange-600"
                    }`}
                  >
                    {initial}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-neutral-900">
                        {player}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        {timeAgo(item?.created_at)}
                      </span>
                      <span className="ml-auto flex shrink-0 items-center gap-1 pl-2">
                        {isFollowup ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                            Follow-up
                          </span>
                        ) : isAddressed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                            <CheckCheck className="h-3 w-3" />
                            Replied
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-600">
                            <Clock className="h-3 w-3" />
                            Awaiting
                          </span>
                        )}
                      </span>
                    </div>

                    <p className="mt-1 text-sm leading-snug text-neutral-600">
                      {truncate(item?.message, 160)}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-500">
                        {truncate(feudTitle, 50)}
                      </span>
                      <span className="flex items-center gap-1 text-[12px] font-medium text-neutral-400 opacity-0 transition-opacity group-hover:opacity-100">
                        View
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}