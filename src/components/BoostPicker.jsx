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
}) {
  const [picks, setPicks] = useState([]);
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
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="boost-picker-title"
        className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-2xl border border-[color:var(--k-border)] bg-[color:var(--k-bg)] text-[color:var(--k-fg)] shadow-xl sm:rounded-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="absolute right-3 top-3 rounded-full p-1.5 text-[color:var(--k-muted)] hover:bg-[color:var(--k-elevated)] hover:text-[color:var(--k-fg)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="px-5 pt-5 pr-12">
          <h2 id="boost-picker-title" className="text-base font-bold uppercase tracking-wide">
            {t("boostPickerTitle", { count: size })}
          </h2>
          <p className="mt-1 text-xs font-light leading-relaxed text-[color:var(--k-muted)]">
            {t("boostPickerIntro", { count: size })}
          </p>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto px-5 pb-2">
          {(boosts || []).map((boost) => {
            const key = boost?.boost_key;
            const Icon = icons[key] || Star;
            const picked = picks.includes(key);
            const balance = Number(boost?.balance) || 0;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPicks((current) => togglePick(current, key, size))}
                aria-pressed={picked}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  picked
                    ? "border-yellow-500 bg-yellow-500/10"
                    : "border-[color:var(--k-border)] hover:border-yellow-500/60"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-yellow-500" aria-hidden="true" />
                  <span className="truncate text-sm font-bold uppercase tracking-wide">{boost?.name}</span>
                  {!unlimited && balance > 0 && (
                    <span className="shrink-0 text-xs font-mono text-[color:var(--k-muted)]">×{balance}</span>
                  )}
                  <span
                    className={`ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      picked ? "border-yellow-500 bg-yellow-500 text-black" : "border-[color:var(--k-border)]"
                    }`}
                    aria-hidden="true"
                  >
                    {picked && <Check className="h-3.5 w-3.5" />}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-[color:var(--k-live-text)]">{freeNote(boost)}</p>
                {describe && (
                  <p className="mt-1 text-[11px] font-light leading-relaxed text-[color:var(--k-muted)]">
                    {describe(boost)}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        <div className="border-t border-[color:var(--k-border)] px-5 py-3">
          {error && <p className="mb-2 text-xs text-[color:var(--k-danger)]">{error}</p>}
          <button
            type="button"
            onClick={() => canSave && onSave(picks)}
            disabled={!canSave}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-yellow-500 px-8 py-3 text-xs font-bold uppercase tracking-widest text-black transition-colors hover:bg-yellow-400 disabled:cursor-not-allowed disabled:bg-neutral-400 disabled:text-white disabled:opacity-60"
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
