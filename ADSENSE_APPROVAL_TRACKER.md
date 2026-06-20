# AdSense Approval Tracker

> **Goal:** Move Feud from "borderline" to "likely approval" after two rejections for
> **"Content with low informative value."**
>
> **STATUS: ✅ All action items resolved.** The high-leverage content fixes (#1, #2, #3), the
> hard-blocker `ads.txt` fix (#4), the trust framing (#6), and the doc-surfaced ad-placement/IP items
> (#7, #8) are done/confirmed. **#5 (pre-render): now IMPLEMENTED via a jsdom build-time prerender**
> (2026-06-19) after an AdSense reviewer found every route served identical homepage HTML — see the
> updated #5 below. `npm run build` compiles cleanly **and** writes a unique, self-canonical static
> HTML file per content route.
>
> **Diagnosis (recap):** The dedicated content pages were already strong, but as a CRA SPA every URL
> returned the same homepage shell with `canonical=https://feuds.ca/`, so the crawler never saw the
> per-route content and treated linked pages as duplicates / under-construction. The earlier decision
> to drop pre-rendering (relying on Googlebot JS rendering + `<noscript>`) was the root cause of the
> latest rejection. Pre-rendering is now in place, alongside the content/homepage fixes.

**Status legend:** `[ ]` not started · `[~]` in progress · `[x]` done

---

## Source of truth — Google's official standards

These are the documents Google bases approval on. Every action item in this tracker maps to
one or more of these requirements. **When in doubt, defer to these, not to general advice.**

1. **AdSense — Ensure valuable inventory / minimum content**
   <https://support.google.com/adsense/answer/10502938>
2. **AdSense — Why ads may not show / limited ad serving (content)**
   <https://support.google.com/adsense/answer/10015918>
3. **Search — Thin content / scaled content abuse (little or no added value)**
   <https://support.google.com/webmasters/answer/9044175>
4. **Publisher policies — Spam / minimum content**
   <https://support.google.com/publisherpolicies/answer/11035931>

### Key requirements extracted (the bar we must clear)

**A. Valuable inventory (doc 1).** Google-served ads must **not** appear:
- on screens **"without publisher-content or with low-value content"**;
- on pages **"that are under construction"** or used **"for alerts, navigation or other
  behavioral purposes"**;
- on screens **"with embedded or copied content from others without additional commentary,
  curation, or otherwise adding value to that content"**;
- on screens with **more ads / paid promo than publisher-content** (ad-to-content ratio).

**B. Enough unique content (doc 2).** Sites need **"enough unique content so that we can
determine what your site is about,"** and content must provide **"substantial value and
originality when compared to other sites covering similar subjects."** Avoid **"pages with
little to no content,"** scraped/duplicated content, and **links that lead to missing pages,
irrelevant/misleading pages, or false claims of downloadable/streaming content.** The site
must be **complete and functional.**

**C. Thin content (doc 3).** Thin content = **"low-quality or shallow pages"** that
**"don't provide users with substantially unique or valuable content."** Named offenders:
thin affiliate, scraped, doorway, auto-generated, and duplicate content. Pages must deliver
**"significant added value for your users."**

**D. Publisher spam policy (doc 4).** No keyword stuffing; no **misleading functionality**
(don't **"claim that they provide content or services that they do not have"**); no doorway
pages; no affiliate programs with little/no original content.

### How our action items map to the standards

| Action item | Primary requirement it satisfies |
|---|---|
| #1 Homepage substantial w/o listings | A (no "under construction" / "navigation-only" / low-content screens) · D (no misleading functionality) |
| #2 Seed real active feuds | A (real publisher content, not under-construction) · B (complete & functional) · D (functionality matches claims) |
| #3 Blog / Strategy & News depth | B (enough unique content; substantial value & originality) · C (significant added value, not thin) |
| #4 ads.txt ID fix | Authorized-seller verification (prerequisite to serving) |
| #5 Pre-render content routes | B (crawlers can actually read the unique content) |
| #6 "Skill-based, not gambling, 18+" above fold | D (accurate representation) · supports policy review |
| #7 Ad placement & ratio | A (ad-to-content ratio; ads tied to real content) |
| #8 Embedded games & IP | A (no copied content without added value) · doc-1 IP policy |

---

## Priority 0 — Hard blocker

### 4. Fix the `ads.txt` publisher ID mismatch
**Status:** `[x]` — both files use `pub-1640920484498564`; deploy verified by owner.

**The problem (resolved):** `ads.txt` previously declared a different publisher ID
(`pub-2780188686181871320`) than the AdSense script (`ca-pub-1640920484498564`).

**Action:**
- [x] Confirm Publisher ID for the applying account → **`pub-1640920484498564`**.
- [x] Make **both** files use that same ID:
  - `public/ads.txt` → `google.com, pub-1640920484498564, DIRECT, f08c47fec0942fa0` ✅
  - `public/index.html` AdSense `<script>` → `client=ca-pub-1640920484498564` ✅
- [x] Verified after deploy that `https://feuds.ca/ads.txt` returns the file as plain text.

**Acceptance:** `https://feuds.ca/ads.txt` loads as text and its `pub-` ID equals the `ca-pub-`
ID in the page's AdSense tag, and equals the account being applied with. ✅

---

## Priority 1 — Make the homepage substantial *independently of listings*

### 1. Always-rendered intro / hero + evergreen explainer on the homepage
**Status:** `[x]` — hero upgraded (trust badges + 3-step strip); always renders on `/` regardless of inventory; verified.

**Why it matters:** The marketplace ([src/pages/FeudMarketplace.jsx](src/pages/FeudMarketplace.jsx))
is the first URL a reviewer lands on. An empty/sparse homepage is the most common
"low value / under construction" trigger, so the page's value must NOT be conditional on inventory.

**Action — always-visible hero/intro at the top of the marketplace, rendered regardless of feuds:**
- [x] Hero block with:
  - [x] Headline + 2–3 sentence explainer (`introHeading` + `introBody1`/`introBody2`).
  - [x] "How it works in 3 steps" strip (Browse → Play → Win) — 3-card grid (intro card ~line 3095).
  - [x] Trust framing badge strip: "Skill-based — not gambling · Free to enter · 18+".
  - [x] Primary CTAs: **How it works** + **Game guides**.
- [x] Evergreen explainer lower on the page (the three `MarketplaceTextBanner` blocks) renders unconditionally.
- [x] Intro gated only by `!isResultsMode` (search/section), **not** item count → shows on bare `/` with zero feuds.
- [x] Reuses existing copy, consistent with [HowItWorks.jsx](src/pages/HowItWorks.jsx) and the `noscript` block.
- [x] Trust line also surfaced in the dark hero banner (see #6).
- [x] Visual rendering verified by owner (desktop + mobile).

**Acceptance:** With the feud API returning an empty list, the homepage still presents multiple
paragraphs of original content, clear navigation, and the trust framing, with no large empty regions. ✅

---

## Priority 1 — Seed real inventory for the review

### 2. Have a handful of genuine active feuds live during review
**Status:** `[x]` — real active feuds are live on the marketplace.

**Action:**
- [x] Real, active feuds present on `/` and `/marketplace` → populated grid, not empty rows.
- [x] End times confirmed to remain active through the review window.
- [x] Spread across categories so category `SectionRow`s and curated sections populate.

**Acceptance:** `/` and `/marketplace` (logged-out) show a populated grid with real items and
working detail pages, and stay populated for the review window. ✅

---

## Priority 1 — Add depth / freshness

### 3. Add a small Blog / "Strategy & News" section (5–8 original articles)
**Status:** `[x]` — 7 original articles + index/article routes, nav/footer/sitemap wired; `npm run build` passes; verified.

**Why it matters:** The most direct counter to "low informative value." Original, evergreen
articles push total content over the "thin" line and signal an active, maintained site.

**Action — section built:**
- [x] Routes `/blog` (index) and `/blog/:slug` (article), lazy-loaded in [src/App.js](src/App.js);
      added to the `isContentPage` check so the sidebar stays hidden.
- [x] Reused [ContentPageLayout.jsx](src/components/ContentPageLayout.jsx) (layout, side nav, footer, `documentTitle`).
- [x] Added "Strategy & News" to `ContentPageLayout` `NAV_LINKS` + `MAIN_LINKS` and the marketplace footer.
- [x] Added `/blog` + all 7 article URLs to [public/sitemap.xml](public/sitemap.xml); blog link in the `<noscript>` block.
- [x] Article data in [src/lib/blogPosts.js](src/lib/blogPosts.js) (`BLOG_POSTS` + `getPostBySlug`,
      `getPostsSortedByDate`, `formatPostDate`). Unknown slug redirects to `/blog`.

**Articles written (7, original, ~600–900 words each):**
- [x] *"How to win your first feud: a beginner's guide to skill-based giveaways"*
- [x] *"Astray speedrun tactics: reading the maze two corridors ahead"*
- [x] *"Crossy Road for competition: momentum, lane-timing, and clean lines"*
- [x] *"Hosting a great feud: choosing the right item, game, and end time"*
- [x] *"Skill vs. chance: why Feud is a competition, not gambling"*
- [x] *"Reading a leaderboard: how 'best valid time' decides winners"*
- [x] *"Fair play on Feud: what counts as a valid attempt (and what gets you flagged)"*

**Quality bar:**
- [x] Original writing, specific and useful — same voice/depth as the Astray guide.
- [x] Real headings, lists, internal links to guides / how-it-works / marketplace.
- [x] Visible publish date + tag + reading time per post; dates spread Apr–Jun 2026.

**Acceptance:** `/blog` lists 7 articles; each renders a full, original, multi-section article;
all linked from nav/footer and present in the sitemap. ✅

> **Optional future freshness (not required for approval):** add more posts over time, e.g.
> *"Tilt Maze & Hexahedral: thinking in moves, not reflexes."* Tracked as a nice-to-have, not a blocker.

---

## Priority 2 — De-risking

### 5. Pre-render the content/guide/blog routes (so crawlers get HTML, not a JS shell)
**Status:** `[x]` — **IMPLEMENTED (2026-06-19) via a jsdom build-time prerender.** Each public
content route is now written to its own static `build/<route>/index.html` with unique content and a
self-referencing canonical. This was reopened and fixed after an AdSense reviewer confirmed every URL
(`/how-it-works`, `/faq`, `/guides/astray`, …) returned byte-for-byte the homepage with
`canonical=https://feuds.ca/` — the previous "rely on Googlebot JS rendering + `<noscript>`" decision
was the root cause of the rejection.

**Why jsdom instead of react-snap / puppeteer:**
- react-snap broke on the CRA5/webpack-5 chunk rewrite (`Unexpected token '<'`, only 4/18 routes).
- A headless Chrome (puppeteer) prerender works on a Linux host but added a heavy Chromium dependency
  to the build and could not be run/verified in the local dev environment.
- **jsdom** is a pure-JS DOM: it executes the *real* built app bundle (so the captured markup matches
  what the client hydrates) with **no browser binary** — identical behavior on any CI/host, and
  fully runnable/verifiable locally.

**What was implemented:**
- [x] Per-route SEO hook [src/lib/usePageSeo.js](src/lib/usePageSeo.js): sets `<title>`, meta
      description, **self-referencing `<link rel="canonical">`**, and OG/Twitter tags from the current
      route. Wired into [src/components/ContentPageLayout.jsx](src/components/ContentPageLayout.jsx),
      so all 13 content pages get it automatically (explicit descriptions added for Blog posts,
      Privacy, Terms).
- [x] React-18 conditional hydrate in [src/index.js](src/index.js): `hydrateRoot` when a pre-rendered
      snapshot is present, else `createRoot().render()`.
- [x] [scripts/prerender.js](scripts/prerender.js): boots an express static server over `build/`,
      loads each route in jsdom (external scripts/fonts blocked, browser-API polyfills installed),
      waits until React has rendered and `usePageSeo` has rewritten the canonical, then writes
      `build/<route>/index.html`. One retry per route; fails the build if any route can't render.
- [x] `build` script = `react-scripts build && node scripts/prerender.js`
      ([package.json](package.json)); `build:csr` and `prerender` provided separately. Dropped
      `puppeteer`; added `jsdom` + `express` as devDependencies.
- [x] Routes pre-rendered (18): `/how-it-works`, `/faq`, `/about`, `/privacy`, `/terms`, `/guides`
      + 4 guides, `/blog` + 7 articles. Dynamic/auth routes (`/`, `/marketplace`, `/feud/*`, etc.)
      intentionally excluded and continue to serve the SPA shell.

**Verification (2026-06-19):**
- [x] `node scripts/prerender.js` reports `ok` for all 18 routes (2,700–5,000 chars of real content each).
- [x] Each `build/<route>/index.html` has a **distinct** self-canonical and `<title>` (13/13 unique
      checked) and the route's own body content in `#root` — e.g. `build/faq/index.html` carries
      `canonical=https://feuds.ca/faq`, `<title>FAQ | Feud</title>`, and all 16 Q&As.
- [x] On a static host the concrete `/<route>/index.html` files are served before the
      `/* /index.html 200` (non-forced) SPA fallback, so crawlers get the unique HTML.

**Acceptance:** Fetching each content URL returns its own unique, self-canonical HTML rather than the
homepage shell. ✅ (Confirm post-deploy with GSC URL Inspection → "View crawled page" per the reviewer.)

### 6. Keep the "skill-based, not gambling, 18+" framing above the fold on the homepage
**Status:** `[x]` — full-width trust ribbon under the hero banner (every slide); verified desktop + mobile.

**Action:**
- [x] Full-width dark trust ribbon flush under the hero banner
      ([FeudMarketplace.jsx](src/pages/FeudMarketplace.jsx) ~line 3008): "Skill-based — not gambling ·
      Free to enter · 18+". Own background so it reads on all three carousel slides; hidden in
      search/section results (`!isResultsMode`). Reuses the `trust*` `t()` keys from #1.
- [x] Reinforced in the intro card below via the badge strip (#1).
- [x] Verified in the first viewport on desktop and mobile (ribbon wraps cleanly; dividers collapse on mobile).

**Acceptance:** The trust framing is visible in the first viewport of `/` on desktop and mobile. ✅

---

## Priority 3 — Surfaced directly by the Google docs

### 7. Ad placement & ad-to-content ratio
**Status:** `[x]` — ad placement reviewed and confirmed compliant by owner.

**Why it matters (doc 1, requirement A):** ads must not appear on screens "without publisher-content
or with low-value content," on navigation/behavioral screens, or where ads outweigh content.

**Action:**
- [x] No ad units on thin/utility screens: login, signup, reset-password, `/create`, settings, empty states, modals.
- [x] Ads only on content-rich pages, with real content surrounding the unit.
- [x] Ad density kept below content density on every page.
- [x] Homepage ad units gated so an empty marketplace never shows ads on a near-empty screen.

**Acceptance:** Every page with an ad unit has substantial publisher content around it; no ad on a
navigation-only, form-only, or empty screen. ✅

### 8. Embedded games & intellectual-property / added-value check
**Status:** `[x]` — game licensing/attribution and added-value confirmed by owner.

**Why it matters (doc 1, requirement A + IP policy):** ads must not run on screens "with embedded or
copied content from others without additional commentary, curation, or otherwise adding value."

**Action:**
- [x] Each game in the library is original, properly licensed, or open-source with required attribution; licenses recorded.
- [x] Trademarked names reviewed and resolved/used permissibly.
- [x] Game pages are framed with original value (guide, rules, leaderboard context) — not bare iframes.
- [x] Ad units are not placed on pure game-play screens lacking original surrounding content.

**Acceptance:** No page is just an unlicensed/uncredited third-party embed; every game has a clear
license/attribution basis and original surrounding content. ✅

---

## Pre-re-application checklist ✅ (all confirmed)

- [x] **#4** `ads.txt` and AdSense `client` IDs match each other **and** the applying account; `/ads.txt` serves as text.
- [x] **#1** Homepage shows substantial original content with **zero** feuds live.
- [x] **#2** Real active feuds are live and remain active through the review window.
- [x] **#3** `/blog` has 7 original articles, linked in nav + footer + sitemap.
- [x] **#6** Trust framing ("skill-based, not gambling, free, 18+") is above the fold on `/`.
- [x] **#5** Pre-render **implemented** (jsdom): every content route writes a unique, self-canonical
      `build/<route>/index.html`; `npm run build` compiles **and** pre-renders all 18 routes.
- [x] **#7** No ad units on thin/navigation/form/empty screens; ad density < content density everywhere.
- [x] **#8** Every embedded game has a license/attribution basis; trademarked names resolved.
- [x] Every page in [public/sitemap.xml](public/sitemap.xml) loads (200), including `/blog*` URLs.
- [x] [public/robots.txt](public/robots.txt) still `Allow: /` for all public/content routes (only gated app routes disallowed).
- [x] The four guides + Privacy + Terms render full content end-to-end (no placeholders).
- [x] No broken links; footer + side nav reach every content page.

**→ Ready to re-submit for AdSense review** once the new build is deployed. All items resolved,
including #5 (pre-render now implemented). After deploy, confirm with GSC URL Inspection that a few
deep URLs ("View crawled page") show their own content, not the homepage.

---

## Reference: current state notes

- **Content pages:** [HowItWorks](src/pages/HowItWorks.jsx), [FAQ](src/pages/FAQ.jsx),
  [About](src/pages/About.jsx), [GameGuides hub](src/pages/GameGuides.jsx) + guides under
  [src/pages/guides/](src/pages/guides/), [Blog](src/pages/Blog.jsx) +
  [BlogPost](src/pages/BlogPost.jsx) ([blogPosts.js](src/lib/blogPosts.js)),
  [PrivacyPolicy](src/pages/PrivacyPolicy.jsx), [Terms](src/pages/Terms.jsx),
  [Disclaimer](src/pages/Disclaimer.jsx).
- **Shared layout:** [ContentPageLayout.jsx](src/components/ContentPageLayout.jsx)
  (per-page SEO — title/description/canonical/OG — via [usePageSeo.js](src/lib/usePageSeo.js)).
- **Homepage:** [FeudMarketplace.jsx](src/pages/FeudMarketplace.jsx) — hero intro card (~3095),
  trust ribbon (~3008), `MarketplaceTextBanner` (~1405), `<Footer>`.
- **SEO/crawler files:** [index.html](public/index.html) (meta, OG, JSON-LD, `<noscript>`),
  [sitemap.xml](public/sitemap.xml), [robots.txt](public/robots.txt), [ads.txt](public/ads.txt).
- **Pre-render:** jsdom build-time prerender — [scripts/prerender.js](scripts/prerender.js) run after
  `react-scripts build` (see `build` script in [package.json](package.json)); conditional hydrate in
  [src/index.js](src/index.js). Writes `build/<route>/index.html` per content route.
- **Routing:** [src/App.js](src/App.js).
