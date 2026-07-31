import { useEffect, useRef, useState } from "react";

/**
 * Transparent overlay that hosts a Monetag OnClick (popunder) tag inside its
 * own same-origin iframe, so the tag can only ever be triggered by clicks on
 * the one element this overlay covers.
 *
 * Why an iframe rather than just injecting the tag on the click we want:
 * the OnClick tag has no manual-trigger API. It is heavily obfuscated, loads
 * asynchronously, and once it is in a document it arms its own click listener
 * there and fires on the NEXT click in that document — then stays armed. On
 * the page itself that means it fires on whatever the player clicks next,
 * including the game. Loading it inside an iframe binds those listeners to the
 * iframe's document instead. The only clicks that document ever sees are the
 * ones on this overlay, and unmounting the component destroys the document and
 * every listener the tag registered along with it.
 *
 * Failure-safe by design: the overlay stays `pointer-events: none` until the
 * iframe reports back that it is ready. If the iframe or the tag fails to load
 * (blocked, offline, ad blocker), clicks fall straight through to the button
 * underneath and it behaves exactly as it would with no ad at all.
 */

const buildSrcDoc = (zone) => `<!doctype html>
<html>
<head><meta charset="utf-8" />
<style>html,body{margin:0;padding:0;height:100%;background:transparent;overflow:hidden}
#hit{position:fixed;inset:0;cursor:pointer}</style>
</head>
<body>
<div id="hit"></div>
<script>
(function () {
  var post = function (type) {
    try { parent.postMessage({ source: "monetag-popunder", type: type }, "*"); } catch (e) {}
  };
  // Tell the parent the overlay is live before loading the tag, so the button
  // underneath is never dead while the ad script is still downloading.
  document.getElementById("hit").addEventListener("click", function () { post("activate"); });
  post("ready");
  (function (s) {
    s.dataset.zone = ${JSON.stringify(String(zone))};
    s.src = "https://al5sm.com/tag.min.js";
  })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")));
})();
<\/script>
</body>
</html>`;

export default function MonetagPopunderOverlay({ zone, onActivate, active = true }) {
  const frameRef = useRef(null);
  const onActivateRef = useRef(onActivate);
  const [ready, setReady] = useState(false);

  // Keep the latest callback without re-rendering the iframe: re-rendering it
  // would reload the tag and re-arm it.
  useEffect(() => {
    onActivateRef.current = onActivate;
  }, [onActivate]);

  useEffect(() => {
    if (!active) {
      setReady(false);
      return undefined;
    }

    const handleMessage = (event) => {
      // Only trust messages coming from this component's own iframe.
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== "monetag-popunder") return;

      if (data.type === "ready") setReady(true);
      else if (data.type === "activate") onActivateRef.current?.();
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [active]);

  if (!active) return null;

  return (
    <iframe
      ref={frameRef}
      title=""
      aria-hidden="true"
      tabIndex={-1}
      scrolling="no"
      srcDoc={buildSrcDoc(zone)}
      className="absolute inset-0 h-full w-full border-0 bg-transparent opacity-0"
      style={{ pointerEvents: ready ? "auto" : "none" }}
    />
  );
}
