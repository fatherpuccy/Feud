import { useEffect, useMemo, useState } from "react";

/**
 * Countdown hook.
 * If `options.remainingMs` is provided, it will be treated as the time left from "now"
 * and converted into an absolute target so it can keep ticking down.
 */
export function useCountdown(target, options = {}) {
  const { remainingMs } = options;

  const targetMs = useMemo(() => {
    if (typeof remainingMs === "number") {
      return Date.now() + Math.max(0, remainingMs);
    }
    if (!target) return null;
    if (typeof target === "number") return target;
    const t = Date.parse(target);
    return Number.isNaN(t) ? null : t;
  }, [remainingMs, target]);

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!targetMs) return { done: false, parts: null, text: null, remaining: null };
  const remaining = Math.max(0, targetMs - now);
  const done = remaining === 0;
  const s = Math.floor(remaining / 1000);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const parts = { days, hours, minutes, seconds };
  const text = days > 0
    ? `${days}d ${hours}h ${minutes}m`
    : `${hours}h ${minutes}m ${seconds}s`;
  return { done, parts, text, remaining };
}
