import React from "react";

/*
 * AdSlot — responsive AdSense placeholder.
 *
 * Renders a full-width container with a centered, neutral-grey
 * placeholder that switches size per breakpoint:
 *   - mobile  (<768px) ........ 320 x 50  (banner)
 *   - tablet  (768-1024px) .... 468 x 60  (banner)
 *   - desktop (>1024px) ....... 728 x 90  (leaderboard)
 *
 * `variant` controls only which AdSense comment marker is rendered
 * next to the placeholder so the matching ad-unit snippet can be
 * dropped in once the AdSense account is approved.
 *
 *   variant="banner"     -> Marketplace banner (between category rows)
 *   variant="outstream"  -> FeudPublic out-stream ad
 */
export default function AdSlot({ variant = "banner", className = "" }) {
  const placeholder = (
    <div
      className="mx-auto flex items-center justify-center text-xs font-medium uppercase tracking-widest text-neutral-600
                 w-full max-w-[320px] h-[50px]
                 md:max-w-[468px] md:h-[60px]
                 lg:max-w-[728px] lg:h-[90px]"
      style={{ backgroundColor: "#e0e0e0" }}
    >
      Advertisement
    </div>
  );

  return (
    <div
      className={`ad-slot w-full my-6 px-4 ${className}`}
      data-ad-variant={variant}
      aria-label="Advertisement"
    >
      {/* ADSENSE PLACEHOLDER - Replace with AdSense ad unit code.
          variant="banner"    -> standard banner / leaderboard unit
          variant="outstream" -> out-stream video unit */}
      {placeholder}
    </div>
  );
}
