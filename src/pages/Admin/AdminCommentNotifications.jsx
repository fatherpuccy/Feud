import { useCallback, useEffect, useState } from "react";
import { adminListCommentNotifications, adminReplyToComment } from "../../api/adminService";

const STATUS_TABS = [
  { value: "unanswered", label: "Unanswered" },
  { value: "answered", label: "Answered" },
  { value: "all", label: "All" },
];

const AUTO_REFRESH_MS = 30000;

function formatDate(value) {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString();
  } catch (_) {
    return "";
  }
}

// Highlights the "@feud"/"@Feud" mention that flagged this comment, so an
// admin scanning the list can spot it in context rather than re-reading the
// whole message to find it.
function MessageWithMention({ message }) {
  const text = String(message || "");
  const parts = text.split(/(@feud)/i);
  return (
    <>
      {parts.map((part, i) =>
        /^@feud$/i.test(part) ? (
          <span key={i} className="font-semibold text-orange-600">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function AdminCommentNotifications() {
  const [status, setStatus] = useState("unanswered");
  const [items, setItems] = useState([]);
  const [unansweredCount, setUnansweredCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [openId, setOpenId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyBusyId, setReplyBusyId] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    if (!silent) setError("");
    try {
      const data = await adminListCommentNotifications({ status, page: 1, perPage: 50 });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setUnansweredCount(Number(data?.unanswered_count) || 0);
    } catch (err) {
      if (!silent) setError(err?.message || "Failed to load flagged questions.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => load({ silent: true }), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const toggleOpen = (id) => {
    setOpenId((current) => (current === id ? null : id));
    setReplyDraft("");
    setSuccess("");
  };

  const submitReply = async (commentId) => {
    const message = replyDraft.trim();
    if (!message) return;
    setReplyBusyId(commentId);
    setError("");
    setSuccess("");
    try {
      await adminReplyToComment({ commentId, message });
      setSuccess("Reply posted.");
      setOpenId(null);
      setReplyDraft("");
      await load({ silent: true });
    } catch (err) {
      setError(err?.message || "Failed to post reply.");
    } finally {
      setReplyBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-gray-900">@Feud Questions</h2>
          {unansweredCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[11px] font-semibold">
              {unansweredCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => load()}
          className="text-xs px-3 py-1 rounded border border-gray-300"
        >
          Refresh
        </button>
      </div>

      <div className="flex items-center gap-1 mb-4">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={`text-xs px-3 py-1.5 rounded border ${
              status === tab.value
                ? "border-orange-500 bg-orange-50 text-orange-700 font-medium"
                : "border-gray-300 text-gray-600"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      {success && <div className="text-sm text-emerald-600 mb-3">{success}</div>}

      {loading ? (
        <div className="text-sm text-gray-600">Loading…</div>
      ) : items.length === 0 ? (
        <div className="text-sm text-gray-600">
          {status === "unanswered" ? "No unanswered @Feud questions." : "Nothing here yet."}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((c) => {
            const open = openId === c.id;
            const alreadyAnswered = Boolean(c.admin_reply_message);
            return (
              <div key={c.id} className="border border-gray-200 rounded-md p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-gray-900">
                    {c.player_username_snapshot || "Player"}
                  </div>
                  <div className="text-[11px] text-gray-400">{formatDate(c.created_at)}</div>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {c.feud_title_snapshot && (
                    <a
                      href={c.feud_slug_snapshot ? `/feud/${c.feud_slug_snapshot}` : undefined}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-600 underline"
                    >
                      {c.feud_title_snapshot}
                    </a>
                  )}
                  {c.feud_slug_snapshot && (
                    <a
                      href={`/feud/${c.feud_slug_snapshot}?commentId=${encodeURIComponent(c.id)}#ask-host`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-gray-500 underline"
                    >
                      View on Feud
                    </a>
                  )}
                </div>

                {/* A reply shows what it answers, so it can be read in context. */}
                {c.parent && (
                  <div className="mt-2 text-xs text-gray-500 border-l-2 border-gray-200 pl-2">
                    {c.parent.admin_reply_message ? (
                      <>
                        Reply to the Feud answer on {c.parent.author_username || "a player"}&apos;s comment:{" "}
                        <span className="text-gray-700">{c.parent.admin_reply_message}</span>
                      </>
                    ) : (
                      <>
                        Reply to {c.parent.author_username || "a comment"}:{" "}
                        <span className="text-gray-700">
                          {c.parent.is_deleted ? "[deleted]" : c.parent.message}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <p className="mt-2 text-sm text-gray-800 whitespace-pre-wrap">
                  <MessageWithMention message={c.message} />
                </p>

                {c.host_reply_message && (
                  <div className="mt-2 text-xs text-gray-500 border-l-2 border-gray-200 pl-2">
                    Host already replied: {c.host_reply_message}
                  </div>
                )}

                {alreadyAnswered ? (
                  <div className="mt-2 text-xs text-orange-700 border-l-2 border-orange-300 pl-2">
                    Answered by {c.admin_username_snapshot || "an admin"}
                    {c.admin_reply_at ? ` on ${formatDate(c.admin_reply_at)}` : ""}: {c.admin_reply_message}
                  </div>
                ) : (
                  <div className="mt-3">
                    {!open ? (
                      <button
                        type="button"
                        onClick={() => toggleOpen(c.id)}
                        className="text-xs px-3 py-1 rounded border border-orange-300 text-orange-700"
                      >
                        Reply as Feud
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <textarea
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          rows={3}
                          placeholder="Answer this question as the platform..."
                          className="w-full text-sm border border-gray-300 rounded-md p-2"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => submitReply(c.id)}
                            disabled={replyBusyId === c.id || !replyDraft.trim()}
                            className="text-xs px-3 py-1 rounded bg-orange-600 text-white disabled:opacity-50"
                          >
                            {replyBusyId === c.id ? "Posting..." : "Post reply"}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleOpen(c.id)}
                            className="text-xs px-3 py-1 rounded border border-gray-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
