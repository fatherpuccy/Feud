import { useEffect, useState } from "react";

// Plays a muted background video only while someone can see it: paused while
// `hold` is set (a run is on top of it), while it is scrolled off screen, and
// while the tab is in the background. A video decoding where nobody can see it
// still costs memory, and on phones that memory is what gets the tab killed
// and reloaded. `src` re-arms everything when the element's video changes.
export default function useVisibleVideo(videoRef, { hold = false, src } = {}) {
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === "undefined" || document.visibilityState !== "hidden"
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(video);
    return () => observer.disconnect();
  }, [videoRef, src]);

  useEffect(() => {
    const onChange = () => setTabVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (hold || !onScreen || !tabVisible) video.pause();
    else video.play?.()?.catch?.(() => {});
  }, [videoRef, hold, onScreen, tabVisible, src]);
}
