import { useEffect } from "react";

/*
 * AdsterraSocialBar — loads Adsterra's "Social Bar" ad unit.
 *
 * The social bar is a floating overlay widget: the script injects and
 * positions its own UI (no container element needed), so this component
 * renders nothing — it only manages the script's lifecycle so the unit
 * loads solely on pages that mount this component.
 *
 * Cleanup on unmount removes the script tag (best effort — widget DOM the
 * script already injected may persist until a full page load; feud pages
 * are opened as their own tabs, so in practice this doesn't leak across
 * routes).
 *
 * Independent of Google AdSense — does not touch or depend on it.
 */
const SOCIAL_BAR_SRC =
  "https://pl30210418.effectivecpmnetwork.com/d8/05/44/d805446dd1a9f03455ff53b36d2f2ccd.js";

export default function AdsterraSocialBar() {
  useEffect(() => {
    // Don't double-inject if already present (e.g. StrictMode re-mount).
    if (document.querySelector('script[data-adsterra-social-bar="1"]')) {
      return undefined;
    }
    const script = document.createElement("script");
    script.src = SOCIAL_BAR_SRC;
    script.async = true;
    script.setAttribute("data-adsterra-social-bar", "1");
    document.body.appendChild(script);
    return () => {
      if (script.parentNode) script.parentNode.removeChild(script);
    };
  }, []);

  return null;
}
