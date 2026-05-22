import React from "react";

/*
 * AdSlot — responsive sponsored content placeholder.
 *
 * Uses intentionally generic class/attribute naming (no "ad", "ads",
 * "sponsor", etc.) so common ad-blocker cosmetic filters don't hide
 * the placeholder.
 *
 * Sits inside its parent's content width (does NOT span edge-to-edge).
 * The inner placeholder switches size per breakpoint:
 *   - mobile  (<768px) ........ 320 x 50  (banner)
 *   - tablet  (768-1024px) .... 468 x 60  (banner)
 *   - desktop (>1024px) ....... 728 x 90  (leaderboard)
 *
 *   variant="banner"     -> Marketplace banner (between category rows)
 *   variant="outstream"  -> FeudPublic out-stream ad
 *
 * NOTE: When real Google AdSense `<ins class="adsbygoogle">` tags
 * replace the placeholder, ad-blockers WILL block those tags — this
 * is unavoidable for any third-party ad network. The wrapper itself
 * will remain visible; only the ad creative inside it will be empty
 * for visitors running an ad-blocker.
 */
export default function AdSlot({ variant = "banner", className = "" }) {
  const placeholder = (
    <div
      className="mx-auto flex items-center justify-center text-xs font-semibold uppercase tracking-widest text-neutral-600
                 w-full max-w-[320px] h-[50px]
                 md:max-w-[468px] md:h-[60px]
                 lg:max-w-[728px] lg:h-[90px]"
      style={{ backgroundColor: "#e0e0e0", border: "1px dashed #bbb" }}
    >
      Advertisement
    </div>
  );

  return (
    <div
      className={`sponsored-block sb-${variant} w-full my-6 px-4 ${className}`}
      data-block-variant={variant}
      aria-label="Sponsored content"
    >
      {/* ADSENSE PLACEHOLDER - Replace with AdSense ad unit code.
          variant="banner"    -> standard banner / leaderboard unit
          variant="outstream" -> out-stream video unit */}
      {placeholder}
    </div>
  );
}


