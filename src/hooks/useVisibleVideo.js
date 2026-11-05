import { useCallback, useEffect, useState } from "react";

// Plays a muted background video only while someone can see it: paused while
// `hold` is set (a run is on top of it), while it is scrolled off screen, and
// while the tab is in the background. A video decoding where nobody can see it
// still costs memory, and on phones that memory is what gets the tab killed
// and reloaded. `src` re-arms everything when the element's video changes.
//
// Returns `blocked` when the browser refused to start it on its own (iOS Low
// Power Mode, data saver, autoplay turned off), and `play` to start it from a
// tap, which those browsers do allow.
export default function useVisibleVideo(videoRef, { hold = false, src } = {}) {
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => typeof document === "undefined" || document.visibilityState !== "hidden"
  );
  const [blocked, setBlocked] = useState(false);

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

  // Clears the prompt however playback ends up starting.
  useEffect(() => {
    const video = videoRef.current;
    setBlocked(false);
    if (!video) return undefined;
    const onPlaying = () => setBlocked(false);
    video.addEventListener("playing", onPlaying);
    return () => video.removeEventListener("playing", onPlaying);
  }, [videoRef, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (hold || !onScreen || !tabVisible) {
      video.pause();
      return;
    }
    // React sets `muted` as a property only, never the attribute; iOS checks
    // it before allowing a video to start without a tap.
    video.defaultMuted = true;
    video.muted = true;
    const attempt = video.play?.();
    attempt?.catch?.((err) => {
      if (err?.name === "NotAllowedError") setBlocked(true);
    });
  }, [videoRef, hold, onScreen, tabVisible, src]);

  const play = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.play?.()?.catch?.(() => {});
  }, [videoRef]);

  return { blocked, play };
}
