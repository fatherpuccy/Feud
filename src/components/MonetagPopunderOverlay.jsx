import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Transparent overlay that hosts a Monetag OnClick (popunder) tag inside its
 * own same-origin iframe, so the tag can only ever be triggered by clicks on
 * the single element this overlay covers.
 *
 * Why an iframe rather than injecting the tag on the click we want: the OnClick
 * tag has no manual-trigger API. It is heavily obfuscated, loads asynchronously,
 * and once it is in a document it arms its own click listener there and fires
 * on the NEXT click in that document — then stays armed. Injected into the page
 * itself that means it fires on whatever the player clicks next, including the
 * game. Loading it inside an iframe binds those listeners to the iframe's
 * document instead: the only clicks that document ever sees are clicks on this
 * overlay, and unmounting the component destroys the document together with
 * every listener the tag registered.
 *
 * Failure-safe by design: the overlay stays `pointer-events: none` until the
 * iframe document is up and the tag has been attached. If the iframe or the tag
 * fails to load (offline, blocked, ad blocker), clicks fall straight through to
 * the element underneath, which behaves exactly as it would with no ad present.
 */

const TAG_SRC = "https://al5sm.com/tag.min.js";

// Deliberately script-free: the tag element is appended by the parent once the
// document is live (srcdoc inherits our origin), which keeps ad markup out of
// this module's source entirely.
const FRAME_DOC =
  '<!doctype html><html><head><meta charset="utf-8">' +
  "<style>html,body{margin:0;padding:0;height:100%;background:transparent;overflow:hidden;cursor:pointer}</style>" +
  "</head><body></body></html>";

export default function MonetagPopunderOverlay({ zone, onActivate, active = true }) {
  const frameRef = useRef(null);
  const onActivateRef = useRef(onActivate);
  const [ready, setReady] = useState(false);

  // Track the latest callback in a ref so changing it never re-renders the
  // iframe — a re-render would reload and re-arm the tag.
  useEffect(() => {
    onActivateRef.current = onActivate;
  }, [onActivate]);

  useEffect(() => {
    if (!active) setReady(false);
  }, [active]);

  const handleLoad = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.body) return;

    doc.addEventListener("click", () => {
      onActivateRef.current?.();
    });

    const script = doc.body.appendChild(doc.createElement("script"));
    script.dataset.zone = String(zone);
    script.src = TAG_SRC;

    setReady(true);
  }, [zone]);

  if (!active) return null;

  return (
    <iframe
      ref={frameRef}
      title="Sponsored"
      aria-hidden="true"
      tabIndex={-1}
      scrolling="no"
      srcDoc={FRAME_DOC}
      onLoad={handleLoad}
      className="absolute inset-0 h-full w-full border-0 bg-transparent opacity-0"
      style={{ pointerEvents: ready ? "auto" : "none" }}
    />
  );
}
