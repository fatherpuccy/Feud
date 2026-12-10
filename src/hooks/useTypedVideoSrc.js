import { useEffect, useState } from "react";

// Uploads are stored without a file extension, so the file host serves every
// one of them as "application/octet-stream". Desktop browsers sniff the bytes
// and play a video anyway; iOS Safari refuses, and the video shows as a blank
// box. So a video is fetched once, re-labelled with the type recorded when it
// was uploaded (`type`, e.g. "video/mp4"), and played from a local blob URL.
//
// Blob URLs are kept for the session, so a slideshow cycling back to a video
// doesn't download it again. If the fetch fails the original URL is used, which
// still plays wherever the browser sniffs.
const cache = new Map();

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
        return url;
      });
    cache.set(key, pending);
  }
  return cache.get(key);
}

// Returns the URL to give the <video>: null while it is still loading, then the
// blob URL (or the original one if it couldn't be fetched). `enabled` false
// skips the work entirely, e.g. for a video that isn't on screen yet.
export default function useTypedVideoSrc(url, type, enabled = true) {
  const videoType = typeof type === "string" && type.startsWith("video/") ? type : "video/mp4";
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (!url || !enabled) {
      setSrc(null);
      return undefined;
    }
    // Already a local or inline file: nothing to fix.
    if (/^(?:blob:|data:)/i.test(url)) {
      setSrc(url);
      return undefined;
    }
    let live = true;
    setSrc(null);
    load(url, videoType).then((next) => { if (live) setSrc(next); });
    return () => { live = false; };
  }, [url, videoType, enabled]);
  return src;
}
