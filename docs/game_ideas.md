# Feud Game Library — Idea Backlog

Design constraints every game on this list must satisfy (matching Astray, Crossy Road,
Tilt Maze and Hexahedral):

- **Self-explanatory.** No tutorial, no menu. A one-line hint that fades is the maximum.
- **Starts on open.** The timer runs from the moment the iframe loads.
- **Race format.** The only score is elapsed time — fastest wins.
- **Short.** ~60–120 seconds total for a competent player.
- **Fair.** Fixed-seed levels (`mulberry32`) so every player races the identical course.
- **No fail state.** Mistakes cost time (spin-out / restart level), never end the run.
- **Touch + keyboard.** Playable one-handed on a phone and on a desktop keyboard.
- **Self-contained.** Lives in `public/games/<slug>/`, no build step, no external assets.
- **Completion signal.** Posts `{ type: "feud_game_complete", game: "<slug>", time_ms }`
  to `window.parent` when finished.

Status legend: ✅ built · 🔨 in progress · 💡 idea

---

## 1. Panic Pizza ✅

**Slug:** `panic-pizza` · **Target time:** ~75s · **Genre:** arcade driving

Top-down scooter run through a tiny town. The pizza tower on the back wobbles with every
turn, and clipping a goose, a sprinkler or a rogue Roomba sends you into a spin and throws
a slice into the street. Five deliveries.

- **Controls:** steer with mouse / finger / `←` `→`. Auto-forward.
- **Hook:** "keep the pizza hot" — a clean streak ramps your speed up; any hit resets it.
- **Comedy:** the leaning pizza stack, slices cartwheeling away, honking geese, a Roomba
  with googly eyes.

## 2. Escalator Escape 💡

**Slug:** `escalator-escape` · **Target time:** ~70s · **Genre:** endless-runner (vertical)

You run **up a down-escalator** that keeps accelerating. Jump briefcases, slide under low
signage, and survive the occasional full reversal where the whole crowd screams. Six floors
of a mall.

- **Controls:** tap = jump, swipe down = slide.
- **Hook:** instantly readable — the direction of travel explains itself.
- **Comedy:** the reversal gag, panicked shoppers, escalator step-eats-shoelace pratfall.

## 3. Toast Launch 💡

**Slug:** `toast-launch` · **Target time:** ~90s · **Genre:** physics puzzle

Fling a slice of bread out of a toaster and bank it off ceiling fans, cats and trampolines
into the butter dish. Eight single-screen puzzles, each solvable in 1–3 flings.

- **Controls:** drag-and-release aim (analog — very hard to bot).
- **Hook:** the only *skill/physics* entry in the library; fills a real gap.
- **Comedy:** everything squishes, and the toast gets visibly more burnt with each retry.

## 4. Elevator Etiquette 💡

**Slug:** `elevator-etiquette` · **Target time:** ~65s · **Genre:** timing / hopper

A vertical stack of elevators. Hop between them while awkward passengers pile in — squeeze
past the guy with the ladder, avoid the one who brought fish for lunch. Reach the penthouse.

- **Controls:** tap the left or right half of the screen to hop.
- **Hook:** tight "one more try" loop, very cheap to build.
- **Comedy:** passenger reaction faces, doors closing on a briefcase.

## 5. Grumpy Goose Getaway 💡

**Slug:** `goose-getaway` · **Target time:** ~70s · **Genre:** chase runner

You stole the picnic sandwich. A goose is behind you. Weave through blankets, sprinklers and
frisbees across four park zones while the honking gets louder the closer it gets.

- **Controls:** single-axis steering, auto-run.
- **Hook:** proximity-driven audio — the honk *is* the pressure gauge.
- **Comedy:** the goose's dead-eyed sprint animation, feathers, a stolen shoe.

## 6. Sock Sorter 3000 💡

**Slug:** `sock-sorter` · **Target time:** ~60s · **Genre:** reflex matching

Conveyor-belt pair-matching. Match socks before they drop into the void; the belt speeds up
each level. Occasionally a sock has a face and screams.

- **Controls:** tap two socks.
- **Hook:** zero learning curve, perfectly fair, extremely botproof-able via input cadence.
- **Comedy:** the screaming sock, the lint monster, the one sock that never has a pair.

## 7. Wobble Tower Ninja 💡

**Slug:** `wobble-tower` · **Target time:** ~80s · **Genre:** timing platformer

Climb a swaying stack of jelly blocks by tapping to jump. Five towers. Knock the boss's
coffee off the top floor on the way up.

- **Controls:** tap to jump (timing-based).
- **Hook:** the sway makes every jump a read, not a memorization.
- **Comedy:** jelly physics, the boss's slow-motion coffee reaction.

## 8. Bathroom Sprint 💡

**Slug:** `bathroom-sprint` · **Target time:** ~60s · **Genre:** lane runner

A "gotta go" dash through an open-plan office. Doors, wet-floor signs, and one colleague who
walks slowly and will not move.

- **Controls:** tap to swap lanes.
- **Hook:** universally understood urgency; no explanation needed.
- **Comedy:** the character's face reddening over time, the slow colleague.

---

## Build checklist for a new game

1. `public/games/<slug>/index.html`, `style.css`, `script.js`, `thumbnail.png`.
2. Read `mobile_landscape=1` from the query string and add the `host-landscape` class.
3. Post `feud_game_complete` with `time_ms` **and** `timeMs` on finish (fire once only).
4. Add a `game_library` row (`title`, `slug`, `description`, `instruction`, `levels_count`,
   `avg_duration_minutes`, `min_time_ms`, `play_url`, `status`) — see
   `my-workspace/table/game_library.xs`.
5. Set `min_time_ms` below the theoretical perfect run but above any plausible bot floor.
6. Add a guide: entry in `src/lib/gameGuides.js`, page in `src/pages/guides/`, route in
   `src/App.js`, plus mentions in `src/pages/HowItWorks.jsx` and `src/pages/FAQ.jsx`.
