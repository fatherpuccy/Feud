import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Canonical origin for the site. Every crawlable page must self-canonicalize to
// its own URL under this origin so search engines (and AdSense) treat each route
// as a distinct page rather than a duplicate of the homepage.
const SITE_URL = "https://feuds.ca";

const DEFAULT_TITLE = "Feud - Shop. Compete. Win! | Feuds.ca";
const DEFAULT_DESCRIPTION =
  "Feud is a skill-based competitive giveaway hub where hosts list real items, choose a game, and host feuds. Players compete head-to-head and the best valid completion time wins the item.";

const TITLE_SUFFIX = " | Feud";

// Find an existing tag matching `selector`, or create one with the given
// tag/attributes and append it to <head>. Returns the element so callers can set
// its value. This lets us update the meta tags that already ship in index.html
// and add any that are missing, all in place — which is exactly what a
// build-time prerender then captures into the static HTML.
function upsertTag(selector, create) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  return el;
}

function setMetaByName(name, content) {
  const el = upsertTag(`meta[name="${name}"]`, () => {
    const m = document.createElement("meta");
    m.setAttribute("name", name);
    return m;
  });
  el.setAttribute("content", content);
}

function setMetaByProperty(property, content) {
  const el = upsertTag(`meta[property="${property}"]`, () => {
    const m = document.createElement("meta");
    m.setAttribute("property", property);
    return m;
  });
  el.setAttribute("content", content);
}

function setCanonical(href) {
  const el = upsertTag('link[rel="canonical"]', () => {
    const l = document.createElement("link");
    l.setAttribute("rel", "canonical");
    return l;
  });
  el.setAttribute("href", href);
}

function buildCanonicalUrl(pathname) {
  if (!pathname || pathname === "/") return `${SITE_URL}/`;
  // Strip any trailing slash so the canonical URL is stable.
  const clean = pathname.replace(/\/+$/, "");
  return `${SITE_URL}${clean}`;
}

// Per-route SEO: sets the document title, meta description, canonical link, and
// Open Graph / Twitter tags based on the current route. Used by the shared
// content layout so every informational page declares its own identity instead
// of inheriting the homepage's tags.
export function usePageSeo({ title, description } = {}) {
  const { pathname } = useLocation();

  useEffect(() => {
    const fullTitle = title ? `${title}${TITLE_SUFFIX}` : DEFAULT_TITLE;
    const desc = description || DEFAULT_DESCRIPTION;
    const canonical = buildCanonicalUrl(pathname);

    document.title = fullTitle;
    setMetaByName("title", fullTitle);
    setMetaByName("description", desc);
    setCanonical(canonical);

    setMetaByProperty("og:title", title || "Feud - Shop. Compete. Win!");
    setMetaByProperty("og:description", desc);
    setMetaByProperty("og:url", canonical);

    setMetaByName("twitter:title", title || "Feud - Shop. Compete. Win!");
    setMetaByName("twitter:description", desc);
    setMetaByName("twitter:url", canonical);
  }, [pathname, title, description]);
}

export default usePageSeo;
