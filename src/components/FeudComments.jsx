import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Heart, ImagePlus, Loader2, MessageSquare, Minus, Plus, Trash2, X } from "lucide-react";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { BeanheadAvatar } from "./BeanheadAvatar";
import { PlayerAvatar } from "./PlayerAvatar";
import { resolveImageUrl } from "../lib/resolveImageUrl";
import {
  commentThreadDelete,
  commentThreadGet,
  commentThreadLike,
  commentThreadPost,
  gifSearch,
} from "../api/commentThreadService";

const POLL_MS = 8000;
// Replies indent this many levels; deeper ones open behind "Continue this thread".
const MAX_INDENT_DEPTH = 5;
// The backend refuses replies below this depth.
const MAX_REPLY_DEPTH = 10;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const LIKER_BUBBLES = 5;
const HIGHLIGHT_MS = 4000;

// Fixed seed for host accounts that have no profile picture — always the same BeanHead.
const HOST_FALLBACK_SEED = "__host_no_picture__";

// The platform speaks with the Feud mark. Same URL as the page favicon, so the
// browser already has it cached.
const ADMIN_AVATAR_SRC = "/favicon.ico";

function fill(template, values) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, value),
    String(template)
  );
}

function toTime(value) {
  if (value == null || value === "") return 0;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

// Xano returns an unset int as 0, so a top-level comment's parent reads 0.
function parentKeyOf(node) {
  const id = Number(node?.parent_comment_id);
  return id > 0 ? String(id) : null;
}

function getTimeAgo(timestamp, copy) {
  const time = toTime(timestamp);
  if (!time) return "";

  const seconds = Math.floor((Date.now() - time) / 1000);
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

// Stable per player, so a name keeps its color across polls and reloads.
function nameColor(key) {
  const text = String(key ?? "");
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) | 0;
  }
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// "@Feud" (sent to moderators) plus "@username" for anyone taking part in the
// thread, longest names first so "@Sam_2" never stops at "@Sam". A tag only
// counts once it's a complete token, so "@feudville" never lights up.
function buildMentionPattern(names) {
  const alternatives = ["feud", ...names.map(escapeRegExp)]
    .sort((a, b) => b.length - a.length)
    .join("|");
  return new RegExp(`(@(?:${alternatives})(?![\\w.-]))`, "gi");
}

// One capture group, so split() puts every tag at an odd index.
function renderTagged(text, mentionPattern) {
  return String(text || "")
    .split(mentionPattern)
    .map((part, i) => {
      if (i % 2 === 0) return part;
      const toModerators = /^@feud$/i.test(part);
      return (
        <span key={i} className={toModerators ? "font-semibold text-orange-500" : "font-medium text-orange-600"}>
          {part}
        </span>
      );
    });
}

function readImageSize(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || null, height: img.naturalHeight || null });
    img.onerror = () => resolve({ width: null, height: null });
    img.src = src;
  });
}

function AuthorAvatar({ author, hostUser, size = 24 }) {
  const style = { width: size, height: size };
  if (!author) {
    return <span className="inline-block shrink-0 rounded-full bg-[color:var(--k-elevated,#e5e5e5)]" style={style} />;
  }
  if (author.type === "admin") {
    return <img src={ADMIN_AVATAR_SRC} alt="" className="shrink-0 rounded-full object-cover" style={style} />;
  }
  if (author.type === "host") {
    if (hostUser?.avatar) {
      return <img src={hostUser.avatar} alt="" className="shrink-0 rounded-full object-cover" style={style} />;
    }
    return <BeanheadAvatar seed={HOST_FALLBACK_SEED} size={size} />;
  }
  return <PlayerAvatar picture={author.picture} seed={String(author.player_id ?? author.username ?? "player")} size={size} />;
}

function AuthorLine({ author, hostUser, createdAt, copy, deleted }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <AuthorAvatar author={deleted ? null : author} hostUser={hostUser} size={24} />
      <span className="flex min-w-0 items-center gap-1">
        <span
          className={cn(
            "truncate font-medium",
            deleted
              ? "text-[color:var(--k-muted,#a3a3a3)]"
              : author?.type === "player"
                ? nameColor(author.player_id ?? author.username)
                : "text-[color:var(--k-fg,#171717)]"
          )}
        >
          {deleted ? copy?.commentsDeletedAuthor || "[deleted]" : author?.username || copy?.askHostPlayer || "Player"}
        </span>
        {!deleted && author?.type === "host" && (
          <BadgeCheck aria-label={copy?.commentsHostBadge || "Host"} className="h-3.5 w-3.5 shrink-0 text-blue-400" />
        )}
        {!deleted && author?.type === "admin" && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-orange-500" />}
      </span>
      <span className="h-1 w-1 shrink-0 rounded-full bg-[color:var(--k-elevated-2,#d4d4d4)]" />
      <span className="shrink-0 text-[color:var(--k-muted,#737373)]">{getTimeAgo(createdAt, copy)}</span>
    </div>
  );
}

function CommentMedia({ media, alt }) {
  if (!media) return null;
  const src = media.type === "image" ? resolveImageUrl(media.image) : media.url;
  if (!src) return null;
  return (
    <a href={src} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block max-w-full">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        width={media.width || undefined}
        height={media.height || undefined}
        className="h-auto max-h-72 max-w-full rounded-md border border-[color:var(--k-elevated,#e5e5e5)] object-contain"
      />
    </a>
  );
}

