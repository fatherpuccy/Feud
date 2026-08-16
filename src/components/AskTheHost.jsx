import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, BadgeCheck } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { BeanheadAvatar } from "./BeanheadAvatar";

const NAME_COLORS = [
  "text-red-500",
  "text-blue-500",
  "text-green-500",
  "text-amber-600",
  "text-pink-500",
  "text-indigo-500",
  "text-teal-500",
  "text-orange-500",
  "text-cyan-600",
];

function getTimeAgo(timestamp, copy) {
  if (!timestamp) return "";

  const date = new Date(timestamp);
  const now = new Date();
  const timeDifference = now.getTime() - date.getTime();

  const seconds = Math.floor(timeDifference / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(months / 12);

  if (seconds < 60) return copy?.askHostJustNow || "Just now";
  if (minutes < 60) return (copy?.askHostMinAgo || "{n} min ago").replace("{n}", minutes);
  if (hours < 24) return (copy?.askHostHrAgo || "{n} hr ago").replace("{n}", hours);
  if (days < 30) return days === 1
    ? (copy?.askHostDayAgo || "{n} day ago").replace("{n}", days)
    : (copy?.askHostDaysAgo || "{n} days ago").replace("{n}", days);
  if (months < 12) return (copy?.askHostMoAgo || "{n} mo ago").replace("{n}", months);
  return (copy?.askHostYrAgo || "{n} yr ago").replace("{n}", years);
}

function useNameColor() {
  const registryRef = useRef(new Map());

  return (name) => {
    const key = String(name || "Anonymous");
    const existing = registryRef.current.get(key);
    if (existing) return existing;

    const used = new Set(registryRef.current.values());
    const available = NAME_COLORS.filter((color) => !used.has(color));
    const source = available.length ? available : NAME_COLORS;
    const nextColor = source[Math.floor(Math.random() * source.length)];
    registryRef.current.set(key, nextColor);
    return nextColor;
  };
}

function normalizeComment(comment, hostUser, copy) {
  const hostReply = String(comment?.host_reply_message || "").trim();
  const adminReply = String(comment?.admin_reply_message || "").trim();
  const rawFollowups = Array.isArray(comment?.followups) ? comment.followups : [];

  const hostReplyEntry = hostReply
    ? [
        {
          id: `host-reply-${comment?.id}`,
          content: hostReply,
          createdAt: comment?.host_replied_at || comment?.updated_at || comment?.created_at || null,
          isFollowup: false,
          user: {
            id: String(hostUser?.id || "host"),
            name: String(hostUser?.username || hostUser?.name || "Host").replace(/^@/, ""),
            isHost: true,
            avatarUrl: hostUser?.avatar || null,
          },
        },
      ]
    : [];

  // The platform's own answer. Posted by a feud_admin and allowed on any feud,
  // so it is never tied to the host account.
  const adminReplyEntry = adminReply
    ? [
        {
          id: `admin-reply-${comment?.id}`,
          content: adminReply,
          createdAt: comment?.admin_reply_at || null,
          isFollowup: false,
          user: {
            id: "feud-admin",
            name: String(comment?.admin_username_snapshot || copy?.askHostAdminName || "Feud").replace(/^@/, ""),
            isAdmin: true,
            avatarUrl: null,
          },
        },
      ]
    : [];

  const followupEntries = rawFollowups.map((fu) => ({
    id: `followup-${fu?.id}`,
    content: fu?.message || "",
    createdAt: fu?.created_at || null,
    isFollowup: true,
    user: {
      id: String(fu?.feud_player_id ?? "anonymous"),
      name: fu?.player_username_snapshot || (copy?.askHostPlayer || "Player"),
      isHost: false,
      avatarUrl: null,
    },
  }));

  return {
    id: String(comment?.id ?? crypto.randomUUID()),
    content: comment?.message || comment?.content || "",
    createdAt: comment?.created_at || comment?.createdAt || null,
    playerId: String(comment?.feud_player_id ?? comment?.player_id ?? "anonymous"),
    hasHostReply: hostReply.length > 0,
    hasAdminReply: adminReply.length > 0,
    hasFollowup: rawFollowups.length > 0,
    user: {
      id: String(comment?.feud_player_id ?? comment?.user?.id ?? comment?.player_id ?? comment?.id ?? "anonymous"),
      name: comment?.player_username_snapshot || comment?.user?.name || comment?.username || (copy?.askHostPlayer || "Player"),
      isHost: false,
      avatarUrl: null,
    },
    replies: sortByCreatedAt([...hostReplyEntry, ...adminReplyEntry, ...followupEntries]),
  };
}

// Oldest first, so an official answer lands wherever it was actually written
// in the thread. Entries with no timestamp keep their original order.
function sortByCreatedAt(entries) {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const aTime = a.entry.createdAt ? new Date(a.entry.createdAt).getTime() : null;
      const bTime = b.entry.createdAt ? new Date(b.entry.createdAt).getTime() : null;
      if (aTime == null || bTime == null || aTime === bTime) return a.index - b.index;
      return aTime - bTime;
    })
    .map(({ entry }) => entry);
}

