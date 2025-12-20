import React, { useCallback, useEffect, useRef, useState } from "react";
import createGlobe from "cobe";

export default function CobeGlobe({ className = "" }) {
  const canvasRef = useRef(null);
  const pointerInteracting = useRef(null);
  const pointerInteractionMovement = useRef(0);
  const [r, setR] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const phiRef = useRef(0);
  const widthRef = useRef(0);

  const updatePointerInteraction = (value) => {
    pointerInteracting.current = value;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = value ? "grabbing" : "grab";
    }
  };

  const updateMovement = (clientX) => {
    if (pointerInteracting.current !== null) {
      const delta = clientX - pointerInteracting.current;
      pointerInteractionMovement.current = delta;
      setR(delta / 200);
    }
  };

  const onRender = useCallback(
    (state) => {
      if (!pointerInteracting.current) phiRef.current += 0.005;
      state.phi = phiRef.current + r;
      state.width = widthRef.current * 2;
      state.height = widthRef.current * 2;
    },
    [r]
  );

  const onResize = useCallback(() => {
    if (canvasRef.current) {
      widthRef.current = canvasRef.current.offsetWidth;
    }
  }, []);

  useEffect(() => {
    const computeIsDark = () => {
      if (typeof document !== "undefined" && document.documentElement) {
        if (document.documentElement.classList.contains("dark-mode")) return true;
      }
      try {
        return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)")?.matches;
      } catch (_) {
        return false;
      }
    };

    setIsDark(computeIsDark());

    let mql;
    const handleMql = (e) => setIsDark(e.matches || computeIsDark());
    try {
      mql = window.matchMedia("(prefers-color-scheme: dark)");
      if (mql?.addEventListener) mql.addEventListener("change", handleMql);
      else if (mql?.addListener) mql.addListener(handleMql);
    } catch (_) {}

    let observer;
    try {
      observer = new MutationObserver(() => setIsDark(computeIsDark()));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    } catch (_) {}

    return () => {
      try {
        if (mql?.removeEventListener) mql.removeEventListener("change", handleMql);
        else if (mql?.removeListener) mql.removeListener(handleMql);
      } catch (_) {}
      try { observer?.disconnect(); } catch (_) {}
    };
  }, []);

  useEffect(() => {
    window.addEventListener("resize", onResize);
    onResize();

    const markers = [
      { location: [14.5995, 120.9842], size: 0.03 },
      { location: [19.076, 72.8777], size: 0.1 },
      { location: [23.8103, 90.4125], size: 0.05 },
      { location: [30.0444, 31.2357], size: 0.07 },
      { location: [39.9042, 116.4074], size: 0.08 },
      { location: [-23.5505, -46.6333], size: 0.1 },
      { location: [19.4326, -99.1332], size: 0.1 },
      { location: [40.7128, -74.006], size: 0.1 },
      { location: [34.6937, 135.5022], size: 0.05 },
      { location: [41.0082, 28.9784], size: 0.06 },
    ];

    const globe = createGlobe(canvasRef.current, {
      width: widthRef.current * 2,
      height: widthRef.current * 2,
      onRender,
      devicePixelRatio: 2,
      phi: 0,
      theta: 0.3,
      dark: isDark ? 1 : 0,
      diffuse: isDark ? 0.5 : 0.4,
      mapSamples: 16000,
      mapBrightness: isDark ? 1 : 1.2,
      baseColor: [1, 1, 1],
      markerColor: [251 / 255, 100 / 255, 21 / 255],
      glowColor: isDark ? [12 / 255, 16 / 255, 26 / 255] : [1, 1, 1],
      markers,
    });

    setTimeout(() => { if (canvasRef.current) canvasRef.current.style.opacity = "1"; }, 0);

    return () => {
      try { globe.destroy(); } catch (_) {}
      window.removeEventListener("resize", onResize);
    };
  }, [onRender, onResize, isDark]);

  return (
    <canvas
      ref={canvasRef}
      className={className + " size-full opacity-0 transition-opacity duration-500 [contain:layout_paint_size]"}
      style={{ width: "100%", height: "100%", display: "block" }}
      onPointerDown={(e) => updatePointerInteraction(e.clientX - pointerInteractionMovement.current)}
      onPointerUp={() => updatePointerInteraction(null)}
      onPointerOut={() => updatePointerInteraction(null)}
      onMouseMove={(e) => updateMovement(e.clientX)}
      onTouchMove={(e) => e.touches?.[0] && updateMovement(e.touches[0].clientX)}
    />
  );
}
