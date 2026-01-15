export const getGameSlug = (game) => {
  const slug = game?.slug ?? game?.game_slug;
  if (!slug) return "";
  return String(slug).trim().toLowerCase().replace(/[^a-z0-9-_]+/g, "-");
};

const normalizeRelativePlayUrl = (raw, slug) => {
  const trimmed = String(raw).trim().replace(/^\.?\//, "");
  if (trimmed.startsWith("games/")) return `/${trimmed}`;
  if (slug) return `/games/${slug}/${trimmed}`;
  return `/${trimmed}`;
};

export const getPlayUrl = (game) => {
  if (!game) return "";
  const slug = getGameSlug(game);
  const raw = game.play_url;
  if (raw) {
    if (/^https?:\/\//i.test(raw)) return raw.trim();
    if (raw.startsWith("/")) return raw.trim();
    return normalizeRelativePlayUrl(raw, slug);
  }
  if (!slug) return "";
  return `/games/${slug}/index.html`;
};