// Fixed seed for host accounts that have no profile picture — always the same BeanHead.
const HOST_FALLBACK_SEED = "__host_no_picture__";

// The platform speaks with the Feud mark. Same URL as the page favicon, so the
// browser already has it cached.
const ADMIN_AVATAR_SRC = "/favicon.ico";

function UserIcon({ user, size = 24 }) {
  if (user?.isAdmin) {
    return (
      <img
        src={ADMIN_AVATAR_SRC}
        alt=""
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  if (user?.isHost) {
    if (user.avatarUrl) {
      return (
        <img
          src={user.avatarUrl}
          alt=""
          className="shrink-0 rounded-full object-cover"
          style={{ width: size, height: size }}
        />
      );
    }
    return <BeanheadAvatar seed={HOST_FALLBACK_SEED} size={size} />;
  }
  return <BeanheadAvatar seed={user?.id} size={size} />;
}

function CardLayout({ data, className, colorForName, copy, children }) {
  const { user, createdAt } = data;

  return (
    <div className={cn("rounded-md border border-neutral-200 bg-white px-4 py-3", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-sm">
            <UserIcon user={user} size={24} />
            <span className="flex items-center gap-1">
              <p className={cn("font-medium", colorForName(user?.name))}>{user?.name || (copy?.askHostAnonymous || "Anonymous")}</p>
              {user?.isHost && <BadgeCheck className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />}
              {user?.isAdmin && <BadgeCheck className="h-3.5 w-3.5 text-orange-500 flex-shrink-0" />}
            </span>
            <div className="h-1 w-1 rounded-full bg-neutral-300" />
            <p className="text-neutral-500">{getTimeAgo(createdAt, copy)}</p>
          </div>
          <div className="px-1 py-3 text-sm text-neutral-700">{children}</div>
        </div>
      </div>
    </div>
  );
}

function ReplyCard({ data, colorForName, copy }) {
  return (
    <CardLayout
      data={data}
      colorForName={colorForName}
      copy={copy}
      className="bg-neutral-50"
    >
      <p>{data.content}</p>
    </CardLayout>
  );
}

function SkeletonCard({ isReply }) {
  return (
    <div className="rounded-md border border-neutral-200 px-4 py-3">
      <div className="flex items-center gap-2 text-sm">
        <div className="h-4 w-24 animate-pulse rounded bg-neutral-200" />
        <div className="h-1 w-1 rounded-full bg-neutral-200" />
        <div className="h-4 w-12 animate-pulse rounded bg-neutral-200" />
      </div>
      <div className="px-1 py-3">
        <div className="mb-2 h-3.5 w-2/3 animate-pulse rounded bg-neutral-200" />
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-neutral-200" />
      </div>
      {!isReply && <div className="h-3.5 w-16 animate-pulse rounded bg-neutral-200" />}
    </div>
  );
}

// Matches "@feud"/"@Feud" only once it's a complete token — a trailing
// space, punctuation, or end of input — so "@feudville" never lights up and
// the highlight lands right as the player finishes typing it, same as the
// backend's own detection at submit time.
const MENTION_PATTERN = /(@feud\b)/gi;

function CommentForm({ onSubmit, canComment, submitting, copy }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);
  const overlayRef = useRef(null);

  const handleSubmit = async () => {
    const content = value.trim();
    if (!content || !canComment) return;

    await onSubmit(content);
    setValue("");
  };

  const syncOverlayScroll = () => {
    if (overlayRef.current && textareaRef.current) {
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const highlightedParts = value.split(MENTION_PATTERN);

  return (
    <div className="w-full space-y-2">
      <div className="relative">
        {/* Sits directly on top of the textarea and repaints its text with
            the "@feud" span colored in — everywhere else is transparent, so
            the textarea's own (visible) text shows through underneath. */}
        <div
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words rounded-md border border-transparent px-3 py-2 text-sm"
        >
          {highlightedParts.map((part, i) =>
            /^@feud$/i.test(part) ? (
              <span key={i} className="font-semibold text-orange-500">
                {part}
              </span>
            ) : (
              <span key={i} className="text-transparent">
                {part}
              </span>
            )
          )}
        </div>
        <textarea
          ref={textareaRef}
          className="relative flex min-h-[96px] w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onScroll={syncOverlayScroll}
          placeholder={canComment ? (copy?.askHostPlaceholder || "Ask a question") : (copy?.askHostPlaceholderDisabled || "Register to ask a public question")}
          disabled={!canComment || submitting}
        />
      </div>
      {canComment && (
        <p className="text-[11px] font-light leading-relaxed text-neutral-400">
          {copy?.askHostMentionNotice || "Type @Feud anywhere in your question to send it straight to the platform's moderators."}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          className="w-full px-4 py-2 text-xs sm:w-auto"
          disabled={!canComment || !value.trim() || submitting}
          onClick={handleSubmit}
        >
          {submitting ? (copy?.askHostSending || "Sending...") : (copy?.askHostSubmit || "Ask Question")}
        </Button>
      </div>
    </div>
  );
}

function ReplyForm({ value, onChange, onCancel, onSubmit, submitting, copy }) {
  return (
    <div className="mt-3 space-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-3">
      <textarea
        className="flex min-h-[88px] w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-500 focus:outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={copy?.askHostReplyPlaceholder || "Write a public reply"}
        disabled={submitting}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="px-4 py-2 text-xs"
          onClick={onCancel}
          disabled={submitting}
        >
          {copy?.askHostCancel || "Cancel"}
        </Button>
        <Button
          type="button"
          size="sm"
          className="px-4 py-2 text-xs"
          onClick={onSubmit}
          disabled={!value.trim() || submitting}
        >
          {submitting ? (copy?.askHostReplying || "Replying...") : (copy?.askHostReply || "Reply")}
        </Button>
      </div>
    </div>
  );
}

function CommentCard({
  data,
  colorForName,
  highlighted,
  refCallback,
  canReply,
  onSubmitReply,
  isReplySubmitting,
  currentPlayerId,
  onSubmitFollowup,
  isFollowupSubmitting,
  canReplyAsAdmin,
  onSubmitAdminReply,
  isAdminReplySubmitting,
  copy,
}) {
  const [showReplies, setShowReplies] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyValue, setReplyValue] = useState("");
  const [followupOpen, setFollowupOpen] = useState(false);
  const [followupValue, setFollowupValue] = useState("");
  const [adminReplyOpen, setAdminReplyOpen] = useState(false);
  const [adminReplyValue, setAdminReplyValue] = useState("");
  const replies = Array.isArray(data.replies) ? data.replies : [];
  const repliesCount = replies.length;

  // An admin may answer any question on any feud, replied to or not — but only
  // once, since the answer occupies a single column on the comment.
  const canAnswerAsAdmin = Boolean(canReplyAsAdmin) && !data.hasAdminReply;

  // This player is the original commenter
  const isOriginalPlayer =
    currentPlayerId != null &&
    String(currentPlayerId) === String(data.playerId);

  // Show the follow-up button only if:
  // - current user is the original player
  // - host has replied
  // - no follow-up has been posted yet
  const canFollowup = isOriginalPlayer && data.hasHostReply && !data.hasFollowup;

  useEffect(() => {
    if (repliesCount > 0) {
      setShowReplies(true);
      setReplyOpen(false);
      setReplyValue("");
    }
  }, [repliesCount]);

  const handleToggleReplies = () => {
    setShowReplies((prev) => !prev);
  };

  const handleReplySubmit = async () => {
    const content = replyValue.trim();
    if (!content || !canReply || !onSubmitReply) return;
    await onSubmitReply(data.id, content);
  };

  const handleFollowupSubmit = async () => {
    const content = followupValue.trim();
    if (!content || !canFollowup || !onSubmitFollowup) return;
    await onSubmitFollowup(data.id, content);
    setFollowupOpen(false);
    setFollowupValue("");
  };

  const handleAdminReplySubmit = async () => {
    const content = adminReplyValue.trim();
    if (!content || !canAnswerAsAdmin || !onSubmitAdminReply) return;
    await onSubmitAdminReply(data.id, content);
    setAdminReplyOpen(false);
    setAdminReplyValue("");
  };

  return (
    <div ref={refCallback}>
    <CardLayout
      data={data}
      colorForName={colorForName}
      copy={copy}
      className={highlighted ? "ring-2 ring-orange-400 bg-orange-50/40 transition-all duration-500" : ""}
    >
      <p>{data.content}</p>
      {repliesCount > 0 && (
        <button
          type="button"
          onClick={handleToggleReplies}
          className="my-2 flex items-center gap-1 text-xs text-neutral-500 transition-colors hover:text-neutral-900 [&_svg]:h-3.5 [&_svg]:w-4.5"
        >
          {showReplies ? <ChevronUpIcon /> : <ChevronDownIcon />}
          {`${repliesCount === 1 ? (copy?.askHostReplyCount || "reply") : (copy?.askHostRepliesCount || "replies")} (${repliesCount})`}
        </button>
      )}

      {canReply && repliesCount === 0 && !replyOpen && (
        <button
          type="button"
          onClick={() => setReplyOpen(true)}
          className="my-2 text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-900"
        >
          {copy?.askHostReply || "Reply"}
        </button>
      )}

      {canReply && repliesCount === 0 && replyOpen && (
        <ReplyForm
          value={replyValue}
          onChange={setReplyValue}
          onCancel={() => {
            setReplyOpen(false);
            setReplyValue("");
          }}
          onSubmit={handleReplySubmit}
          submitting={isReplySubmitting}
          copy={copy}
        />
      )}

      {canAnswerAsAdmin && !adminReplyOpen && (
        <button
          type="button"
          onClick={() => setAdminReplyOpen(true)}
          className="my-2 flex items-center gap-1.5 text-xs font-medium text-orange-600 transition-colors hover:text-orange-700"
        >
          <BadgeCheck className="h-3.5 w-3.5" />
          {copy?.askHostAdminReply || "Answer as Feud"}
        </button>
      )}

      {canAnswerAsAdmin && adminReplyOpen && (
        <ReplyForm
          value={adminReplyValue}
          onChange={setAdminReplyValue}
          onCancel={() => {
            setAdminReplyOpen(false);
            setAdminReplyValue("");
          }}
          onSubmit={handleAdminReplySubmit}
          submitting={isAdminReplySubmitting}
          copy={{
            ...copy,
            askHostReplyPlaceholder:
              copy?.askHostAdminReplyPlaceholder || "Write the official Feud answer…",
            askHostReplying: copy?.askHostAdminReplySending || "Posting…",
            askHostReply: copy?.askHostAdminReplySubmit || "Post as Feud",
          }}
        />
      )}

      {showReplies && repliesCount > 0 && (
        <div className="space-y-4 border-l border-t border-neutral-200 pl-5 pt-4">
          {replies.map((reply) => (
            <motion.div
              key={reply.id}
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <ReplyCard data={reply} colorForName={colorForName} copy={copy} />
            </motion.div>
          ))}

          {/* Follow-up form — shown after the thread, only to the original player */}
          {canFollowup && !followupOpen && (
            <button
              type="button"
              onClick={() => setFollowupOpen(true)}
              className="mt-1 text-xs font-medium text-orange-500 transition-colors hover:text-orange-700"
            >
              {copy?.askHostFollowup || "Add a follow-up"}
            </button>
          )}

          {canFollowup && followupOpen && (
            <ReplyForm
              value={followupValue}
              onChange={setFollowupValue}
              onCancel={() => {
                setFollowupOpen(false);
                setFollowupValue("");
              }}
              onSubmit={handleFollowupSubmit}
              submitting={isFollowupSubmitting}
              copy={{
                ...copy,
                askHostReplyPlaceholder: copy?.askHostFollowupPlaceholder || "Add a follow-up message for the host…",
                askHostReplying: copy?.askHostFollowupSending || "Sending…",
                askHostReply: copy?.askHostFollowupSubmit || "Send follow-up",
              }}
            />
          )}
        </div>
      )}
    </CardLayout>
    </div>
  );
}

const PAGE_SIZE = 5;

export default function AskTheHost({
  className,
  copy,
  hostUser,
  comments,
  loading,
  error,
  canComment,
  canReply,
  onSubmitComment,
  onSubmitReply,
  replySubmittingCommentId,
  submitting,
  highlightedCommentId,
  commentRefs,
  currentPlayerId,
  onSubmitFollowup,
  followupSubmittingCommentId,
  canReplyAsAdmin,
  onSubmitAdminReply,
  adminReplySubmittingCommentId,
}) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const normalizedComments = useMemo(
    () => (Array.isArray(comments) ? comments.map((comment) => normalizeComment(comment, hostUser, copy)) : []),
    [comments, hostUser, copy]
  );

  const colorForName = useNameColor();

  // Auto-expand if the highlighted comment is beyond the visible fold
  useEffect(() => {
    if (!highlightedCommentId || normalizedComments.length === 0) return;
    const idx = normalizedComments.findIndex((c) => c.id === String(highlightedCommentId));
    if (idx >= 0 && idx >= visibleCount) {
      setVisibleCount(Math.ceil((idx + 1) / PAGE_SIZE) * PAGE_SIZE);
    }
  }, [highlightedCommentId, normalizedComments, visibleCount]);

  const registerRef = useCallback(
    (commentId) => (el) => {
      if (commentRefs) {
        if (el) {
          commentRefs.current[String(commentId)] = el;
        } else {
          delete commentRefs.current[String(commentId)];
        }
      }
    },
    [commentRefs]
  );

  const visibleComments = normalizedComments.slice(0, visibleCount);
  const remainingCount = normalizedComments.length - visibleCount;
  const hasMore = remainingCount > 0;

  return (
    <div className={cn("mt-12 w-full rounded-sm border border-black/10 bg-white p-6 shadow-sm sm:p-8", className)}>
      <div className="mb-6 border-b border-black/10 pb-6">
        <h3 className="text-3xl font-light text-neutral-900">{copy?.askHostTitle || "Ask the host"}</h3>
        <p className="mt-2 max-w-2xl text-sm text-neutral-500">
          {copy?.askHostSubtitle || "Public questions and replies are visible to everyone viewing this Feud."}
        </p>
      </div>

      <div className="space-y-6">
        <CommentForm canComment={canComment} onSubmit={onSubmitComment} submitting={submitting} copy={copy} />

        {error && (
          <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!canComment && (
          <div className="rounded-sm border border-dashed border-black/15 bg-neutral-50 px-5 py-4 text-sm text-neutral-500">
            {copy?.askHostRegisterNotice || "Register as a player on this Feud to post a public question to the host."}
          </div>
        )}

        <div className="space-y-4">
          {loading ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : normalizedComments.length === 0 ? (
            <div className="rounded-sm border border-black/10 px-6 py-12 text-center text-sm text-neutral-500">
              {copy?.askHostEmpty || "No public questions yet. Be the first registered player to ask the host something."}
            </div>
          ) : (
            <>
              {visibleComments.map((comment) => (
                <CommentCard
                  key={comment.id}
                  data={comment}
                  colorForName={colorForName}
                  highlighted={String(highlightedCommentId) === String(comment.id)}
                  refCallback={registerRef(comment.id)}
                  canReply={canReply}
                  onSubmitReply={onSubmitReply}
                  isReplySubmitting={String(replySubmittingCommentId) === String(comment.id)}
                  currentPlayerId={currentPlayerId}
                  onSubmitFollowup={onSubmitFollowup}
                  isFollowupSubmitting={String(followupSubmittingCommentId) === String(comment.id)}
                  canReplyAsAdmin={canReplyAsAdmin}
                  onSubmitAdminReply={onSubmitAdminReply}
                  isAdminReplySubmitting={String(adminReplySubmittingCommentId) === String(comment.id)}
                  copy={copy}
                />
              ))}

              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="flex w-full items-center justify-center gap-2 rounded-md border border-black/10 py-3 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
                >
                  <ChevronDownIcon className="h-4 w-4" />
                  {(copy?.askHostShowMore || "Show more ({count} of {remaining} remaining)").replace("{count}", Math.min(remainingCount, PAGE_SIZE)).replace("{remaining}", remainingCount)}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}