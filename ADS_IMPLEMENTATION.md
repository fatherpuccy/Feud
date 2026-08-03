# Google AdSense — Ad Placements Implementation

> **⚠️ STATUS 2026-07-03: ALL PLACEHOLDER PLACEMENTS REMOVED.** During the
> AdSense low-value-content remediation (see
> [ADSENSE_LOW_VALUE_CONTENT_CRITERIA.md](ADSENSE_LOW_VALUE_CONTENT_CRITERIA.md))
> every fake/placeholder ad surface was removed from the app:
>
> - **Rewarded Video interstitial** (FeudPublic "Start Attempt" flow) — REMOVED.
>   It showed a fake, non-dismissable "Sponsored / Ad Playing…" countdown, which
>   (a) is *misleading functionality* (simulating an ad that doesn't exist),
>   (b) would be a banned prestitial-with-countdown format under the Better Ads
>   Standards even if real, and (c) can't be filled by AdSense for web anyway
>   (rewarded units are AdMob/Ad Manager products). The "A 30-second ad will
>   play before each attempt" notices were removed with it. Attempts now start
>   immediately.
> - **Banner / Out-Stream placeholders** — no `<AdSlot>` is rendered anywhere;
>   the component ([src/components/AdSlot.jsx](src/components/AdSlot.jsx)) is
>   kept unused for a future compliant rollout.
>
> Real ad units should only be added **after** AdSense approval, as standard
> display units on content-rich screens, never on gameplay/form/empty screens.
> The sections below are kept as historical reference only.

This document tracks the rollout of Google AdSense ad placements across the
Feud web app. It is updated **as work progresses** — each checklist item below
flips from `[ ]` to `✅` the moment the corresponding change lands in the code.

---

## 1. Overview

Three ad types are being introduced:

| # | Ad type            | Where it appears                                                | Status |
|---|--------------------|-----------------------------------------------------------------|--------|
| 1 | **Baner**         | Marketplace — after every two category rows                     | ✅ done |
| 2 | **Rewarded Video** | Start Attempt flow on a Feud's public page                      | ✅ done |
| 3 | **Out-Stream**     | FeudPublic — below item picture/specs and below the leaderboard | ✅ done |

A single reusable React component — [`src/components/AdSlot.jsx`](src/components/AdSlot.jsx) —
renders all banner and out-stream placeholders so size and styling stay
consistent. The rewarded video placeholder is a self-contained overlay rendered
inline in [`src/pages/FeudPublic.jsx`](src/pages/FeudPublic.jsx).

---

## 2. Placements

### 2.1 Banner — Marketplace

- File: [`src/pages/FeudMarketplace.jsx`](src/pages/FeudMarketplace.jsx)
- Component: `<AdSlot variant="banner" />`
- Placement: rendered inside the `categorySectionGroups.map(...)` loop, after
  every second category row (i.e. after rows 2, 4, 6, …).
- Placeholder marker:

  ```jsx
  {/* ADSENSE BANNER - Replace with AdSense ad unit code */}
  ```

### 2.2 Rewarded Video — Start Attempt flow

- File: [`src/pages/FeudPublic.jsx`](src/pages/FeudPublic.jsx)
- Trigger: every "Start Attempt" button (`handlePlayNowClick` →
  `handleConfirmStartGame`).
- Behaviour:
  1. Player clicks **Start Attempt**.
  2. A non-dismissable, full-screen overlay appears with a 5-second
     countdown labelled **"Ad Playing… [X seconds remaining]"**.
  3. When the countdown hits 0 the overlay closes and the game starts
     automatically (`setPlayVisible(true)`).
- A small italic grey notice is rendered directly under each Start Attempt
  button: **"A 30-second ad will play before each attempt"**.
- Placeholder marker:

  ```jsx
  {/* ADSENSE REWARDED VIDEO - Replace placeholder with AdSense Rewarded Ad Unit code */}
  ```

### 2.3 Out-Stream — FeudPublic

- File: [`src/pages/FeudPublic.jsx`](src/pages/FeudPublic.jsx)
- Component: `<AdSlot variant="outstream" />`
- Placements:
  1. Directly below the item picture / item specs section
     (closing `</section>` of the gallery + specs block).
  2. Directly below the leaderboard / player-board section
     (closing `</section>` of the registration & leaderboard block).
- Placeholder marker:

  ```jsx
  {/* ADSENSE OUT-STREAM - Replace with AdSense Out-Stream Ad Unit code */}
  ```

---

## 3. Responsive sizing

All banner and out-stream slots share the same responsive sizing, implemented
with Tailwind breakpoints inside `AdSlot`:

| Breakpoint            | Tailwind   | Ad size          |
|-----------------------|------------|------------------|
| Mobile  ( < 768 px )  | (default)  | **320 × 50**     |
| Tablet  ( 768–1024 )  | `md:`      | **468 × 60**     |
| Desktop ( > 1024 px ) | `lg:`      | **728 × 90**     |

The outer wrapper is `w-full`, the inner placeholder uses
`mx-auto max-w-[…] h-[…]` per breakpoint, so each slot stretches edge-to-edge
of the page while the ad itself stays centred.

---

## 4. Replacing the placeholders with real AdSense code

Once your AdSense account is approved:

1. Add the AdSense site-wide loader once in `public/index.html`:

   ```html
   <script async
     src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
     crossorigin="anonymous"></script>
   ```

2. **Banner & Out-Stream** — in [`src/components/AdSlot.jsx`](src/components/AdSlot.jsx),
   replace each placeholder `<div>` with the AdSense `<ins>` snippet for that
   ad unit, e.g.:

   ```jsx
   <ins className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
        data-ad-slot="YYYYYYYYYY"
        data-ad-format="auto"
        data-full-width-responsive="true" />
   ```

   Then push the slot after mount:

   ```jsx
   useEffect(() => { (window.adsbygoogle = window.adsbygoogle || []).push({}); }, []);
   ```

3. **Rewarded Video** — Google AdSense Rewarded Ads are delivered via the
   H5 Games Ads SDK (`adsbygoogle.js` with `data-overlays={"bottom: true"}`
   and the `adBreak`/`adConfig` API). In
   [`src/pages/FeudPublic.jsx`](src/pages/FeudPublic.jsx) replace the
   `RewardedAdOverlay` countdown placeholder with a call to:

   ```js
   window.adBreak({
     type: "reward",
     name: "feud-start-attempt",
     beforeReward: (showAdFn) => showAdFn(),
     adDismissed: () => {/* user closed before reward — block game start */},
     adViewed:    () => startGame(),   // call existing setPlayVisible(true)
     adBreakDone: () => {/* cleanup    */},
   });
   ```

   Keep the surrounding state (`showRewardedAd`, `startGame()`) — only swap
   out the countdown UI for the real SDK call.

---

## 5. Notes on the rewarded video flow

- The placeholder uses a 5-second countdown so the dev/QA experience stays
  fast; the production AdSense unit is ~30 seconds (which is why the user-facing
  notice already says **"A 30-second ad will play before each attempt"**).
- The overlay is intentionally non-dismissable (no `Escape`, no backdrop click,
  no close button) so it accurately simulates a non-skippable rewarded ad.
- The game only starts (`setPlayVisible(true)`) when the countdown resolves
  naturally — mirroring the AdSense `adViewed` callback contract.
- Session-token verification still runs **before** the ad starts, so an
  expired session is surfaced to the player without burning an ad impression.

---

## 6. Progress checklist

- ✅ Step 1: Locate and identify the Marketplace component/page
- ✅ Step 2: Implement banner ad placeholders after every two category rows
- ✅ Step 3: Apply responsive sizing to marketplace banner ads
- ✅ Step 4: Locate the Start Attempt button component
- ✅ Step 5: Add the notice text under the Start Attempt button
- ✅ Step 6: Build the non-skippable rewarded video overlay/modal with countdown
- ✅ Step 7: Wire the overlay so the game starts automatically when countdown ends
- ✅ Step 8: Locate the FeudPublic page component
- ✅ Step 9: Place first out-stream ad unit below item picture/specs
- ✅ Step 10: Place second out-stream ad unit below leaderboard/player board
- ✅ Step 11: Apply responsive sizing to both out-stream ad units
- ✅ Step 12: Generate ADS_IMPLEMENTATION.md
