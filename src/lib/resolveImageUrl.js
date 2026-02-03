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
        val.signed_url ||
        val.signedUrl ||
        val.download_url ||
        val.downloadUrl ||
        val.preview_url ||
        val.previewUrl ||
        val.href ||
        val.src ||
        val.link ||
        val.path ||
        val.file ||
        val.Location;
      return pick(candidate);
    }
    return null;
  };
  return pick(input);
}

export default resolveImageUrl;

