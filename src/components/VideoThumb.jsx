import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import useTypedVideoSrc from "../hooks/useTypedVideoSrc";

// A frozen still from a video, for cards whose FEUD has only videos. The
// stored file can't be shown as-is (see useTypedVideoSrc: iPhones won't load
// it, and there's no poster), so once the card is on screen the video is
// loaded, one frame just past the start is drawn to a canvas, and that frame
// is shown as an image. Frames are kept for the session, keyed by URL.
const frames = new Map();
const FRAME_AT_S = 0.1;
const MAX_WIDTH = 480;

export default function VideoThumb({ url, type, alt = "", className = "" }) {
  const boxRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [frame, setFrame] = useState(() => frames.get(url) || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (frame || visible) return undefined;
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [frame, visible]);

  const [src, onError] = useTypedVideoSrc(url, type, visible && !frame);

  useEffect(() => {
    if (!src || frame) return undefined;
    let done = false;
    const video = document.createElement("video");
    // Read across origins with CORS, so the frame can be drawn to a canvas.
    if (!/^blob:/i.test(src)) video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    const finish = (dataUrl) => {
      if (done) return;
      done = true;
      if (dataUrl) {
        frames.set(url, dataUrl);
        setFrame(dataUrl);
      } else {
        setFailed(true);
      }
      video.removeAttribute("src");
      video.load();
    };
    video.addEventListener("loadeddata", () => {
      video.currentTime = Math.min(FRAME_AT_S, (video.duration || 1) / 2);
    });
    video.addEventListener("seeked", () => {
      try {
        const scale = Math.min(1, MAX_WIDTH / (video.videoWidth || MAX_WIDTH));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(canvas.toDataURL("image/jpeg", 0.8));
      } catch (_) {
        finish(null);
      }
    });
    // A rejected file (iPhones) retries from a correctly typed copy; a copy
    // that also fails leaves the plain video tile.
    video.addEventListener("error", () => {
      if (/^blob:/i.test(src)) finish(null);
      else { done = true; onError(); }
    });
    video.src = src;
    video.load();
    // iOS only starts fetching a video's data once it's asked to play; a muted
    // play is allowed, and it's paused straight away.
    video.play?.()?.then(() => video.pause()).catch(() => {});
    return () => { done = true; video.removeAttribute("src"); video.load(); };
  }, [src, frame, url, onError]);

  return (
    <div ref={boxRef} className={`relative h-full w-full bg-gray-900 ${className}`}>
      {frame && <img src={frame} alt={alt} className="h-full w-full object-cover" />}
      {!frame && !failed && (
        <span className="absolute inset-0 m-auto h-5 w-5 animate-spin rounded-full border-2 border-white/25 border-t-white" aria-hidden="true" />
      )}
      {/* Marks it as a video, and is all there is if no frame could be read. */}
      {(frame || failed) && (
        <span className="absolute inset-0 m-auto inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white" aria-hidden="true">
          <Play className="ml-0.5 h-3.5 w-3.5" fill="currentColor" />
        </span>
      )}
    </div>
  );
}