function LikerStack({ likers, hostUser, copy, open, onToggle }) {
  if (likers.length === 0) return null;
  const shown = likers.slice(0, LIKER_BUBBLES);
  const extra = likers.length - shown.length;
  const names = likers.map((liker) => liker.username).filter(Boolean);
  const label = fill(copy?.commentsLikedBy || "Liked by {names}", { names: names.join(", ") });

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={label}
      title={label}
      className="ml-1 inline-flex items-center rounded-full px-1 py-0.5 hover:bg-[color:var(--k-surface,#f5f5f5)]"
    >
      <span className="flex -space-x-1.5">
        {shown.map((liker, i) => (
          <span key={`${liker.type}-${liker.player_id ?? liker.user_id}-${i}`} className="inline-flex rounded-full bg-[color:var(--k-bg,#fff)] ring-2 ring-[color:var(--k-bg,#fff)]">
            <AuthorAvatar author={liker} hostUser={hostUser} size={20} />
          </span>
        ))}
      </span>
      {extra > 0 && <span className="ml-1.5 text-xs text-[color:var(--k-muted,#737373)]">+{extra}</span>}
    </button>
  );
}

function GifPicker({ copy, feudId, player, onPick, onClose }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await gifSearch({
          feudId,
          playerId: player.id,
          playerToken: player.token,
          asHost: Boolean(player.asHost),
          q: query.trim(),
        });
        if (!cancelled) setItems(Array.isArray(res?.items) ? res.items : []);
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          setError(err?.message || copy?.commentsGifUnavailable || "GIF search is unavailable right now.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, feudId, player.id, player.token, player.asHost, copy]);

  return (
    <div className="rounded-md border border-[color:var(--k-elevated,#e5e5e5)] bg-[color:var(--k-bg,#fff)] p-3">
      <div className="mb-2 flex items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={copy?.commentsGifSearch || "Search GIFs"}
          aria-label={copy?.commentsGifSearch || "Search GIFs"}
          className="min-w-0 flex-1 rounded-md border border-[color:var(--k-border,#d4d4d4)] px-3 py-1.5 text-sm text-[color:var(--k-fg,#171717)] placeholder:text-[color:var(--k-muted,#a3a3a3)] focus:border-[color:var(--k-muted,#737373)] focus:outline-none"
          autoFocus
        />
        <button
          type="button"
          onClick={onClose}
          aria-label={copy?.askHostCancel || "Cancel"}
          className="rounded p-1 text-[color:var(--k-muted,#737373)] hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-[color:var(--k-fg,#171717)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error ? (
        <p className="py-6 text-center text-xs text-[color:var(--k-muted,#737373)]">{error}</p>
      ) : loading && items.length === 0 ? (
        <div className="flex justify-center py-6">
          <Loader2 className="h-4 w-4 animate-spin text-[color:var(--k-muted,#a3a3a3)]" />
        </div>
      ) : (
        <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
          {items.map((gif) => (
            <button
              key={gif.id}
              type="button"
              onClick={() => onPick(gif)}
              className="overflow-hidden rounded bg-[color:var(--k-surface,#f5f5f5)] focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <img src={gif.url} alt={gif.title || "GIF"} loading="lazy" className="h-24 w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <p className="mt-2 text-right text-[10px] font-medium uppercase tracking-widest text-[color:var(--k-muted,#a3a3a3)]">
        {copy?.commentsGifPowered || "Powered by GIPHY"}
      </p>
    </div>
  );
}

function CommentComposer({
  copy,
  mentionPattern,
  participants,
  feudId,
  gifPlayer,
  onSubmit,
  onCancel,
  isReply = false,
  autoFocus = false,
  showMentionNotice = false,
  placeholder: placeholderOverride,
  hostName = "",
}) {
  const [value, setValue] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [gifOpen, setGifOpen] = useState(false);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [mention, setMention] = useState(null);
  const textareaRef = useRef(null);
  const overlayRef = useRef(null);
  const fileRef = useRef(null);

  const previewUrl = attachment?.type === "image" ? attachment.previewUrl : null;
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus();
  }, [autoFocus]);

  // Moderators first, then the host, then everyone else in the thread.
  const suggestions = useMemo(() => {
    if (!mention) return [];
    const query = mention.query.toLowerCase();
    const others = participants.filter((name) => !hostName || name.toLowerCase() !== hostName.toLowerCase());
    return ["Feud", ...(hostName ? [hostName] : []), ...others]
      .filter((name) => name.toLowerCase().startsWith(query))
      .slice(0, 6);
  }, [mention, participants, hostName]);

  const handleChange = (event) => {
    const next = event.target.value;
    setValue(next);
    const caret = event.target.selectionStart ?? next.length;
    const match = /(^|\s)@([\w.-]{0,30})$/.exec(next.slice(0, caret));
    setMention(match ? { start: caret - match[2].length - 1, end: caret, query: match[2] } : null);
  };

  const insertMention = (name) => {
    if (!mention) return;
    const next = `${value.slice(0, mention.start)}@${name} ${value.slice(mention.end)}`;
    setValue(next);
    setMention(null);
    const caret = mention.start + name.length + 2;
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(caret, caret);
    });
  };

  const clearAttachment = () => {
    setAttachment(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!IMAGE_TYPES.includes(file.type)) {
      setError(copy?.commentsImageType || "Only JPEG, PNG, WebP or GIF images.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(copy?.commentsImageTooLarge || "Images must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    const url = URL.createObjectURL(file);
    const size = await readImageSize(url);
    setGifOpen(false);
    setAttachment({ type: "image", file, previewUrl: url, ...size });
  };

  const handleGif = (gif) => {
    setGifOpen(false);
    setAttachment({ type: "gif", url: gif.url, width: gif.width || null, height: gif.height || null });
  };

  const handleSubmit = async () => {
    const message = value.trim();
    if ((!message && !attachment) || sending) return;
    setSending(true);
    setError(null);
    try {
      await onSubmit({ message, attachment });
      setValue("");
      clearAttachment();
      setGifOpen(false);
      if (isReply) onCancel?.();
    } catch (err) {
      setError(err?.message || copy?.commentsPostError || "Unable to post your comment.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event) => {
    if (mention && suggestions.length > 0 && (event.key === "Tab" || event.key === "Enter")) {
      event.preventDefault();
      insertMention(suggestions[0]);
      return;
    }
    if (event.key === "Escape" && mention) {
      setMention(null);
      return;
    }
    // Enter makes a new line, like any comment box; Ctrl/Cmd+Enter posts.
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const syncOverlayScroll = () => {
    if (overlayRef.current && textareaRef.current) {
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const canSend = !sending && (value.trim().length > 0 || Boolean(attachment));
  const placeholder =
    placeholderOverride ||
    (isReply ? copy?.commentsReplyPlaceholder || "Write a reply" : copy?.commentsPlaceholder || "Add a comment");

  return (
    <div className={cn("w-full space-y-2", isReply && "mt-2")}>
      <div className="relative">
        {/* Sits behind the textarea and paints the visible text with tags colored
            in. The textarea on top has transparent text so only its caret shows. */}
        <div
          ref={overlayRef}
          aria-hidden="true"
          // No min-height here on purpose: inset-0 pins the overlay to the
          // textarea's box, so it can never stick out past the field and hide
          // whatever sits below it.
          className="comment-composer-overlay pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words rounded-md border border-[color:var(--k-border,#d4d4d4)] bg-[color:var(--k-bg,#fff)] px-3 py-2 text-sm text-[color:var(--k-fg,#171717)]"
        >
          {renderTagged(value, mentionPattern)}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onScroll={syncOverlayScroll}
          onBlur={() => setTimeout(() => setMention(null), 150)}
          placeholder={placeholder}
          aria-label={placeholder}
          disabled={sending}
          className={cn(
            "comment-composer-input relative z-10 flex w-full resize-y rounded-md border border-transparent bg-transparent px-3 py-2 text-sm text-transparent caret-[color:var(--k-fg,#171717)] placeholder:text-[color:var(--k-muted,#a3a3a3)] focus:border-[color:var(--k-muted,#737373)] focus:outline-none",
            isReply ? "min-h-[72px]" : "min-h-[96px]"
          )}
        />
        {mention && suggestions.length > 0 && (
          <ul
            role="listbox"
            className="absolute left-2 top-full z-20 mt-1 w-56 overflow-hidden rounded-md border border-[color:var(--k-elevated,#e5e5e5)] bg-[color:var(--k-bg,#fff)] py-1 text-sm shadow-lg"
          >
            {suggestions.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  role="option"
                  aria-selected="false"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertMention(name)}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[color:var(--k-surface,#fafafa)]"
                >
                  <span className={name === "Feud" ? "font-semibold text-orange-500" : "text-[color:var(--k-fg,#262626)]"}>@{name}</span>
                  {name === "Feud" && (
                    <span className="text-[11px] text-[color:var(--k-muted,#a3a3a3)]">{copy?.commentsMentionModerators || "moderators"}</span>
                  )}
                  {name !== "Feud" && hostName && name.toLowerCase() === hostName.toLowerCase() && (
                    <span className="text-[11px] text-[color:var(--k-muted,#a3a3a3)]">{copy?.commentsHostBadge || "Host"}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {attachment && (
        <div className="relative inline-block">
          <img
            src={attachment.type === "image" ? attachment.previewUrl : attachment.url}
            alt=""
            className="max-h-40 max-w-full rounded-md border border-[color:var(--k-elevated,#e5e5e5)] object-contain"
          />
          <button
            type="button"
            onClick={clearAttachment}
            aria-label={copy?.commentsRemoveAttachment || "Remove"}
            // inline-flex centering keeps the glyph in the middle of the circle even
            // when the mobile 44px tap-target rule stretches the button past its padding.
            className="absolute right-1 top-1 inline-flex items-center justify-center rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {gifOpen && gifPlayer && (
        <GifPicker copy={copy} feudId={feudId} player={gifPlayer} onPick={handleGif} onClose={() => setGifOpen(false)} />
      )}

      {showMentionNotice && (
        <p className="text-[11px] font-light leading-relaxed text-[color:var(--k-muted,#a3a3a3)]">
          {renderTagged(
            copy?.commentsMentionNotice || "Type @Feud anywhere in a comment to send it straight to the platform's moderators.",
            mentionPattern
          )}
        </p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" onChange={handleFile} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={sending}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[color:var(--k-muted,#737373)] transition-colors hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-[color:var(--k-fg,#171717)]"
        >
          <ImagePlus className="h-4 w-4" />
          {copy?.commentsAddImage || "Image"}
        </button>
        {gifPlayer && (
          <button
            type="button"
            onClick={() => setGifOpen((open) => !open)}
            disabled={sending}
            aria-expanded={gifOpen}
            className="rounded-md border border-[color:var(--k-border,#d4d4d4)] px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-[color:var(--k-muted,#737373)] transition-colors hover:border-[color:var(--k-muted,#737373)] hover:text-[color:var(--k-fg,#171717)]"
          >
            {copy?.commentsAddGif || "GIF"}
          </button>
        )}
        <div className="ml-auto flex items-center gap-2">
          {isReply && (
            <Button type="button" variant="outline" size="sm" className="px-4 py-2 text-xs" onClick={onCancel} disabled={sending}>
              {copy?.askHostCancel || "Cancel"}
            </Button>
          )}
          <Button type="button" size="sm" className="px-4 py-2 text-xs" onClick={handleSubmit} disabled={!canSend}>
            {sending
              ? copy?.askHostSending || "Sending..."
              : isReply
                ? copy?.commentsReply || "Reply"
                : copy?.commentsPost || "Comment"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// An answer stored on its question's own row (the Feud team's official answer, or a
// host reply from before threads). Players can reply to it; a reply to the Feud team
// goes to the admin panel.
function LegacyReply({ entry, parent, ctx }) {
  const { copy, hostUser, mentionPattern } = ctx;
  const replying = ctx.replyingTo === entry.key;
  const toAdmin = entry.author?.type === "admin";
  const canReply =
    ctx.canPost && !parent.is_deleted && (Number(parent.depth) || 0) < MAX_REPLY_DEPTH && entry.author?.type !== "player";

  return (
    <div>
      <div className="px-2 py-2">
        <AuthorLine author={entry.author} hostUser={hostUser} createdAt={entry.created_at} copy={copy} />
        <div className="pl-8">
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[color:var(--k-fg,#262626)]">
            {renderTagged(entry.message, mentionPattern)}
          </p>
          {canReply && (
            <div className="-ml-2 mt-1 flex items-center text-xs text-[color:var(--k-muted,#737373)]">
              <button
                type="button"
                onClick={() => ctx.setReplyingTo(replying ? null : entry.key)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium transition-colors hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-[color:var(--k-fg,#171717)]"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {copy?.commentsReply || "Reply"}
              </button>
            </div>
          )}
        </div>
      </div>

      {replying && (
        <div className="ml-5 pl-3 sm:pl-6">
          <CommentComposer
            copy={copy}
            mentionPattern={mentionPattern}
            participants={ctx.participants}
            feudId={ctx.feudId}
            gifPlayer={ctx.gifPlayer}
            hostName={ctx.hostName}
            placeholder={toAdmin ? copy?.commentsReplyToFeudTeam || "Reply to the Feud team" : undefined}
            onSubmit={({ message, attachment }) => ctx.submit({ parentId: parent.id, message, attachment, toAdmin })}
            onCancel={() => ctx.setReplyingTo(null)}
            isReply
            autoFocus
          />
        </div>
      )}
    </div>
  );
}

function countDescendants(node, legacyFor) {
  return node.children.reduce(
    (total, child) => total + 1 + countDescendants(child, legacyFor),
    legacyFor(node).length
  );
}

// One reply hanging off its parent's thread line: a curved elbow runs from the
// line into the reply's avatar, and the line carries on past every reply but the
// last. The elbow reaches the avatar's left edge (padding here + the card's 8px)
// and its vertical middle (the card's 8px + half the 24px avatar).
function ThreadBranch({ last, children }) {
  return (
    <div className="relative pl-3 sm:pl-6">
      {!last && <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-px bg-[color:var(--k-elevated,#e5e5e5)]" />}
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 h-5 w-5 rounded-bl-xl border-b border-l border-[color:var(--k-elevated,#e5e5e5)] sm:w-8"
      />
      {children}
    </div>
  );
}

function CommentNode({ node, ctx }) {
  const { copy, hostUser, mentionPattern } = ctx;
  const [showLikers, setShowLikers] = useState(false);
  const depth = Number(node.depth) || 0;
  const deleted = Boolean(node.is_deleted);
  const author = node.author;

  const likes = ctx.likesByComment.get(node.id) || [];
  const serverLiked = likes.some(ctx.isViewerLike);
  const optimistic = ctx.optimisticLikes[node.id];
  const liked = optimistic ?? serverLiked;
  const likeCount = Math.max(
    0,
    (Number(node.like_count) || 0) + (optimistic === undefined ? 0 : (optimistic ? 1 : 0) - (serverLiked ? 1 : 0))
  );
  let likers = likes;
  if (optimistic === true && !serverLiked && ctx.viewerLike) likers = [...likes, ctx.viewerLike];
  if (optimistic === false && serverLiked) likers = likes.filter((like) => !ctx.isViewerLike(like));

  const legacy = ctx.legacyFor(node);
  const hasChildren = node.children.length + legacy.length > 0;
  const collapsed = ctx.collapsed.has(node.id);
  const deepCutoff = depth >= MAX_INDENT_DEPTH && !ctx.expandedDeep.has(node.id);

  const isOwn =
    ctx.viewer?.type === "player" &&
    author?.type === "player" &&
    String(author.player_id) === String(ctx.viewer.playerId);
  const canDelete = !deleted && (ctx.isHost || isOwn);
  const canReply = !deleted && ctx.canPost && depth < MAX_REPLY_DEPTH;
  const replying = ctx.replyingTo === node.id;
  const showThread = hasChildren && !collapsed && !deepCutoff;

  return (
    <div
      ref={ctx.registerRef(node.id)}
      data-testid={`comment-${node.id}`}
      data-highlighted={ctx.highlightId === node.id ? "true" : undefined}
    >
      <div
        className={cn(
          "relative rounded-md px-2 py-2 transition-colors duration-500",
          ctx.highlightId === node.id && "bg-[#ff5a1f]/10 ring-2 ring-orange-400"
        )}
      >
        <AuthorLine author={author} hostUser={hostUser} createdAt={node.created_at} copy={copy} deleted={deleted} />

        {/* Thread line from under this avatar down to the replies. It doubles as
            the collapse control, like Reddit. */}
        {showThread && (
          <button
            type="button"
            onClick={() => ctx.toggleCollapse(node.id)}
            aria-label={copy?.commentsCollapse || "Collapse replies"}
            title={copy?.commentsCollapse || "Collapse replies"}
            className="group absolute bottom-0 left-5 top-8 flex w-4 -translate-x-1/2 justify-center"
          >
            <span className="h-full w-px bg-[color:var(--k-elevated,#e5e5e5)] transition-colors group-hover:bg-orange-400" />
            <Minus className="absolute top-1 hidden h-3 w-3 rounded-full bg-[color:var(--k-bg,#fff)] text-orange-500 group-hover:block" />
          </button>
        )}

        {/* Lines up with the username, clear of the thread line. */}
        <div className="pl-8">
          {deleted ? (
            <p className="mt-1 text-sm italic text-[color:var(--k-muted,#a3a3a3)]">{copy?.commentsDeleted || "This comment was deleted."}</p>
          ) : (
            <>
              {node.message && (
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[color:var(--k-fg,#262626)]">
                  {renderTagged(node.message, mentionPattern)}
                </p>
              )}
              <CommentMedia media={node.media} alt={copy?.commentsMediaAlt || "Attached image"} />
            </>
          )}

          {!deleted && (
            <div className="-ml-2 mt-1 flex flex-wrap items-center gap-1 text-xs text-[color:var(--k-muted,#737373)]">
              <button
                type="button"
                onClick={() => ctx.toggleLike(node, serverLiked)}
                disabled={!ctx.canLike}
                aria-pressed={liked}
                aria-label={copy?.commentsLike || "Like"}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium transition-colors",
                  liked ? "text-orange-600" : "text-[color:var(--k-muted,#737373)]",
                  ctx.canLike ? "hover:bg-[color:var(--k-surface,#f5f5f5)]" : "cursor-default"
                )}
              >
                <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
                <span>{likeCount}</span>
              </button>

              {canReply && (
                <button
                  type="button"
                  onClick={() => ctx.setReplyingTo(replying ? null : node.id)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium transition-colors hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-[color:var(--k-fg,#171717)]"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {copy?.commentsReply || "Reply"}
                </button>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={() => ctx.removeComment(node)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-medium transition-colors hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {copy?.commentsDelete || "Delete"}
                </button>
              )}

              <LikerStack
                likers={likers}
                hostUser={hostUser}
                copy={copy}
                open={showLikers}
                onToggle={() => setShowLikers((open) => !open)}
              />
            </div>
          )}

          {showLikers && likers.length > 0 && (
            <p className="mt-1 text-xs text-[color:var(--k-muted,#737373)]">
              {fill(copy?.commentsLikedBy || "Liked by {names}", {
                names: likers.map((liker) => liker.username).filter(Boolean).join(", "),
              })}
            </p>
          )}
        </div>
      </div>

      {/* ml-5 puts this under the avatar's centre, on the thread line. */}
      {replying && (
        <div className={cn("ml-5 pl-3 sm:pl-6", showThread && "border-l border-[color:var(--k-elevated,#e5e5e5)]")}>
          <CommentComposer
            copy={copy}
            mentionPattern={mentionPattern}
            participants={ctx.participants}
            feudId={ctx.feudId}
            gifPlayer={ctx.gifPlayer}
            hostName={ctx.hostName}
            onSubmit={({ message, attachment }) => ctx.submit({ parentId: node.id, message, attachment })}
            onCancel={() => ctx.setReplyingTo(null)}
            isReply
            autoFocus
          />
        </div>
      )}

      {hasChildren && collapsed && (
        <button
          type="button"
          onClick={() => ctx.toggleCollapse(node.id)}
          className="ml-8 mt-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-[color:var(--k-muted,#737373)] hover:bg-[color:var(--k-surface,#f5f5f5)] hover:text-[color:var(--k-fg,#171717)]"
        >
          <Plus className="h-3.5 w-3.5" />
          {fill(copy?.commentsExpand || "Show {n} more replies", { n: countDescendants(node, ctx.legacyFor) })}
        </button>
      )}

      {hasChildren && !collapsed && deepCutoff && (
        <button
          type="button"
          onClick={() => ctx.expandDeep(node.id)}
          className="ml-8 mt-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-orange-600 hover:bg-[#ff5a1f]/10"
        >
          {fill(copy?.commentsContinueThread || "Continue this thread ({n})", { n: countDescendants(node, ctx.legacyFor) })}
        </button>
      )}

      {showThread && (
        <div className="ml-5">
          {legacy.map((entry, i) => (
            <ThreadBranch key={entry.key} last={i === legacy.length - 1 && node.children.length === 0}>
              <LegacyReply entry={entry} parent={node} ctx={ctx} />
            </ThreadBranch>
          ))}
          {node.children.map((child, i) => (
            <ThreadBranch key={child.id} last={i === node.children.length - 1}>
              <CommentNode node={child} ctx={ctx} />
            </ThreadBranch>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonComment() {
  return (
    <div className="px-2 py-2">
      <div className="flex items-center gap-2">
        <div className="h-6 w-6 animate-pulse rounded-full bg-[color:var(--k-elevated,#e5e5e5)]" />
        <div className="h-4 w-24 animate-pulse rounded bg-[color:var(--k-elevated,#e5e5e5)]" />
        <div className="h-4 w-12 animate-pulse rounded bg-[color:var(--k-elevated,#e5e5e5)]" />
      </div>
      <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-[color:var(--k-elevated,#e5e5e5)]" />
      <div className="mt-2 h-3.5 w-1/2 animate-pulse rounded bg-[color:var(--k-elevated,#e5e5e5)]" />
    </div>
  );
}

/**
 * Reddit-style comment section for a public Feud page: nested replies, likes
 * with liker avatars, @tags, pictures and GIFs. Loads and refreshes itself.
 *
 * `player` is `{ id, token, username }` for a registered player with a live
 * session; `isHost` with `hostUserId` for the signed-in Feud owner.
 */
export default function FeudComments({
  className,
  copy,
  feudId,
  feudRef,
  feudActive = false,
  hostUser,
  isHost = false,
  hostUserId = null,
  player = null,
  highlightedCommentId = null,
}) {
  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [sort, setSort] = useState("top");
  const [pinnedIds, setPinnedIds] = useState(() => new Set());
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [expandedDeep, setExpandedDeep] = useState(() => new Set());
  const [replyingTo, setReplyingTo] = useState(null);
  const [optimisticLikes, setOptimisticLikes] = useState({});
  const [highlightId, setHighlightId] = useState(null);

  const copyRef = useRef(copy);
  copyRef.current = copy;
  const signatureRef = useRef("");
  const pollInFlightRef = useRef(false);
  const likeInFlightRef = useRef(new Set());
  const nodeRefs = useRef({});
  const highlightHandledRef = useRef(null);
  const highlightTimersRef = useRef([]);

  const viewer = useMemo(() => {
    if (isHost) return { type: "host", userId: hostUserId };
    if (player?.id) return { type: "player", playerId: player.id };
    return null;
  }, [isHost, hostUserId, player?.id]);

  // The page hands the host's username over as "@name"; tags and suggestions need the bare name.
  const hostName = useMemo(
    () => String(hostUser?.username || hostUser?.name || "").trim().replace(/^@/, ""),
    [hostUser?.username, hostUser?.name]
  );

  const canPost = Boolean(isHost || (player?.id && feudActive));
  const canLike = canPost;
  // Who searches GIFs: the host with their account, or a registered player
  // with their session.
  const gifPlayer = useMemo(() => {
    if (isHost) return { asHost: true };
    return player?.id && player?.token ? player : null;
  }, [isHost, player]);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!feudRef) return;
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        const res = await commentThreadGet(feudRef);
        // Players who uploaded a profile picture; everyone else keeps their BeanHead.
        const pictures = new Map(
          (Array.isArray(res?.player_pictures) ? res.player_pictures : []).map((p) => [String(p.player_id), p.picture])
        );
        const withPicture = (who) =>
          who && who.type === "player" && pictures.has(String(who.player_id))
            ? { ...who, picture: pictures.get(String(who.player_id)) }
            : who;
        const next = {
          items: (Array.isArray(res?.items) ? res.items : []).map((item) => ({ ...item, author: withPicture(item.author) })),
          likes: (Array.isArray(res?.likes) ? res.likes : []).map(withPicture),
          legacyFollowups: Array.isArray(res?.legacy_followups) ? res.legacy_followups : [],
        };
        // A poll that finds nothing new shouldn't re-render the whole thread.
        const signature = JSON.stringify(next);
        if (signature !== signatureRef.current) {
          signatureRef.current = signature;
          setThread(next);
        }
      } catch (err) {
        if (!silent) setLoadError(err?.message || copyRef.current?.commentsLoadError || "Unable to load comments.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [feudRef]
  );

  useEffect(() => {
    signatureRef.current = "";
    load();
  }, [load]);

  // Stay current while the Feud runs and the tab is visible; catch up right away
  // when the viewer comes back to the tab.
  useEffect(() => {
    if (!feudActive) return undefined;
    const refresh = () => {
      if (document.visibilityState !== "visible" || pollInFlightRef.current) return;
      pollInFlightRef.current = true;
      load({ silent: true }).finally(() => {
        pollInFlightRef.current = false;
      });
    };
    const intervalId = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [feudActive, load]);

  const model = useMemo(() => {
    const items = thread?.items || [];
    const byId = new Map();
    items.forEach((item) => byId.set(String(item.id), { ...item, id: String(item.id), children: [] }));

    const roots = [];
    byId.forEach((node) => {
      const parent = byId.get(parentKeyOf(node));
      if (parent) parent.children.push(node);
      else roots.push(node);
    });

    // Replies read top to bottom in the order they were written.
    const sortChildren = (node) => {
      node.children.sort((a, b) => toTime(a.created_at) - toTime(b.created_at));
      node.children.forEach(sortChildren);
    };
    roots.forEach(sortChildren);

    // Your own new comments stay on top until you change the sort.
    roots.sort((a, b) => {
      const aPinned = pinnedIds.has(a.id);
      const bPinned = pinnedIds.has(b.id);
      if (aPinned !== bPinned) return aPinned ? -1 : 1;
      if (sort === "top") {
        const diff = (Number(b.like_count) || 0) - (Number(a.like_count) || 0);
        if (diff !== 0) return diff;
      }
      return toTime(b.created_at) - toTime(a.created_at);
    });

    const likesByComment = new Map();
    (thread?.likes || []).forEach((like) => {
      const key = String(like.comment_id);
      if (!likesByComment.has(key)) likesByComment.set(key, []);
      likesByComment.get(key).push(like);
    });

    const followupsByComment = new Map();
    (thread?.legacyFollowups || []).forEach((followup) => {
      const key = String(followup.feud_comment_id);
      if (!followupsByComment.has(key)) followupsByComment.set(key, []);
      followupsByComment.get(key).push(followup);
    });

    const names = new Set();
    const participants = [];
    const addName = (name) => {
      const clean = String(name || "").trim();
      if (!clean || names.has(clean.toLowerCase())) return;
      names.add(clean.toLowerCase());
      participants.push(clean);
    };
    addName(hostName);
    items.forEach((item) => addName(item.author?.username));
    (thread?.likes || []).forEach((like) => addName(like.username));

    const visibleCount = items.filter((item) => !item.is_deleted).length;
    return { byId, roots, likesByComment, followupsByComment, participants, visibleCount };
  }, [thread, sort, pinnedIds, hostName]);

  const mentionPattern = useMemo(
    () => buildMentionPattern(model.participants.filter((name) => name.toLowerCase() !== "feud")),
    [model.participants]
  );

  // Old Ask the Host answers and follow-ups have no rows of their own; they
  // render read-only under the question they belong to.
  const legacyFor = useCallback(
    (node) => {
      const entries = [];
      if (node.host_reply_message) {
        entries.push({
          key: `legacy-host-${node.id}`,
          created_at: node.host_reply_at || node.created_at,
          message: node.host_reply_message,
          author: { type: "host", username: node.host_username_snapshot || hostName || "Host" },
        });
      }
      if (node.admin_reply_message) {
        entries.push({
          key: `legacy-admin-${node.id}`,
          created_at: node.admin_reply_at || node.created_at,
          message: node.admin_reply_message,
          author: { type: "admin", username: node.admin_username_snapshot || "Feud" },
        });
      }
      (model.followupsByComment.get(node.id) || []).forEach((followup) => {
        entries.push({
          key: `legacy-followup-${followup.id}`,
          created_at: followup.created_at,
          message: followup.message,
          author: { type: "player", player_id: followup.feud_player_id, username: followup.player_username_snapshot },
        });
      });
      return entries.sort((a, b) => toTime(a.created_at) - toTime(b.created_at));
    },
    [hostName, model.followupsByComment]
  );

  const isViewerLike = useCallback(
    (like) => {
      if (!viewer) return false;
      if (viewer.type === "host") return like.type === "host" && String(like.user_id) === String(viewer.userId);
      return like.type === "player" && String(like.player_id) === String(viewer.playerId);
    },
    [viewer]
  );

  const viewerLike = useMemo(() => {
    if (!viewer) return null;
    if (viewer.type === "host") return { type: "host", user_id: viewer.userId, username: hostName || "Host" };
    return {
      type: "player",
      player_id: viewer.playerId,
      username: player?.username || copy?.askHostPlayer || "Player",
      picture: player?.picture || null,
    };
  }, [viewer, hostName, player?.username, player?.picture, copy]);

  const refresh = useCallback(() => load({ silent: true }), [load]);

  const actor = useCallback(
    () => (isHost ? { asHost: true } : { playerId: player?.id, playerToken: player?.token }),
    [isHost, player?.id, player?.token]
  );

  const submit = useCallback(
    async ({ parentId = null, message, attachment, toAdmin = false }) => {
      const payload = { feudId, message, parentCommentId: parentId, toAdmin, ...actor() };
      if (attachment?.type === "image") {
        Object.assign(payload, { mediaFile: attachment.file, mediaWidth: attachment.width, mediaHeight: attachment.height });
      }
      if (attachment?.type === "gif") {
        Object.assign(payload, { gifUrl: attachment.url, mediaWidth: attachment.width, mediaHeight: attachment.height });
      }
      const created = await commentThreadPost(payload);
      if (!parentId && created?.id != null) {
        setPinnedIds((current) => new Set(current).add(String(created.id)));
      }
      if (parentId) {
        setCollapsed((current) => {
          const next = new Set(current);
          next.delete(String(parentId));
          return next;
        });
      }
      await refresh();
      return created;
    },
    [actor, feudId, refresh]
  );

  const toggleLike = useCallback(
    async (node, serverLiked) => {
      if (!canLike || likeInFlightRef.current.has(node.id)) return;
      likeInFlightRef.current.add(node.id);
      setActionError(null);
      setOptimisticLikes((current) => ({ ...current, [node.id]: !serverLiked }));
      try {
        await commentThreadLike({ feudId, commentId: node.id, ...actor() });
        await refresh();
      } catch (err) {
        setActionError(err?.message || copyRef.current?.commentsLikeError || "Unable to update your like.");
      } finally {
        likeInFlightRef.current.delete(node.id);
        setOptimisticLikes((current) => {
          const next = { ...current };
          delete next[node.id];
          return next;
        });
      }
    },
    [actor, canLike, feudId, refresh]
  );

  const removeComment = useCallback(
    async (node) => {
      if (!window.confirm(copyRef.current?.commentsDeleteConfirm || "Delete this comment?")) return;
      setActionError(null);
      try {
        await commentThreadDelete({ feudId, commentId: node.id, ...actor() });
        await refresh();
      } catch (err) {
        setActionError(err?.message || copyRef.current?.commentsDeleteError || "Unable to delete the comment.");
      }
    },
    [actor, feudId, refresh]
  );

  const toggleCollapse = useCallback((id) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const expandDeep = useCallback((id) => {
    setExpandedDeep((current) => new Set(current).add(id));
  }, []);

  const registerRef = useCallback(
    (id) => (el) => {
      if (el) nodeRefs.current[id] = el;
      else delete nodeRefs.current[id];
    },
    []
  );

  // A ?commentId= link (from notifications) opens every collapsed level above
  // the comment, scrolls to it and outlines it for a few seconds.
  useEffect(() => {
    if (!highlightedCommentId || !thread) return;
    const target = String(highlightedCommentId);
    if (highlightHandledRef.current === target) return;
    const node = model.byId.get(target);
    if (!node) return;
    highlightHandledRef.current = target;

    const ancestors = [];
    let parent = model.byId.get(parentKeyOf(node));
    while (parent) {
      ancestors.push(parent.id);
      parent = model.byId.get(parentKeyOf(parent));
    }
    setCollapsed((current) => {
      const next = new Set(current);
      ancestors.forEach((id) => next.delete(id));
      return next;
    });
    setExpandedDeep((current) => {
      const next = new Set(current);
      ancestors.forEach((id) => next.add(id));
      return next;
    });
    setHighlightId(target);

    highlightTimersRef.current.push(
      setTimeout(() => nodeRefs.current[target]?.scrollIntoView({ behavior: "smooth", block: "center" }), 150),
      setTimeout(() => setHighlightId(null), HIGHLIGHT_MS)
    );
  }, [highlightedCommentId, thread, model.byId]);

  useEffect(() => () => highlightTimersRef.current.forEach(clearTimeout), []);

  const changeSort = (next) => {
    setSort(next);
    setPinnedIds(new Set());
  };

  const ctx = {
    copy,
    hostUser,
    hostName,
    feudId,
    mentionPattern,
    participants: model.participants,
    likesByComment: model.likesByComment,
    legacyFor,
    isViewerLike,
    viewerLike,
    viewer,
    optimisticLikes,
    collapsed,
    expandedDeep,
    replyingTo,
    setReplyingTo,
    highlightId,
    canPost,
    canLike,
    isHost,
    gifPlayer,
    submit,
    toggleLike,
    removeComment,
    toggleCollapse,
    expandDeep,
    registerRef,
  };

  const countLabel =
    model.visibleCount === 1
      ? copy?.commentsCountOne || "1 comment"
      : fill(copy?.commentsCount || "{n} comments", { n: model.visibleCount });

  return (
    <div
      className={cn(
        // Full bleed on phones: -mx-6 cancels the section's px-6 gutter so the panel
        // spans the whole screen, while px-4 keeps the text off the edges. The card
        // treatment (corners, full border, shadow) comes back at sm and up.
        "mt-12 -mx-6 w-auto border-y border-[color:var(--k-elevated,rgba(0,0,0,0.1))] bg-[color:var(--k-bg,#fff)] px-4 py-6 text-[color:var(--k-fg,#171717)]",
        "sm:mx-0 sm:w-full sm:rounded-sm sm:border sm:px-8 sm:py-8 sm:shadow-sm",
        className
      )}
    >
      <div className="mb-6 flex flex-col gap-4 border-b border-[color:var(--k-elevated,rgba(0,0,0,0.1))] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-3xl font-light text-[color:var(--k-fg,#171717)]">{copy?.commentsTitle || "Comments"}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {thread && <span className="text-xs text-[color:var(--k-muted,#737373)]">{countLabel}</span>}
          <div role="tablist" aria-label={copy?.commentsSortLabel || "Sort comments"} className="inline-flex rounded-full border border-[color:var(--k-elevated,rgba(0,0,0,0.1))] p-0.5 text-xs">
            {[
              ["top", copy?.commentsSortTop || "Top"],
              ["new", copy?.commentsSortNew || "New"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={sort === key}
                onClick={() => changeSort(key)}
                className={cn(
                  "rounded-full px-3 py-1 font-medium transition-colors",
                  sort === key ? "bg-orange-500 text-white" : "text-[color:var(--k-soft,#525252)] hover:text-[color:var(--k-fg,#171717)]"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {canPost ? (
          <CommentComposer
            copy={copy}
            mentionPattern={mentionPattern}
            participants={model.participants}
            feudId={feudId}
            gifPlayer={gifPlayer}
            hostName={hostName}
            onSubmit={({ message, attachment }) => submit({ message, attachment })}
            showMentionNotice={!isHost}
          />
        ) : (
          <div className="rounded-sm border border-dashed border-[color:var(--k-border,rgba(0,0,0,0.15))] bg-[color:var(--k-surface,#fafafa)] px-5 py-4 text-sm text-[color:var(--k-muted,#737373)]">
            {feudActive
              ? copy?.commentsRegisterNotice || "Register as a player on this Feud to comment, reply and like."
              : copy?.commentsClosedNotice || "Comments are closed because this Feud is no longer active."}
          </div>
        )}

        {actionError && (
          <div className="flex items-start justify-between gap-3 rounded-sm border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError(null)} aria-label={copy?.askHostCancel || "Cancel"}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loading && !thread ? (
          <div className="space-y-2">
            <SkeletonComment />
            <SkeletonComment />
            <SkeletonComment />
          </div>
        ) : loadError && !thread ? (
          <div className="rounded-sm border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">{loadError}</div>
        ) : model.roots.length === 0 ? (
          <div className="rounded-sm border border-[color:var(--k-elevated,rgba(0,0,0,0.1))] px-6 py-12 text-center text-sm text-[color:var(--k-muted,#737373)]">
            {copy?.commentsEmpty || "No comments yet. Start the conversation!"}
          </div>
        ) : (
          <div className="space-y-3">
            {model.roots.map((node) => (
              <CommentNode key={node.id} node={node} ctx={ctx} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
