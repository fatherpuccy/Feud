import React, { useEffect, useState } from "react";

/*
 * AdBlockGate — full-screen blocking modal shown when an ad-blocker
 * is detected. Blurs the rest of the page (via backdrop-filter) and
 * asks the user to disable their ad-blocker and refresh.
 *
 * Detection uses two independent signals:
 *   1. A bait element with class names commonly hidden by EasyList.
 *      If `offsetHeight === 0` shortly after mount, the blocker has
 *      cosmetically hidden it.
 *   2. A `fetch` against the AdSense script URL with `no-cors`. If
 *      the request is blocked at the network layer, it throws.
 *
 * Either signal triggers the gate. No dismiss — the user must turn
 * the blocker off (or whitelist the site) and reload.
 */
export default function AdBlockNotice({ exempt = false }) {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    // On exempt routes (informational/legal pages), never run detection so
    // the gate can't hide content from visitors, crawlers, or the AdSense
    // reviewer. Also clear any previously-raised gate when navigating in.
    if (exempt) {
      setBlocked(false);
      return undefined;
    }

    let cancelled = false;
    // eslint-disable-next-line no-console
    console.info("[AdBlockGate] mounted — detection active");

    const trigger = (reason) => {
      if (cancelled) return;
      // eslint-disable-next-line no-console
      console.info("[AdBlockGate] blocked — " + reason);
      setBlocked(true);
    };

    // Run a single detection pass. Calls setBlocked(true) on the first
    // positive signal. Safe to call repeatedly.
    const runDetection = () => {
      if (cancelled) return;

      // --- Signal 1: cosmetic-filter bait (<div> + <ins>) ----------
      // uBlock targets `ins.adsbygoogle` specifically — use both.
      const bait = document.createElement("div");
      bait.className =
        "adsbox ads ad ad-banner ad-placement pub_300x250 text-ad sponsorship banner_ad google-ad";
      bait.setAttribute("id", "ad-unit-banner-" + Date.now());
      bait.style.cssText =
        "position:absolute !important;left:-9999px !important;top:-9999px !important;" +
        "width:300px !important;height:250px !important;" +
        "display:block !important;visibility:visible !important;opacity:1 !important;";
      bait.innerHTML = "&nbsp;";

      const ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.cssText =
        "position:absolute !important;left:-9999px !important;top:-9999px !important;" +
        "width:300px !important;height:250px !important;" +
        "display:block !important;visibility:visible !important;opacity:1 !important;";
      ins.setAttribute("data-ad-client", "ca-pub-0000000000000000");
      ins.setAttribute("data-ad-slot", "0000000000");

      document.body.appendChild(bait);
      document.body.appendChild(ins);

      setTimeout(() => {
        if (cancelled) {
          if (bait.parentNode) bait.parentNode.removeChild(bait);
          if (ins.parentNode) ins.parentNode.removeChild(ins);
          return;
        }
        const isHidden = (el) => {
          if (!el.parentNode) return true; // removed from DOM
          const cs = window.getComputedStyle(el);
          return (
            !el.offsetParent ||
            el.offsetHeight === 0 ||
            el.clientHeight === 0 ||
            cs.display === "none" ||
            cs.visibility === "hidden" ||
            cs.opacity === "0"
          );
        };
        if (isHidden(bait)) trigger("cosmetic-bait div hidden/removed");
        if (isHidden(ins)) trigger("cosmetic-bait ins.adsbygoogle hidden/removed");
        if (bait.parentNode) bait.parentNode.removeChild(bait);
        if (ins.parentNode) ins.parentNode.removeChild(ins);
      }, 250);

      // --- Signal 2: real AdSense script tag -----------------------
      // Network blockers fire onerror. Script stubbers (uBlock with
      // resource redirect) load a fake — we detect that by checking
      // the script's actual byte length via a CORS-safe fetch below.
      const probe = document.createElement("script");
      probe.async = true;
      probe.src =
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?probe=" +
        Date.now();
      probe.onerror = () => {
        trigger("adsbygoogle.js script onerror");
        if (probe.parentNode) probe.parentNode.removeChild(probe);
      };
      probe.onload = () => {
        // The real script is hundreds of KB. Stubs are usually empty
        // or a few bytes. If onload fires but adsbygoogle is still
        // undefined a beat later, it's almost certainly a neutered stub.
        setTimeout(() => {
          if (cancelled) return;
          if (typeof window.adsbygoogle === "undefined") {
            trigger("adsbygoogle.js loaded but window.adsbygoogle missing (stub)");
          }
        }, 400);
        if (probe.parentNode) probe.parentNode.removeChild(probe);
      };
      document.head.appendChild(probe);

      // After a generous timeout, if neither onload nor onerror fired
      // AND the script tag has been silently removed from the DOM,
      // assume a blocker yanked it.
      setTimeout(() => {
        if (cancelled) return;
        if (!probe.parentNode && typeof window.adsbygoogle === "undefined") {
          // Already handled by onerror in most cases; this is a backstop.
        }
      }, 3000);

      // --- Signal 3: fetch the real script and inspect size --------
      // `no-cors` opaque responses can't be read, so use a regular
      // GET. Google serves CORS headers on this URL, so it works.
      fetch(
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?ts=" +
          Date.now(),
        { method: "GET", cache: "no-store", credentials: "omit" }
      )
        .then((r) => {
          if (!r || !r.ok) {
            trigger("fetch adsbygoogle.js not ok (status " + (r && r.status) + ")");
            return null;
          }
          return r.text();
        })
        .then((txt) => {
          if (cancelled || txt == null) return;
          // Real script is ~50KB+. Anything tiny is a stub/decoy.
          if (txt.length < 10000) {
            trigger(
              "adsbygoogle.js body suspiciously small (" + txt.length + " bytes)"
            );
          }
        })
        .catch(() => {
          trigger("fetch to googlesyndication failed");
        });

      // --- Signal 4: doubleclick (a second domain many blockers hit) ----
      fetch(
        "https://googleads.g.doubleclick.net/pagead/id?ts=" + Date.now(),
        { method: "HEAD", mode: "no-cors", cache: "no-store" }
      ).catch(() => {
        trigger("fetch to doubleclick failed");
      });
    };

    // Initial detection.
    runDetection();

    // Re-check periodically so a blocker enabled mid-session is caught.
    const interval = setInterval(runDetection, 4000);

    // Re-check immediately when the tab regains visibility — extensions
    // are commonly toggled while the tab is in the background.
    const onVisibility = () => {
      if (document.visibilityState === "visible") runDetection();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [exempt]);

  // Lock scroll while the gate is up.
  useEffect(() => {
    if (!blocked) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [blocked]);

  if (exempt || !blocked) return null;

  const logoUrl = `${process.env.PUBLIC_URL || ""}/feud-logo.png`;
  const handleReload = () => window.location.reload();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="adblock-gate-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 2147483000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        backgroundColor: "rgba(15, 18, 28, 0.55)",
        WebkitBackdropFilter: "blur(14px) saturate(120%)",
        backdropFilter: "blur(14px) saturate(120%)",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          backgroundColor: "#ffffff",
          color: "#111",
          borderRadius: 20,
          padding: "36px 28px",
          boxShadow:
            "0 30px 80px rgba(0,0,0,0.35), 0 8px 24px rgba(0,0,0,0.18)",
          textAlign: "center",
          fontFamily:
            "'Quicksand', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        }}
      >
        <img
          src={logoUrl}
          alt="Feud"
          style={{
            display: "block",
            margin: "0 auto 20px",
            height: 56,
            width: "auto",
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <h2
          id="adblock-gate-title"
          style={{
            margin: "0 0 12px",
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: "-0.01em",
            color: "#0f121c",
          }}
        >
          Please disable your ad-blocker
        </h2>
        <p
          style={{
            margin: "0 0 24px",
            fontSize: 15,
            lineHeight: 1.55,
            color: "#444",
          }}
        >
          Feud is free for everyone thanks to a few unobtrusive ads.
          To continue, please disable your ad-blocker (or whitelist
          this site) and refresh the page. Thank you for supporting
          us.
        </p>
        <button
          type="button"
          onClick={handleReload}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            padding: "12px 18px",
            border: "none",
            borderRadius: 12,
            background:
              "linear-gradient(135deg, #ff7a18 0%, #ff3d6e 100%)",
            color: "#fff",
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            cursor: "pointer",
            boxShadow: "0 10px 24px rgba(255, 61, 110, 0.35)",
          }}
        >
          I&apos;ve disabled it — Refresh
        </button>
        <p
          style={{
            margin: "16px 0 0",
            fontSize: 12,
            color: "#888",
          }}
        >
          Need help?{" "}
          <a
            href="https://help.getadblock.com/support/solutions/articles/6000087914"
            target="_blank"
            rel="noreferrer noopener"
            style={{ color: "#ff3d6e", textDecoration: "none", fontWeight: 600 }}
          >
            How to whitelist a site
          </a>
        </p>
      </div>
    </div>
  );
}
