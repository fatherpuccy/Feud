import { useCallback, useEffect, useState } from "react";

// Uploads are stored without a file extension, so the file host serves every
// one of them as "application/octet-stream". Chrome and Android sniff the
// bytes and stream the video anyway; iOS Safari refuses it, and the video
// shows as a blank box.
//
// So the video is first given its own URL, which streams wherever the browser
// sniffs. If the browser rejects it (the <video> fires `error`), the file is
// fetched whole, re-labelled with the type recorded at upload (`type`, e.g.
// "video/mp4") and played from a local blob URL. Once one video has been
// rejected the browser is known not to sniff, and later videos go straight to
// the blob. Blob URLs are kept for the session, so a slideshow cycling back to
// a video doesn't download it again.
//
// The download is the whole file, which for a large upload is a lot on mobile
// data; storing uploads with their real type (a server fix) makes this
// fallback unnecessary.
const cache = new Map();
let browserSniffs = true;

function load(url, type) {
  const key = `${type}|${url}`;
  if (!cache.has(key)) {
    const pending = fetch(url, { mode: "cors", credentials: "omit" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => URL.createObjectURL(blob.type === type ? blob : new Blob([blob], { type })))
      .catch(() => {
        cache.delete(key);
        return null;
      });
    cache.set(key, pending);
  }
  return cache.get(key);
}

// Returns [src, onError]. Give `src` to the <video> (null while a fallback is
// loading) and `onError` to its onError. `enabled` false skips the work, e.g.
// for a video that isn't on screen yet.
export default function useTypedVideoSrc(url, type, enabled = true) {
  const videoType = typeof type === "string" && type.startsWith("video/") ? type : "video/mp4";
  const [fallback, setFallback] = useState(false);
  const [blobSrc, setBlobSrc] = useState(null);

  // A new video starts on its own URL again, unless this browser has already
  // shown it won't play these.
  useEffect(() => {
    setFallback(!browserSniffs);
    setBlobSrc(null);
  }, [url]);

  useEffect(() => {
    if (!url || !enabled || !fallback) return undefined;
    let live = true;
    load(url, videoType).then((next) => { if (live) setBlobSrc(next || url); });
    return () => { live = false; };
  }, [url, videoType, enabled, fallback]);

  const onError = useCallback(() => {
    if (fallback || !url || /^(?:blob:|data:)/i.test(url)) return;
    browserSniffs = false;
    setFallback(true);
  }, [fallback, url]);

  if (!url || !enabled) return [null, onError];
  if (/^(?:blob:|data:)/i.test(url)) return [url, onError];
  return [fallback ? blobSrc : url, onError];
}
