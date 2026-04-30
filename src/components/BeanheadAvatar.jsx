import React, { useMemo } from "react";
import { BeanHead } from "beanheads";
import { generateBeanheadProps } from "../lib/beanheadAvatar";

/**
 * The BeanHead SVG has viewBox "0 0 1000 990".
 * The face circle is centred at y=500, so the face centre is at 500/990 ≈ 50.5 % from the top.
 * We scale the SVG to SCALE × size, then offset it so the face centre lines up
 * with the centre of our circular clip region.
 */
const SCALE = 1.6;
const FACE_CENTER_RATIO = 500 / 990; // ≈ 0.5051

/**
 * A small circular BeanHead avatar seeded from a stable player identifier.
 *
 * @param {string}  seed      - Player ID or username — determines the look
 * @param {number}  size      - Diameter in pixels (default 32)
 * @param {string}  className - Extra Tailwind / CSS classes for the wrapper
 */
export function BeanheadAvatar({ seed, size = 32, className = "" }) {
  const props = useMemo(() => generateBeanheadProps(seed), [seed]);

  const innerSize = size * SCALE;
  // Shift the inner SVG so its face centre aligns with the container centre.
  const topOffset = size * 0.5 - innerSize * FACE_CENTER_RATIO;

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-sky-100 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        style={{
          position: "absolute",
          width: innerSize,
          height: innerSize,
          left: "50%",
          top: topOffset,
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
      >
        <BeanHead {...props} mask={false} />
      </span>
    </span>
  );
}
