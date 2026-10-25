import React, { useEffect, useState } from "react";
import { BeanheadAvatar } from "./BeanheadAvatar";
import { resolveImageUrl } from "../lib/resolveImageUrl";

/**
 * A player's profile picture, or their seeded BeanHead when they have none or
 * the picture fails to load.
 *
 * @param {object|string} picture  - Xano image object or URL (may be empty)
 * @param {string}        seed     - Player ID or username for the BeanHead fallback
 * @param {number}        size     - Diameter in pixels (default 32)
 * @param {string}        className
 */
export function PlayerAvatar({ picture, seed, size = 32, className = "" }) {
  const src = resolveImageUrl(picture);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <BeanheadAvatar seed={seed} size={size} className={className} />;
  }
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

export default PlayerAvatar;
