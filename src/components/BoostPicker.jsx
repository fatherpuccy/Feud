import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Loader2, Star, X } from "lucide-react";

const HOUR_MS = 3600 * 1000;

// "41h" / "35m" until a timestamp, or "" once it has passed.
export function freeGrantTimeLeft(atMs, nowMs = Date.now()) {
  const left = Number(atMs) - nowMs;
  if (!Number.isFinite(left) || left <= 0) return "";
  if (left >= HOUR_MS) return `${Math.ceil(left / HOUR_MS)}h`;
  return `${Math.max(1, Math.ceil(left / 60000))}m`;
}

// Adds a key to the picks. Full picks drop their oldest, so tapping a third
// boost swaps it in rather than doing nothing.
export function togglePick(picks, key, size) {
  if (picks.includes(key)) return picks.filter((k) => k !== key);
  const next = [...picks, key];
  return next.length > size ? next.slice(next.length - size) : next;
}

/**
 * "Browse more boosts": every boost the game offers, from which the player
 * picks the two they will use in their attempts. Starter boosts come with 2
 * free; any other boost gets its 2 free 72 hours after it is first picked.
 *
 * Portaled into `container` (the page's themed shell) so the theme's colour
 * variables still apply.
 *
 * `videoBase` is the game's boost-video folder ("/games/road-hopper/boosts/").
 * Each card plays `<boost_key>.mp4` from it behind a grey wash, so the player
 * sees the boost at work while picking. A boost with no video keeps the plain
 * card.
 */
export function BoostPicker({
  open,
  onClose,
  onSave,
  boosts,
  size = 2,
  unlimited = false,
  saving = false,
  error = "",
  icons = {},
  describe,
  t,
  container,
  videoBase = "",
}) {
  const [picks, setPicks] = useState([]);
  // Boost keys whose video failed to load; their cards fall back to plain.
  const [missingVideos, setMissingVideos] = useState({});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Each opening starts from the player's current picks.
  useEffect(() => {
    if (!open) return undefined;
    setPicks((boosts || []).filter((b) => b?.in_loadout).map((b) => b.boost_key));
    const onKey = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // Only on opening: a balance refresh while it is open must not undo taps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  // Reduced-motion players get the video's first frame, not a loop.
  const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const current = (boosts || []).filter((b) => b?.in_loadout).map((b) => b.boost_key);
  const unchanged = picks.length === current.length && picks.every((k) => current.includes(k));
  const canSave = picks.length === size && !unchanged && !saving;

  // What a card says about getting this boost for free.
  const freeNote = (boost) => {
    if (unlimited) return t("boostPickerUnlimited");
    if (boost?.free_default) return t("boostPickerStarter");
    const left = freeGrantTimeLeft(boost?.free_grant_at_ms);
    if (left) return t("boostFreeIn", { time: left });
    if (Number(boost?.free_grant_at_ms) > 0) return t("boostFreeSoon");
    return t("boostPickerFreeLater");
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="boost-picker-title"
        className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-sm border-t border-[color:var(--k-border)] bg-[color:var(--k-bg)] text-[color:var(--k-fg)] shadow-2xl sm:border"
      >
        <div className="flex items-start gap-3 border-b border-[color:var(--k-elevated)] px-5 pb-4 pt-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <h2 id="boost-picker-title" className="text-sm font-bold uppercase tracking-wide">
                {t("boostPickerTitle", { count: size })}
              </h2>
              <span className="font-mono text-xs text-[color:var(--k-muted)]" aria-hidden="true">
                {picks.length}/{size}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-light leading-relaxed text-[color:var(--k-muted)]">
              {t("boostPickerIntro", { count: size })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="-mr-1.5 -mt-1 shrink-0 p-1.5 text-[color:var(--k-muted)] transition-colors hover:text-[color:var(--k-fg)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {(boosts || []).map((boost) => {
            const key = boost?.boost_key;
            const Icon = icons[key] || Star;
            const picked = picks.includes(key);
            const balance = Number(boost?.balance) || 0;
            const videoSrc = videoBase && key && !missingVideos[key] ? `${videoBase}${key}.mp4` : "";
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicks((current) => togglePick(current, key, size))}
                aria-pressed={picked}
                className={`group relative flex w-full gap-3 overflow-hidden border-b border-l-2 border-b-[color:var(--k-elevated)] px-5 py-3.5 text-left transition-colors last:border-b-0 ${
                  picked
                    ? "border-l-orange-500 bg-[color:var(--k-surface)]"
                    : "border-l-transparent hover:bg-[color:var(--k-surface)]"
                }`}
              >
                {videoSrc && (
                  <>
                    <video
                      src={videoSrc}
                      autoPlay={!reduceMotion}
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                      tabIndex={-1}
                      onError={() => setMissingVideos((missing) => ({ ...missing, [key]: true }))}
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                    {/* The grey wash keeps the text readable; it thins on hover
                        and once picked, so more of the boost shows through. */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-[color:var(--k-elevated)] transition-opacity ${
                        picked ? "opacity-80" : "opacity-90 group-hover:opacity-80"
                      }`}
                    />
                  </>
                )}
                <Icon className="relative mt-0.5 h-4 w-4 shrink-0 text-yellow-500" aria-hidden="true" />
                <div className="relative min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold uppercase tracking-wide">{boost?.name}</span>
                    {!unlimited && balance > 0 && (
                      <span className="shrink-0 font-mono text-xs text-[color:var(--k-muted)]">×{balance}</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-[color:var(--k-live-text)]">
                    {freeNote(boost)}
                  </p>
                  {describe && (
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        videoSrc ? "font-medium text-[color:var(--k-soft)]" : "font-light text-[color:var(--k-muted)]"
                      }`}
                    >
                      {describe(boost)}
                    </p>
                  )}
                </div>
                <span
                  className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                    picked ? "border-orange-500 bg-orange-500 text-white" : "border-[color:var(--k-border)] bg-[color:var(--k-bg)]"
                  }`}
                  aria-hidden="true"
                >
                  {picked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="border-t border-[color:var(--k-elevated)] px-5 py-4">
          {error && <p className="mb-2 text-xs text-[color:var(--k-danger)]">{error}</p>}
          <button
            type="button"
            onClick={() => canSave && onSave(picks)}
            disabled={!canSave}
            className="flex w-full items-center justify-center gap-2 bg-orange-500 px-8 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-neutral-400 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving
              ? t("boostPickerSaving")
              : picks.length < size
                ? t("boostPickerChooseMore", { count: size - picks.length })
                : t("boostPickerSave", { count: size })}
          </button>
        </div>
      </div>
    </div>,
    container || document.body
  );
}

export default BoostPicker;
