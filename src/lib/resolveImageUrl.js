import { SERVICE_BASE_URL } from "../api/feudgamingplatformService";

const BASE_ORIGIN = (() => {
  try {
    return new URL(SERVICE_BASE_URL).origin;
  } catch (_) {
    try {
      return typeof window !== "undefined" ? window.location.origin : "";
    } catch (_) {
      return "";
    }
  }
})();

function coerceToAbsolute(s) {
  if (typeof s !== "string") return null;
  const v = s.trim();
  if (!v) return null;
  if (/^(?:https?:|blob:|data:)/i.test(v)) return v;
  try {
    return new URL(v, BASE_ORIGIN).toString();
  } catch (_) {
    return v;
  }
}

export function resolveImageUrl(input) {
  const pick = (val) => {
    if (!val) return null;
    if (typeof val === "string") return coerceToAbsolute(val);
    if (Array.isArray(val)) {
      for (const item of val) {
        const u = pick(item);
        if (u) return u;
      }
      return null;
    }
    if (typeof val === "object") {
      // Common shapes from backends (e.g., Xano file objects)
      const candidate =
        val.url ||
        val.href ||
        val.src ||
        val.link ||
        val.path ||
        val.file ||
        val.Location ||
        val.signedUrl ||
        val.signed_url ||
        val.publicUrl ||
        val.public_url ||
        val.downloadUrl ||
        val.download_url ||
        val.previewUrl ||
        val.preview_url ||
        val.key ||
        val.Key;
      return pick(candidate);
    }
    return null;
  };
  return pick(input);
}

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm|ogv|3gp)(?:[?#]|$)/i;

// True for an uploaded video. Uploads carry their real type ("video/mp4") in
// `type` or `mime`; the file name is the last resort.
export function isVideoMedia(item) {
  if (!item || typeof item !== "object") return typeof item === "string" && VIDEO_EXTENSION.test(item);
  const kinds = [item.type, item.mime].map((v) => String(v || "").toLowerCase());
  if (kinds.some((k) => k === "video" || k.startsWith("video/"))) return true;
  if (kinds.some((k) => k === "image" || k.startsWith("image/"))) return false;
  const name = [item.name, item.path, item.url].find((v) => typeof v === "string" && v);
  return Boolean(name && VIDEO_EXTENSION.test(name));
}

// The picture for a FEUD's card: the first photo among the candidates (e.g.
// primary_image, then item_media), skipping videos, which an <img> can't show.
// A FEUD with only videos gets "" and the card's own placeholder.
export function photoUrl(...candidates) {
  for (const candidate of candidates) {
    const list = Array.isArray(candidate) ? candidate : [candidate];
    for (const item of list) {
      if (!item || isVideoMedia(item)) continue;
      const url = resolveImageUrl(item);
      if (url) return url;
    }
  }
  return "";
}

// The first video in a FEUD's media, as { url, type }, or null. `type` is the
// one recorded at upload ("video/mp4"), which useTypedVideoSrc needs.
export function firstVideo(media) {
  const list = Array.isArray(media) ? media : media ? [media] : [];
  for (const item of list) {
    if (!isVideoMedia(item)) continue;
    const url = resolveImageUrl(item);
    if (url) {
      const type = [item.type, item.mime].find((v) => typeof v === "string" && /^video\//i.test(v)) || "";
      return { url, type };
    }
  }
  return null;
}

export default resolveImageUrl;

