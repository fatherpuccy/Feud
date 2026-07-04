import React, { useEffect, useRef } from "react";

/*
 * AdsterraNativeBanner — renders an Adsterra "Native Banner" ad unit.
 *
 * Adsterra ships this unit as a <script> tag plus a target <div>. In a
 * React app a <script> written into JSX never executes, so we inject it
 * at runtime via a ref instead. The invoke.js script finds the
 * `container-<KEY>` div by id and fills it with the ad.
 *
 * This is completely separate from Google AdSense (loaded in
 * public/index.html) — it does not touch or depend on it.
 */
const NATIVE_BANNER_KEY = "c05c5f5b95b6f1786224d446b671c50b";
const NATIVE_BANNER_SRC = `https://pl30207121.effectivecpmnetwork.com/${NATIVE_BANNER_KEY}/invoke.js`;

export default function AdsterraNativeBanner({ className = "" }) {
  const wrapperRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-cfasync", "false");
    script.src = NATIVE_BANNER_SRC;
    wrapper.appendChild(script);

    return () => {
      // Clean up on unmount so re-mounting re-injects a fresh unit.
      if (script.parentNode) script.parentNode.removeChild(script);
      const container = document.getElementById(
        `container-${NATIVE_BANNER_KEY}`
      );
      if (container) container.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className={`w-full my-6 ${className}`}
      aria-label="Sponsored content"
    >
      {/* TEMPORARY DEBUG: dashed box + label so we can confirm the component
          mounts on the deployed site even before an ad fills. Remove once
          the Adsterra native banner is confirmed rendering. */}
      <div
        className="mx-auto flex min-h-[90px] w-full max-w-[728px] items-center justify-center text-xs font-semibold uppercase tracking-widest text-neutral-500"
        style={{ border: "1px dashed #bbb" }}
      >
        <div id={`container-${NATIVE_BANNER_KEY}`} className="w-full" />
        <span className="pointer-events-none">Advertisement</span>
      </div>
    </div>
  );
}
