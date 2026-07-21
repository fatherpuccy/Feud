import { useEffect } from "react";

/*
 * MonetagInPagePush — loads Monetag's "In-Page Push" banner unit (zone 11368065).
 *
 * Monetag ships this as a single self-injecting <script>: it creates a child
 * <script> carrying data-zone + src, and Monetag positions its own banner UI
 * (no container element needed). So this component renders nothing — it only
 * manages the script's lifecycle so the unit loads solely where it's mounted.
 *
 * Unlike Adsterra's old Social Bar, In-Page Push is a floating, CLICK-ONLY
 * banner: clicking elsewhere on the page does nothing and it never redirects
 * the whole page. It is intentionally NOT mounted on the gameplay screen
 * (/feud/:slug/play) or the auth/admin pages — see AppShell in src/App.js.
 *
 * Independent of Adsterra and Google AdSense — does not touch or depend on them.
 */
const MONETAG_ZONE = "11368065";
const MONETAG_SRC = "https://nap5k.com/tag.min.js";

export default function MonetagInPagePush() {
  useEffect(() => {
    // Don't double-inject if already present (e.g. StrictMode re-mount).
    if (document.querySelector('script[data-monetag-inpage="1"]')) {
      return undefined;
    }
    // Mirrors Monetag's own snippet: create a <script>, set data-zone + src,
    // and append it to the document so their tag.min.js can bootstrap.
    const script = document.createElement("script");
    script.dataset.zone = MONETAG_ZONE;
    script.src = MONETAG_SRC;
    script.async = true;
    script.setAttribute("data-monetag-inpage", "1");
    (document.body || document.documentElement).appendChild(script);
    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  return null;
}
