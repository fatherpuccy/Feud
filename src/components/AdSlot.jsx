import React from "react";

/*
 * AdSlot — full-bleed sponsored content placeholder.
 *
 * Uses inline styles only (no Tailwind classes) and intentionally
 * generic class/attribute naming (no "ad", "ads", "sponsor", etc.)
 * so common ad-blocker cosmetic filters don't hide the placeholder.
 *
 * The wrapper breaks out of its parent's max-width/padding using the
 * classic `margin-left: calc(50% - 50vw)` trick so the band spans the
 * full viewport edge-to-edge.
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
  const wrapperStyle = {
    display: "block",
    boxSizing: "border-box",
    width: "100vw",
    maxWidth: "100vw",
    marginLeft: "calc(50% - 50vw)",
    marginRight: "calc(50% - 50vw)",
    marginTop: 24,
    marginBottom: 24,
    padding: "24px 16px",
    textAlign: "center",
    backgroundColor: "#f5f5f5",
  };

  const placeholderStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    maxWidth: "none",
    minHeight: 90,
    backgroundColor: "#e0e0e0",
    color: "#555",
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    border: "1px dashed #bbb",
  };

  return (
    <div
      className={`sponsored-block sb-${variant} ${className}`}
      data-block-variant={variant}
      aria-label="Sponsored content"
      style={wrapperStyle}
    >
      {/* ADSENSE PLACEHOLDER - Replace with AdSense ad unit code.
          variant="banner"    -> standard banner / leaderboard unit
          variant="outstream" -> out-stream video unit */}
      <div style={placeholderStyle}>Advertisement</div>
    </div>
  );
}


