import React, { useState } from "react";
import { Star } from "lucide-react";

const STARS = [1, 2, 3, 4, 5];
const FILLED = "#facc15";

function StarGlyph({ fill, size, emptyColor }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} aria-hidden="true">
      <Star className="absolute inset-0 opacity-30" style={{ width: size, height: size, color: emptyColor }} />
      {fill > 0 && (
        <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
          <Star style={{ width: size, height: size, color: FILLED }} fill={FILLED} />
        </span>
      )}
    </span>
  );
}

/**
 * Row of five stars filled to `value` (0–5, fractions shown as a partly filled
 * star). Read-only, unless `onRate` is given: then each star is a button and
 * hovering previews that whole-star choice over the average.
 */
export function StarRatingDisplay({
  value = 0,
  size = 14,
  emptyColor = "currentColor",
  className = "",
  label,
  onRate,
  disabled = false,
  starLabel,
}) {
  const [hover, setHover] = useState(0);
  const rating = Math.max(0, Math.min(5, Number(value) || 0));
  const shown = hover || rating;
  const fillFor = (n) => Math.max(0, Math.min(1, shown - (n - 1)));

  if (!onRate) {
    return (
      <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={label}>
        {STARS.map((n) => (
          <StarGlyph key={n} fill={fillFor(n)} size={size} emptyColor={emptyColor} />
        ))}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} role="group" aria-label={label} onMouseLeave={() => setHover(0)}>
      {STARS.map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onRate(n)}
          onMouseEnter={() => setHover(n)}
          onFocus={() => setHover(n)}
          onBlur={() => setHover(0)}
          aria-label={starLabel ? starLabel(n) : `${n}`}
          className="rounded transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
        >
          <StarGlyph fill={fillFor(n)} size={size} emptyColor={emptyColor} />
        </button>
      ))}
    </span>
  );
}

