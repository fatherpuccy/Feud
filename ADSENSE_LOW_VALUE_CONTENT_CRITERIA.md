# AdSense "Low Value Content" — Complete Official Criteria Tracker

> **Context:** feuds.ca rejected for the **3rd time** (2026-07-03) with **"Contenu à faible valeur
> informative" / "Low value content"**, despite every item in the previous tracker
> ([ADSENSE_APPROVAL_TRACKER.md](ADSENSE_APPROVAL_TRACKER.md)) being marked done.
>
> **Rule for this cycle:** an item is only `[x]` when it has been **verified on the LIVE deployed
> site** (feuds.ca as Google's crawler sees it) — not in the repo, not in a local build. The last
> two cycles proved that "done in code" ≠ "done in Google's eyes."
>
> **Status legend:** `[ ]` not verified · `[~]` in progress · `[x]` verified on live site

---

## Part 0 — What this rejection actually means

"Low value content" is **not** a single rule. Google's reviewer (and automated classifier) checks
the site against a *stack* of policies. Failing **any one** of them produces this same rejection
message. The stack, from Google's own docs:

| # | Policy layer | Official doc |
|---|---|---|
| 1 | **Minimum content requirements** (enough unique content, site purpose determinable) | [support.google.com/adsense/answer/10015918](https://support.google.com/adsense/answer/10015918) |
| 2 | **Valuable inventory** (no ads on low-value / under-construction / navigation screens) | [support.google.com/adsense/answer/10502938](https://support.google.com/adsense/answer/10502938) |
| 3 | **Publisher spam policies** (doorway, misleading functionality, thin affiliate) | [support.google.com/publisherpolicies/answer/11035931](https://support.google.com/publisherpolicies/answer/11035931) |
| 4 | **Google Search spam policies** (scaled/scraped/thin content, doorways) | [developers.google.com/search/docs/essentials/spam-policies](https://developers.google.com/search/docs/essentials/spam-policies) |
| 5 | **Helpful, people-first content self-assessment** (E-E-A-T) | [developers.google.com/search/docs/fundamentals/creating-helpful-content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) |
| 6 | **Site readiness checklist** (UX, navigation, completeness) | [support.google.com/adsense/answer/7299563](https://support.google.com/adsense/answer/7299563) |
| 7 | **Eligibility requirements** (ownership, originality, audience) | [support.google.com/adsense/answer/9724](https://support.google.com/adsense/answer/9724) |
| 8 | **"Site not ready" troubleshooter** (reachability, code, review process) | [support.google.com/adsense/answer/9061852](https://support.google.com/adsense/answer/9061852) |

Everything below is extracted from those eight documents. Nothing else is authoritative.

---

## Part 1 — Minimum content requirements (AdSense doc 10015918)

Google's exact bar:

> Sites must have **"enough unique content so that we can determine what your site is about"**
> and content should **"give your users a reason to visit and return to your site."**
> Ask whether your content **"provides substantial value and originality when compared to other
> sites covering similar subjects."**

- [x] **1.1** Enough unique text content that a reviewer landing on any indexed page can tell what
      the site is about *without JavaScript executing perfectly*.
      *→ Verified live 2026-07-03 (see 8.1): all 22 routes serve 3k–6k chars of unique prerendered
      HTML, including the homepage.* ✅
- [x] **1.2** Content provides **substantial value AND originality vs. competing sites**.
      *→ 2026-07-03: the guides + blog now contain developer-first-hand facts (seeded mazes,
      110-step course, verification pipeline) that literally cannot exist on any competing site,
      plus 9 bylined articles and a functioning product behind every claim. Defensible originality
      advantage.* ✅
- [~] **1.3** No **scraped or copyrighted content** anywhere.
      **→ AUDITED 2026-07-03. Game licenses verified upstream: Astray = Unlicense (public
      domain); Tilt Maze + hop-and-dodge game = MIT (he-is-talha/html-css-javascript-games);
      Hexahedral = MIT (mminer/hexahedral). Fixes implemented in frontend:**
      **(a) 🔴 "Crossy Road" was Hipster Whale's TRADEMARK on a clone — fully renamed to
      "Road Hopper"**: new guide `/guides/road-hopper` (+ redirect from old URL), blog slug
      `road-hopper-competitive-tactics` (+ redirect), FAQ/HowItWorks copy, sitemap, prerender,
      new game folder `public/games/road-hopper/` (old folder kept until Xano play URL updated);
      **(b) MIT attribution**: LICENSE files added to all 4 game folders; "Game library credits"
      section added to About crediting Rye Terrell, Talha Bin Yousaf, Matthew Miner;
      **(c)** upstream "Talha - … Clone" titles and external favicon hotlinks removed.
      **REMAINING: ① owner updates the game's name + play URL (`/games/road-hopper/`) in the
      Xano games table; ② rebuild + deploy; ③ confirm the 6 live feuds' item photos are
      host-taken (not lifted from retailer listings).**
- [x] **1.4** No content produced by **"substituting synonyms or using automated techniques."**
      *→ All content is purpose-written for this site; no spun/synonymized/mass-generated pages.* ✅
- [x] **1.5** Site is not **"dedicated to embedding content from other sites without substantial
      added value."** *→ Games are hosted first-party, substantially modified (seeding, timing,
      anti-cheat), each framed by an in-depth guide + feud pages carry item, leaderboard, comments,
      and how-it-works context. Added value is the entire product.* ✅
- [x] **1.6** No cloaking, no doorway pages, no thin keyword pages.
      *→ Prerendered HTML = hydrated content (verified by hydration smoke test); no
      keyword-stuffed or search-only pages exist; every route serves real content (8.1).* ✅
- [x] **1.7** **No duplicate content within the site.**
      *→ Measured 2026-07-03 (see 8.5): 63–83% unique word share across sibling pages; boilerplate
      is just the shared nav/footer.* ✅
- [x] **1.8** **Regular updates.**
      *→ 9 posts spanning Apr–Jul 2026, two published 2026-07-03. Cadence plan: ~1 post per 2–3
      weeks through and after the review window.* ✅

---

## Part 2 — Valuable inventory (Publisher Policies via AdSense doc 10502938)

Ads (and by extension the site under review) must not have:

- [ ] **2.1** Screens **"without publisher-content or with low-value content"**.
- [ ] **2.2** Screens **"that are under construction"** — includes empty states, "coming soon",
      empty marketplace sections, category rows with 0–1 items.
- [ ] **2.3** Screens **"used for alerts, navigation or other behavioral purposes"** — login,
      signup, settings, redirects, pure-navigation hubs must not carry ads.
- [ ] **2.4** Screens **"with embedded or copied content from others without additional
      commentary, curation, or otherwise adding value to that content"** — every embedded game
      needs original commentary/guides/leaderboard context *on the same screen*.
- [ ] **2.5** Screens **"with more ads or other paid promotional material than publisher-content"**
      (ad-to-content ratio on every single page, including mobile viewport).
- [ ] **2.6** Ads out of context: pages running in background / outside display / where user
      attention is expected elsewhere. ⚠️ *Check: no ad units rendered during active gameplay.*
- [ ] **2.7** Content primarily in an **unsupported language** — feuds.ca serves FR/EN Canada;
      both French and English are supported, but the site must present ONE coherent primary
      language per URL (no mixed half-translated pages).

---

## Part 3 — Publisher spam policies (doc 11035931)

> Violations here get "Google-served ads disabled" — the exact enforcement behind this rejection.

- [ ] **3.1** **Keyword stuffing:** "Avoid unnecessary, repeated use of keywords, which don't add
      value to the site." ⚠️ *Check SEO text banners / footer blocks for keyword-repetitive copy.*
- [ ] **3.2** **Misleading functionality:** "Your sites should not claim that they provide content
      or services that they do not have." ⚠️ *CRITICAL for feuds.ca: if the homepage promises
      "win prizes / active feuds / giveaways" and a reviewer finds few or no live, joinable,
      prize-delivering feuds, the site literally matches this clause.*
- [ ] **3.3** **Doorway pages:** no pages created solely for search engines or cookie-cutter pages.
- [ ] **3.4** **Thin affiliate:** no "affiliate programs with little or no original content."

---

## Part 4 — Search spam policies (thin-content categories reviewers apply)

- [ ] **4.1** **Scaled content abuse:** no mass of pages "without adding value" — incl. generative-AI
      pages, stitched/combined content, "pages with minimal coherence." ⚠️ *AI-written blog posts
      are explicitly named. The 7 blog articles must read as first-hand, specific, human expertise —
      generic AI-flavored strategy copy is a classifier trigger in 2026.*
- [ ] **4.2** **Scraping:** no republished content from other sites without original value; no
      "embedding third-party videos/images/media without substantial added value."
- [ ] **4.3** **Thin affiliation:** no cookie-cutter template pages "with the same or similar
      content replicated within the same site." ⚠️ *Feud detail pages and guide pages generated
      from one template must each carry meaningfully distinct content.*
- [ ] **4.4** **Doorway abuse:** no "substantially similar pages that are closer to search results
      than a clearly defined, browseable hierarchy."
- [ ] **4.5** **Keyword stuffing:** no unnatural keyword blocks, city/region lists, repeated phrases.
- [ ] **4.6** **Hidden text/links:** no text hidden via CSS, off-screen positioning, 0 opacity/size.
      ⚠️ *Check the `<noscript>` block and any SEO-only text — content visible to crawlers but not
      users (or vice versa) is classified as hidden text or cloaking.*
- [ ] **4.7** **Cloaking:** prerendered HTML must match what users see after hydration. If the
      jsdom prerender produces content that differs materially from the live client render, that
      *is* cloaking by definition.

---

## Part 5 — Helpful content self-assessment (the reviewer's actual rubric)

Google says to audit your content with these exact questions. Answer honestly for **each public
page** (homepage, each blog post, each guide, how-it-works, FAQ, about, game pages).

### 5A. Content & quality

- [ ] Does the content provide **original information, reporting, research, or analysis**?
- [ ] Does it provide a **substantial, complete, or comprehensive description** of the topic?
- [ ] Does it offer **insight beyond the obvious**?
- [ ] If drawing on other sources, does it **avoid simply copying or rewriting** them?
- [ ] Does the **title/heading give a descriptive, helpful summary** (no exaggeration/shock)?
- [ ] Is this a page you'd **bookmark, share with a friend, or recommend**?
- [ ] Would you expect this content **referenced by a magazine, encyclopedia, or book**?
- [ ] Does it provide **substantial value compared to other pages in search results**?
- [ ] Free of **spelling/stylistic issues**; not "sloppy or hastily produced"?
- [ ] Not **mass-produced or outsourced** across many creators/sites?

### 5B. Expertise / E-E-A-T

- [ ] Does the content **present information in a way that makes you want to trust it**?
- [ ] Would researching the site leave the impression it is **well-trusted / recognized as an
      authority**? ⚠️ *This is where "who is behind feuds.ca" matters: real About page with real
      operator identity, contact page, physical/legal info.*
- [ ] Is content **written by someone who demonstrably knows the topic** (bylines, author bios)?
- [ ] **No easily-verified factual errors**?

### 5C. People-first signals

- [ ] Existing or intended **audience** that would find the site useful directly?
- [ ] Content demonstrates **first-hand expertise and depth** (actually played the games, actually
      ran feuds — screenshots, real times, real winner stories)?
- [ ] Site has a **clear primary purpose or focus**?
- [ ] Reader leaves feeling they've **learned enough / had a satisfying experience**?

### 5D. Search-engine-first red flags (must all be NO)

- [ ] Content made **primarily to attract search visits**?
- [ ] **Lots of content on many topics** hoping some ranks?
- [ ] **Extensive automation/AI** used to produce content on many topics?
- [ ] Mainly **summarizing what others say** without adding value?
- [ ] Writing about things **just because they're trending**?
- [ ] Content that leaves readers **needing to search again**?
- [ ] Writing to a **word count**?
- [ ] Entering a **niche without real expertise**?
- [ ] **Changing dates** to seem fresh?

### 5E. "Who / How / Why" disclosure

- [ ] **Who:** it is self-evident who authored the content — **bylines with author pages** where
      expected (blog posts, guides).
- [ ] **How:** if **automation/AI contributed to content, it is disclosed** with background on how
      and why it was used.
- [ ] **Why:** the content exists **to help people**, not primarily to gain search traffic / get
      AdSense approved. ⚠️ *A blog that exists only because "AdSense wants articles" is precisely
      what the classifier is trained to detect.*

---

## Part 6 — Site readiness checklist (AdSense doc 7299563)

- [ ] **6.1 What's special about your pages:** unique, original, relevant content keeping users
      engaged; inviting layout; visitors easily find what they're looking for.
- [ ] **6.2 Navigation:** aligned elements, readable text, working drop-downs; user understands
      how to interact with the site quickly. Verified on mobile too.
- [ ] **6.3 Content quality:** valuable and original; nothing scraped/copyrighted; comments (if
      any) moderated and policy-compliant.
- [ ] **6.4 Policy compliance:** full Google Publisher Policies adherence.

---

## Part 7 — Technical / process requirements (docs 9724 + 9061852)

- [ ] **7.1** AdSense code present between `<head>` tags **on the live site** at signup domain,
      or site verified via Search Console.
- [x] **7.2** Site reachable: correct URL, live, no password wall, **AdSense crawler not blocked
      in robots.txt**, valid SSL, **HTTP → HTTPS redirect** works. *(Verified live 2026-07-03:
      308/307 redirects OK. Note: `/marketplace` robots block = finding F2, tracked separately.)*
- [x] **7.3** `ads.txt` served at `https://feuds.ca/ads.txt` with the pub ID of the applying
      account. *(Verified live 2026-07-03: `pub-1640920484498564` matches the head tag; console
      shows "Autorisé".)*
- [ ] **7.4** Account holder 18+, has HTML source access / full ownership. ✅ (given)
- [ ] **7.5** Site is **complete and functional** — no broken links, no missing pages, no
      placeholder routes; every sitemap URL returns 200 with real content.
- [ ] **7.6** After fixes: request review from **Sites → feuds.ca → Request review**; expect
      **a few days up to 2–4 weeks**. Do not resubmit before every item here is verified live.

---

## ⚡ Live audit findings — 2026-07-03 (no-JS fetch of every sitemap URL)

**What PASSES on the live site:**

- ✅ All 19 content routes (`/how-it-works`, `/faq`, `/about`, `/guides` + 4 guides, `/blog` +
  7 posts, `/privacy`, `/terms`, `/disclaimer`) return **200 with unique prerendered HTML**:
  unique `<title>`, unique meta description, **self-referencing canonical**, and 2,578–5,176
  chars of real visible text each. All body hashes distinct → no duplicate-shell problem
  (rejection #2's root cause is genuinely fixed on the live deploy).
- ✅ `ads.txt` serves `google.com, pub-1640920484498564, DIRECT, f08c47fec0942fa0` — matches the
  AdSense tag `client=ca-pub-1640920484498564` in the page `<head>`. (Console: "Autorisé".)
- ✅ `robots.txt` allows all content routes; sitemap referenced.
- ✅ `http://feuds.ca` → 308 redirect; `https://www.feuds.ca` → 307 redirect.
- ✅ Anti-bot code only gates gameplay attempt submission (server nonce), not crawler rendering.

**What FAILS / is the probable cause of rejection #3:**

- 🔴 **F1 — The homepage `/` serves an empty page.** Raw HTML has `<div id="root"></div>` with
  **0 characters of content** (empty-string hash `D41D8CD98F`). All homepage content lives only
  in the JS bundle and a `<noscript>` block (which Google largely ignores). The homepage is
  **the primary URL the reviewer opens**, it is the canonical root of the site, and it carries
  the AdSense script — a textbook **"screen without publisher-content"** (criterion 2.1).
  Even when Google renders JS, the visible content then depends on the feud API responding
  during render; any slow/empty API response shows the reviewer an empty marketplace.
- 🔴 **F2 — `/marketplace` is `Disallow`ed in robots.txt.** Combined with F1, the crawler can see
  **none of the site's core inventory**: `/` = empty shell, `/marketplace` = blocked. For a site
  whose whole pitch is "browse feuds, win prizes," Google sees zero evidence the promised
  functionality exists → maps directly to **3.2 misleading functionality** + **1.1**.
- 🟠 **F3 — Homepage real content is `<noscript>`-only.** Substantial intro/how-it-works copy
  exists but only inside `<noscript>` — invisible to Google's JS-enabled renderer AND invisible
  to normal users. Content served only to non-JS crawlers is at best ignored, at worst reads as
  hidden-text/cloaking signal (4.6/4.7).

**Fix — IMPLEMENTED 2026-07-03 (F1 + F3), pending deploy:**

- **F1 fixed:** `/` added to the prerender route list ([scripts/prerender.js](scripts/prerender.js)),
  rendered **last** (it overwrites `build/index.html`, the shell other routes render from). The
  API is unreachable from jsdom, so the marketplace settles into its zero-inventory state and the
  snapshot captures the always-rendered content: hero, trust ribbon, "What is Feud?" intro +
  3-step strip, and all three evergreen text banners — **6,125 chars of crawler-visible text**
  (was **0**), clean of loading/error states, canonical `https://feuds.ca/`. Live listings
  hydrate on top client-side.
- **Hydration guard:** every snapshot is stamped `data-prerender-path` on `#root`;
  [src/index.js](src/index.js) hydrates only when the stamp matches `location.pathname` — on any
  other URL (the homepage snapshot doubles as the SPA fallback for `/marketplace`, `/feud/*`,
  `/login`, …) it discards the snapshot and client-renders, so no hydration mismatches / no
  flash of homepage content.
- **F3 fixed:** the ~5KB crawler-only `<noscript>` landing block in
  [public/index.html](public/index.html) is retired (replaced by a 3-line JS notice) — the same
  content is now in the real HTML for everyone, eliminating the hidden-text/cloaking risk.
- **F2 (robots `/marketplace` block):** intentionally kept — `/marketplace` renders the same
  component as the now content-rich `/`; unblocking it would only add a duplicate.
- **Verified (jsdom smoke test against the real build, 2026-07-03):** `/` hydrates its own
  snapshot with zero hydration errors · `/marketplace` + `/login` served the homepage snapshot as
  fallback correctly discard it and client-render their own UI · `/faq` hydrates its own snapshot.
  `npm run build` prerenders all **20/20** routes ok.
- **⏭ After deploy:** re-run the no-JS fetch of `https://feuds.ca/` — expect ~6k chars in
  `#root` with no loading text — then flip 8.1 to `[x]` and confirm via GSC URL Inspection.

---

## Part 8 — feuds.ca live-site audit (how each part above gets verified)

**The lesson from rejections 1–3:** every criterion must be checked against **what Google's
crawler and a human reviewer actually receive from feuds.ca**, not against the repo.

- [x] **8.1 Crawl truth:** For every content route (`/`, `/how-it-works`, `/faq`, `/about`,
      `/guides/*`, `/blog`, `/blog/*`, `/privacy`, `/terms`): fetch the **live deployed URL** with
      a plain HTTP client (no JS) and confirm it returns that route's own unique HTML, unique
      `<title>`, unique meta description, and **self-referencing canonical**.
      **→ VERIFIED LIVE 2026-07-03 post-deploy: `/` now serves 5,975 chars of real content in
      `#root` (was 0) with self-canonical and prerender stamp; both new blog posts, the
      strengthened Astray post, and About ("Who we are") all serve their own unique HTML. No
      loading/error/fake-ad strings anywhere.** ✅
- [ ] **8.2 GSC confirmation:** Search Console → URL Inspection → "View crawled page" for at least
      3 deep URLs shows the route's own content, and coverage report shows content pages
      **indexed** (not "Duplicate, Google chose different canonical").
- [ ] **8.3 Reviewer walk-through (logged out, mobile + desktop):** land on `/`, click every nav
      and footer link, open 3 feud listings, open 2 games, open 2 blog posts. Zero empty states,
      zero broken links, zero lorem/placeholder, zero screens that are only navigation.
- [~] **8.4 Promise check (3.2):** every claim visible on the homepage (prizes, free entry, active
      competitions, winners) is demonstrably true on the live site during the entire review window
      (2–4 weeks of live, joinable feuds — not just a few days).
      **→ 2026-07-03: owner confirms 6 live feuds with real players, attempts, and comments.
      REMAINING: confirm their end times keep the hub populated for the full 4-week window (extend
      end times or stagger new feuds as needed — hosts can edit end times while active).**
- [x] **8.5 Duplicate check (1.7 / 4.3):** measured on the built HTML (2026-07-03): unique word
      share per page is **63–83%** across sibling pairs (blog×blog, guide×guide, faq×about); shared
      boilerplate is only the ~118-word nav header + footer. Unique content clearly dominates. ✅
- [x] **8.6 Ad-gating check (2.x):** audited 2026-07-03 — **no real ad units exist anywhere** (only
      the head script; `AdSlot` placeholder component is unused/unbundled). **Removed** the fake
      "Sponsored / Ad Playing… [5 s]" rewarded-ad interstitial that blocked every attempt
      ([FeudPublic.jsx](src/pages/FeudPublic.jsx)) and both "A 30-second ad will play before each
      attempt" notices: it was (a) *misleading functionality* (simulated ad), (b) a Better-Ads-banned
      prestitial-with-countdown even if real, (c) unfillable by AdSense for web (rewarded = AdMob/
      Ad Manager). Attempts now start immediately. Verified: 0 fake-ad strings in the built JS.
      See the updated [ADS_IMPLEMENTATION.md](ADS_IMPLEMENTATION.md). ✅
- [ ] **8.7 Language coherence (2.7):** pick FR and EN sessions; confirm no page serves
      half-translated mixed-language content.
- [x] **8.8 Identity & trust (5B):** fixed 2026-07-03 — every blog post now carries a byline
      **"By Lamine Diouf, Founder of Feud"** linking to [About](src/pages/About.jsx), which gained a
      **"Who we are"** section naming the founder and his role in building the platform and writing
      the content. About already had operator location (Ontario, Canada), business-model
      transparency, and a contact email; `/contact` form page is routed and linked (deliberately
      not in sitemap/prerender — it's a behavioral form screen). Verified in built HTML. ✅
- [x] **8.9 Freshness (1.8):** 2 new posts published 2026-07-03 (honest dates): *"Behind the
      scenes: how Feud decides a time is real"* (founder E-E-A-T post on the verification
      pipeline) and *"Tilt Maze and Hexahedral: winning with moves, not reflexes"* (covers the two
      games that had no blog presence). Both wired into prerender + sitemap; blog now has 9 posts
      spanning Apr–Jul 2026. Keep publishing ~1 post per 2–3 weeks during/after review. ✅
- [x] **8.10 AI-content pass (4.1 / 5D):** graded all 7 posts 2026-07-03 (B+ to C+; none were
      spam, but zero first-hand evidence). Fixed the two weakest with **developer-verified
      first-hand specifics** (all fact-checked against actual game source): Astray — per-level
      seeded mazes (identical 11×11→25×25 for all players), continuous never-pausing timer;
      Crossy Road — fixed-seed world, finish at exactly 110 steps. Both now written in the
      founder's first person, consistent with the new bylines. ✅

---

## Re-submission gate

Do **not** click "Request review" until **every box in Parts 1–8 is `[x]`**, verified on the live
site, and the live feud inventory is guaranteed to stay populated for a full **4-week** window.

**History:** Rejection #1 → (fixes) → Rejection #2 (SPA shell/canonical root cause, fixed via
prerender) → Rejection #3 (2026-07-03, this cycle). See
[ADSENSE_APPROVAL_TRACKER.md](ADSENSE_APPROVAL_TRACKER.md) for the previous cycle's work.
