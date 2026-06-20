/* eslint-disable no-console */
//
// Build-time static pre-rendering for the informational / public routes.
//
// Feud's app is a client-side React SPA, so the host falls back to a single
// index.html for every URL. To a crawler (Googlebot, the AdSense reviewer's
// fetch, etc.) that makes every route look like a byte-for-byte copy of the
// homepage, all declaring their canonical as https://feuds.ca/. This script
// fixes that: it loads the freshly built app for each public content route
// inside jsdom (a pure-JavaScript DOM — no headless browser binary required),
// lets the real React bundle render and set that route's own
// title/description/canonical (see src/lib/usePageSeo.js), then writes the
// resulting HTML to build/<route>/index.html.
//
// Using jsdom rather than a headless browser means there is no Chromium
// dependency in the build pipeline at all — it runs the same on any CI/host —
// and because it executes the actual app bundle, the markup it captures matches
// what the client hydrates (see src/index.js).
//
// On a static host (Netlify / Cloudflare Pages style _redirects with a
// non-forced 200 fallback) these concrete files are served before the SPA
// fallback, so each route returns unique, self-canonical, crawlable HTML.

const path = require("path");
const fs = require("fs");
const express = require("express");
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");

const BUILD_DIR = path.join(__dirname, "..", "build");
const PORT = process.env.PRERENDER_PORT ? Number(process.env.PRERENDER_PORT) : 45678;
const ORIGIN = `http://localhost:${PORT}`;
const SITE_ORIGIN = "https://feuds.ca";

// Public, static content routes. These render real content without auth or
// per-request data, so they pre-render cleanly. Keep in sync with
// public/sitemap.xml. (Auth-gated and data-driven routes — marketplace, feud
// pages, profile, etc. — are intentionally excluded.)
const BLOG_SLUGS = [
  "fair-play-valid-attempts",
  "how-to-win-your-first-feud",
  "astray-speedrun-tactics",
  "crossy-road-competitive-tactics",
  "hosting-a-great-feud",
  "skill-vs-chance",
  "reading-the-leaderboard",
];

const ROUTES = [
  "/how-it-works",
  "/faq",
  "/about",
  "/privacy",
  "/terms",
  "/disclaimer",
  "/guides",
  "/guides/astray",
  "/guides/crossy-road",
  "/guides/tilt-maze",
  "/guides/hexahedral",
  "/blog",
  ...BLOG_SLUGS.map((slug) => `/blog/${slug}`),
];

// Only let jsdom load resources from our own build server. External scripts
// (AdSense, Vercel analytics) and web fonts are skipped — they add nothing to
// the pre-rendered HTML and would otherwise hang or slow the render.
class LocalOnlyResourceLoader extends ResourceLoader {
  fetch(url, options) {
    if (url.startsWith(ORIGIN)) {
      return super.fetch(url, options);
    }
    return Promise.resolve(Buffer.from(""));
  }
}

// Browser APIs jsdom does not implement but that the app (or its libraries) may
// touch during render. Stub them so a missing API never aborts the React render.
function installBrowserPolyfills(window) {
  if (!window.matchMedia) {
    window.matchMedia = (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      },
    });
  }
  const NoopObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  if (!window.IntersectionObserver) window.IntersectionObserver = NoopObserver;
  if (!window.ResizeObserver) window.ResizeObserver = NoopObserver;
  // jsdom logs "Not implemented: window.scrollTo" on every render otherwise.
  window.scrollTo = () => {};
}

function startServer() {
  const app = express();
  app.use(express.static(BUILD_DIR, { index: false }));
  // SPA fallback so any route returns the app shell; React then renders it.
  app.get("*", (_req, res) => {
    res.sendFile(path.join(BUILD_DIR, "index.html"));
  });
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => resolve(server));
  });
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Resolve once usePageSeo has rewritten the canonical link to this route's URL
// (which only happens after the route's React component has mounted), or after
// the timeout. Polling the live jsdom document is what tells us the SPA has
// actually rendered the page rather than the Suspense fallback.
async function waitForRender(window, expectedCanonical, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const link = window.document.querySelector('link[rel="canonical"]');
    const main = window.document.querySelector("#root main");
    if (link && link.getAttribute("href") === expectedCanonical && main) {
      return true;
    }
    await delay(100);
  }
  return false;
}

async function prerenderRoute(route) {
  const url = `${ORIGIN}${route}`;
  const expectedCanonical = `${SITE_ORIGIN}${route}`;

  const virtualConsole = new VirtualConsole();
  // Swallow the app's own console noise (failed API calls in this headless
  // context, etc.) so the prerender log stays readable.
  virtualConsole.on("jsdomError", () => {});

  const dom = await JSDOM.fromURL(url, {
    runScripts: "dangerously",
    resources: new LocalOnlyResourceLoader(),
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse: installBrowserPolyfills,
  });

  try {
    const rendered = await waitForRender(dom.window, expectedCanonical);
    if (!rendered) {
      throw new Error(
        `route did not render (no self-canonical <link> for ${expectedCanonical})`
      );
    }

    const html = "<!DOCTYPE html>\n" + dom.window.document.documentElement.outerHTML;
    const outPath = path.join(BUILD_DIR, route, "index.html");
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, "utf8");

    const bodyText = dom.window.document.querySelector("#root")?.textContent || "";
    console.log(
      `  ok ${route} -> ${path
        .relative(BUILD_DIR, outPath)
        .replace(/\\/g, "/")}  (${bodyText.trim().length} chars of content)`
    );
  } finally {
    dom.window.close();
  }
}

async function main() {
  if (!fs.existsSync(path.join(BUILD_DIR, "index.html"))) {
    throw new Error(
      "build/index.html not found. Run `react-scripts build` before pre-rendering."
    );
  }

  console.log(`Pre-rendering ${ROUTES.length} routes with jsdom...`);
  const server = await startServer();

  const failures = [];
  try {
    for (const route of ROUTES) {
      try {
        await prerenderRoute(route);
      } catch (err) {
        // One retry — jsdom executing the full app bundle can occasionally be
        // slow enough to miss the render window on the first attempt.
        console.warn(`  retry ${route}: ${err.message}`);
        try {
          await prerenderRoute(route);
        } catch (err2) {
          failures.push(route);
          console.error(`  FAIL ${route}: ${err2.message}`);
        }
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  if (failures.length) {
    throw new Error(`Pre-rendering failed for ${failures.length} route(s): ${failures.join(", ")}`);
  }
  console.log("Pre-rendering complete.");
}

main().catch((err) => {
  console.error("Pre-rendering failed:", err);
  process.exit(1);
});
