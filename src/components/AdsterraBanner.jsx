import React, { useEffect, useMemo, useState } from "react";

/*
 * AdsterraBanner — renders an Adsterra "atOptions" iframe banner
 * (e.g. 320x50, 728x90).
 *
 * These units define a GLOBAL `atOptions` object and then load invoke.js,
 * which document.write()s an iframe. In a React SPA that's doubly awkward:
 *   1. Two banners on one page would clobber the single global `atOptions`.
 *   2. document.write() after the initial page load blanks the document.
 *
 * To avoid both problems each banner is isolated inside its own <iframe> via
 * srcDoc: the atOptions + invoke.js run during THAT iframe's own parse, so
 * document.write works normally and every instance keeps its own private
 * atOptions. This makes it safe to place the same unit in multiple spots.
 *
 * Completely independent of Google AdSense — it does not touch or depend on it.
 *
 * Props:
 *   adKey      - Adsterra ad unit key
 *   width      - ad width in px
 *   height     - ad height in px
 *   mobileOnly  - when true, only renders (and only loads) below 768px
 *   desktopOnly - when true, only renders (and only loads) at 768px and up
 *   query       - custom media query; overrides mobileOnly/desktopOnly
 */
const MOBILE_QUERY = "(max-width: 767px)";
const DESKTOP_QUERY = "(min-width: 768px)";

export default function AdsterraBanner({
  adKey,
  width,
  height,
  mobileOnly = false,
  desktopOnly = false,
  query = null,
  className = "",
}) {
  const mediaQuery = query || (mobileOnly ? MOBILE_QUERY : desktopOnly ? DESKTOP_QUERY : null);

  const [show, setShow] = useState(() => {
    if (!mediaQuery) return true;
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(mediaQuery).matches;
  });

  useEffect(() => {
    if (!mediaQuery || typeof window === "undefined" || !window.matchMedia) {
      return undefined;
    }
    const mql = window.matchMedia(mediaQuery);
    const onChange = (event) => setShow(event.matches);
    setShow(mql.matches);
    if (mql.addEventListener) {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    // Safari < 14 fallback
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, [mediaQuery]);

  // Built once per size. The closing script tags are written as "<\/script>"
  // (escaped in source, literal in the string) so this file's own source can
  // never prematurely close a surrounding script context.
  const srcDoc = useMemo(
    () =>
      [
        '<!DOCTYPE html><html><head><meta charset="utf-8">',
        "<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style>",
        "</head><body>",
        '<script type="text/javascript">',
        `atOptions = { 'key':'${adKey}','format':'iframe','height':${height},'width':${width},'params':{} };`,
        // eslint-disable-next-line no-useless-escape
        "<\/script>",
        // eslint-disable-next-line no-useless-escape
        `<script type="text/javascript" src="https://www.highperformanceformat.com/${adKey}/invoke.js"><\/script>`,
        "</body></html>",
      ].join(""),
    [adKey, width, height]
  );

  if (!show) return null;

  return (
    <div
      className={`flex w-full justify-center ${className || "my-4"}`}
      aria-label="Sponsored content"
    >
      <iframe
        title="Advertisement"
        srcDoc={srcDoc}
        // Without a sandbox, srcDoc iframes are SAME-ORIGIN with the page:
        // the ad script could read localStorage (player session tokens),
        // intercept top-level clicks, and rewrite the URL bar via
        // history.pushState (decoy-tab tricks). The sandbox gives the ad an
        // opaque origin — scripts still run and ad clicks still open in new
        // tabs, but the page itself is out of reach.
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
        width={width}
        height={height}
        scrolling="no"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          border: 0,
          display: "block",
          overflow: "hidden",
        }}
      />
    </div>
  );
}
