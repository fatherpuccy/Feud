import { useEffect, useRef, useState } from "react";
import useTypedVideoSrc from "../hooks/useTypedVideoSrc";
import useVisibleVideo from "../hooks/useVisibleVideo";

// A FEUD card's video, for FEUDs with no photos: muted, looping, playing only
// while the card is on screen. Nothing loads until the card comes near the
// viewport; where the browser won't play the stored file (iPhones), it falls
// back to a correctly typed copy (see useTypedVideoSrc).
export default function CardVideo({ url, type, className = "" }) {
  const boxRef = useRef(null);
  const videoRef = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const [src, onError] = useTypedVideoSrc(url, type, near);
  // Pauses it off screen and in a background tab; starts it when visible.
  useVisibleVideo(videoRef, { src });

  return (
    <div ref={boxRef} className={`absolute inset-0 bg-black ${className}`}>
      {src ? (
        <video
          ref={videoRef}
          src={src}
          onError={onError}
          className="h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />
      ) : (
        <span className="absolute inset-0 m-auto h-6 w-6 animate-spin rounded-full border-2 border-white/25 border-t-white" aria-hidden="true" />
      )}
    </div>
  );
}
