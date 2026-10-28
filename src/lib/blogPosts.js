// Central content + metadata for the Feud blog ("Strategy & News").
//
// Each post is an original, substantial article about playing, hosting, or
// understanding Feud. Storing the full body here (as structured blocks) keeps
// the blog index, the article pages, internal links, and SEO/sitemap wiring in
// sync, and makes it easy to add new posts over time to keep the site fresh.
//
// Body model:
//   sections: [{ heading, blocks: [...] }]
//   block.type: "p" (paragraph) | "ul" (bullet list) | "ol" (numbered list)
//   "ul"/"ol" blocks carry an `items: string[]`.

// Author shown in the byline of every post. Linking the byline to /about (which
// introduces the founder and gives a direct contact address) is part of the
// site's E-E-A-T signals: Google's helpful-content guidance asks that pages
// carry a byline and that bylines lead to further information about the author.
export const BLOG_AUTHOR = {
  name: "Lamine Diouf",
  role: "Founder of Feud",
  href: "/about",
};

export const BLOG_POSTS = [
  {
    slug: "boosts-are-not-pay-to-win",
    path: "/blog/boosts-are-not-pay-to-win",
    title: "Boosts, honestly: what they do, what they don't, and why they aren't pay-to-win",
    excerpt:
      "Feud sells Boosts, so the fair question is whether money can buy a leaderboard. Here is exactly what a Boost changes in a run, the four rules that keep it from deciding one, and why the run is still yours to make.",
    date: "2026-08-05",
    readingTime: "6 min read",
    tag: "How Feud works",
    lead:
      "Feud sells power-ups called Boosts, and the moment a free competition starts selling anything, one question deserves a straight answer: can somebody buy the win? No — and I would rather show you the mechanics than ask you to take my word for it. I built them, so here is precisely what a Boost changes inside a run, the four rules that stop it from deciding one, and what it still cannot do for you.",
    sections: [
      {
        heading: "The one thing that never changes",
        blocks: [
          {
            type: "p",
            text: "Playing a feud is free and stays free. A Boost is never required to enter, never required to take an attempt, and never required to place on the leaderboard. Nothing about the prize, the rules, or the winning condition changes based on whether anyone bought anything. A player who never spends a cent can win any feud on the platform, and plenty do.",
          },
          {
            type: "p",
            text: "In fact, everyone starts with some. Every player who registers for a feud is handed three free Boosts of each kind the game offers, on the house. The first several times you fire one, you are spending a gift, not a purchase.",
          },
        ],
      },
      {
        heading: "What a Boost actually does",
        blocks: [
          {
            type: "p",
            text: "Road Hopper is the only game with Boosts today, and looking at what they do there makes the ceiling obvious. The Transparent Boost turns your chicken translucent so traffic and trees pass through it for five seconds. The Jet Pack flies you forward automatically for five seconds. The Skip Boost teleports you across the next road or river block onto the grass beyond it.",
          },
          {
            type: "p",
            text: "Now put that next to the run itself. Road Hopper asks for 110 lanes. A five-second window is a small slice of a competitive run, and it buys you exactly one kind of relief: the Transparent Boost buys time by cancelling the setback of a hit, while the Jet Pack and Skip buy a little distance. That is the whole of it. None of them make you faster afterwards, none of them improve your reads, and none of them post a time.",
          },
        ],
      },
      {
        heading: "The four rules that keep it from deciding a feud",
        blocks: [
          {
            type: "ol",
            items: [
              "One Boost per attempt — all kinds counted together. Holding a hundred Boosts does not let you chain them. A run gets one, the same as a run made by a player holding exactly one.",
              "You cannot buy one mid-run. There is deliberately no checkout inside the game. Boosts are stocked before you press Start Attempt, so nobody rescues a collapsing run with a credit card.",
              "A boosted leaderboard time is publicly marked. If your leaderboard time was set on a boosted run, a marker appears next to your name on the leaderboard, and the icon shows which Boost was used.",
              "The marker is not optional. It is derived on the server from the moment the Boost was debited, matched against the attempt you then submitted. Nothing in that chain reads a 'was this boosted?' field from your browser, so dropping a request or editing a payload cannot hide it.",
            ],
          },
          {
            type: "p",
            text: "That last rule has one deliberate bias, and it runs against the buyer: a Boost fired on a run you abandon attaches to your next completed run instead. The system would rather over-disclose than let a single boosted time slip onto the board unmarked.",
          },
        ],
      },
      {
        heading: "So what does a Boost really buy?",
        blocks: [
          {
            type: "p",
            text: "Consistency, mostly. Attempts are unlimited and every completed run replaces your leaderboard time, so the real cost of a mistake is not just the run you had going — a slow finish can cost you your position. A Boost lets you protect one promising run through one bad patch. It converts a five-second window of risk into a five-second window of certainty.",
          },
          {
            type: "p",
            text: "What it does not buy is the other 90% of the run: the lane reads, the rhythm, the clean inputs, the discipline not to panic in traffic. Hand a Boost to someone who has not learned the game and they will use it and still finish slowly. Hand one to someone who has, and they shave a setback off a run they were already capable of making. That is the honest description: a Boost helps a good run, it does not manufacture one.",
          },
          {
            type: "p",
            text: "This is also why the leaderboard stays readable. If two players post similar times and one carries the marker, you know something real about how each of them got there — which is precisely why the marker exists.",
          },
        ],
      },
      {
        heading: "Why sell them at all",
        blocks: [
          {
            type: "p",
            text: "Because hosting real prizes costs real money, and I would rather fund the platform with something visible than with entry fees, wagers, or a paywall around the games. An entry fee would change what Feud is. A five-second power-up that everyone gets a free sample of, that can only be used once per run, and that announces itself on the leaderboard, does not.",
          },
          {
            type: "p",
            text: "If you never buy one, you have lost nothing. The prize, the game, the leaderboard and the winning condition are all identical for you. That was the design constraint from the first line of code, and it is the one I am least willing to move on.",
          },
        ],
      },
    ],
  },
  {
    slug: "how-feud-verifies-a-valid-attempt",
    path: "/blog/how-feud-verifies-a-valid-attempt",
    title: "Behind the scenes: how Feud decides a time is real",
    excerpt:
      "I built Feud's attempt-verification pipeline, and this is how it works: what happens when you press Start Attempt, what the game actually reports, and why impossibly fast runs never reach the leaderboard.",
    date: "2026-07-03",
    readingTime: "6 min read",
    tag: "How Feud works",
    lead:
      "Every claim Feud makes — skill decides, everyone competes on equal terms, the fastest valid time wins — depends on one thing: the leaderboard being real. I am the developer behind the platform, and in this post I want to open the hood a little and show what actually happens between you pressing Start Attempt and a time appearing on the board. Not because you need to know it to play, but because a competition is easier to trust when you can see how it protects itself.",
    sections: [
      {
        heading: "What happens when you press Start Attempt",
        blocks: [
          {
            type: "p",
            text: "A recorded attempt does not simply open the game. First, the platform verifies your player session for that specific feud. Then the server issues a one-time start credential — think of it as a single-use ticket — that is bound to you, to the feud, and to that one attempt. The server also records when the ticket was issued. Only after that does the game actually open.",
          },
          {
            type: "p",
            text: "That one-time ticket is the backbone of verification. It is consumed when your run is submitted, and a fresh one is required for every attempt — including replays from the results screen. A submission that arrives without a valid ticket, or with one that was already used, is rejected before it ever touches the leaderboard.",
          },
        ],
      },
      {
        heading: "Why 'impossibly fast' runs never rank",
        blocks: [
          {
            type: "p",
            text: "Because the server knows when your attempt started, it also knows the earliest moment a genuine completion could possibly arrive. A submission that claims a finish faster than the game can physically be finished — or one that arrives suspiciously instantly after the start ticket was issued — fails verification. This is also what makes replaying an old submission pointless: the ticket it was tied to is already spent.",
          },
          {
            type: "p",
            text: "The same design protects honest players from a subtler failure: if your connection drops mid-submission, nothing half-counted is left on the board. A run either verifies completely or it does not count at all.",
          },
        ],
      },
      {
        heading: "What the game actually reports",
        blocks: [
          {
            type: "p",
            text: "Each game in the library runs in its own sandbox and measures your run in milliseconds, from the true start of play to the completion condition — touching the exit of Astray's eighth maze, reaching the finish line 110 steps out in Road Hopper, bringing the last ball home in Tilt Maze. When you finish, the game reports that elapsed time to the platform, which pairs it with your attempt ticket and submits the two together for verification.",
          },
          {
            type: "p",
            text: "The leaderboard then keeps exactly one number per player: your fastest verified time. A slower run changes nothing, and a faster one replaces your previous best. This is why replaying can never hurt you — a principle worth internalizing, and one I covered in more depth in the leaderboard guide.",
          },
        ],
      },
      {
        heading: "Test Play: practice without recording",
        blocks: [
          {
            type: "p",
            text: "Every feud also offers a test-play mode that skips all of this: no ticket, no submission, nothing recorded. It is the same game with the same timer, so it is ideal for the scouting and drilling runs described in the game guides. When your route feels ready, switch to a recorded attempt and post it for real.",
          },
        ],
      },
      {
        heading: "What this means for how you play",
        blocks: [
          {
            type: "ul",
            items: [
              "Play normally and verification is invisible — the overwhelming majority of runs verify without you ever noticing the machinery.",
              "There is no percentage in shortcuts. Tampered or automated submissions do not just get invalidated; repeated attempts get accounts flagged and banned.",
              "Your effort is protected. The strictness exists so that when you finally hold the top time, nobody can take it from you with a tool instead of a run.",
            ],
          },
          {
            type: "p",
            text: "Fair play on Feud is not an honor system — it is engineering. If you want the player-facing rules that sit on top of this machinery, the fair-play article covers what counts as a valid attempt, what gets a time thrown out, and what gets an account banned.",
          },
        ],
      },
    ],
  },
  {
    slug: "tilt-maze-hexahedral-thinking-in-moves",
    path: "/blog/tilt-maze-hexahedral-thinking-in-moves",
    title: "Tilt Maze and Hexahedral: winning with moves, not reflexes",
    excerpt:
      "Feud's two puzzle games are won before your hands do anything. Here is how to think in whole-board moves in Tilt Maze, plan backward in Hexahedral, and turn planning into fast times.",
    date: "2026-07-03",
    readingTime: "6 min read",
    tag: "Strategy",
    lead:
      "Astray and Road Hopper reward execution — clean inputs under momentum. Feud's other two games are different animals. Tilt Maze and Hexahedral are puzzle games: the clock is still running, but the fastest players are not the ones with the quickest hands. They are the ones who waste the fewest moves. Having built both into the platform, I can tell you the times at the top of these boards are won in the planning, not the scramble.",
    sections: [
      {
        heading: "One skill, two games: move efficiency",
        blocks: [
          {
            type: "p",
            text: "In a reflex game, time is lost in fumbled inputs. In a puzzle game, time is lost in wasted moves — moves that have to be undone, or that never advanced the position at all. Both Tilt Maze and Hexahedral give you an effectively unlimited move rate; what they punish is churn. The core competitive habit for both is the same: pause, read the position, commit to a line, execute it crisply. Three seconds of reading that saves six moves is always a winning trade.",
          },
        ],
      },
      {
        heading: "Tilt Maze: every tilt moves every ball",
        blocks: [
          {
            type: "p",
            text: "Tilt Maze's defining rule is that you never move one ball — a tilt slides every ball on the board simultaneously until each hits a wall. Beginners fight this: they pick a favorite ball, steer it home, and discover their other balls have scattered into awful positions. Strong players think in whole-board states: not 'where does this tilt send my lead ball' but 'what does the entire board look like after this tilt.'",
          },
          {
            type: "ul",
            items: [
              "Use walls as brakes. A ball only stops when it hits something, so the wall layout is your steering — pick tilts whose stopping points improve several balls at once.",
              "Park balls deliberately. A ball resting in a pocket where the next tilt cannot disturb it is a solved sub-problem; reduce the puzzle one ball at a time.",
              "Watch for free progress: the best tilts advance two or three balls toward the center while parking another. Those are the moves that separate a clean solve from a churned one.",
            ],
          },
          {
            type: "p",
            text: "Like Astray, Tilt Maze's eight levels are generated from fixed per-level seeds — I set it up so every player solves the identical boards, with later levels growing larger and adding balls. That means a solution you work out is permanent knowledge. If you find an eight-tilt line for a board tonight, it is still the board — and still your line — on every future attempt.",
          },
        ],
      },
      {
        heading: "Hexahedral: plan backward from the goal",
        blocks: [
          {
            type: "p",
            text: "Hexahedral asks you to press 3D blocks flat across a grid in the fewest moves, and it is the purest planning game in the library. The forward-looking approach — press something and see what happens — burns moves and time. The winning approach runs the puzzle in reverse: look at the final flattened state, ask which block must be pressed last, and walk backward to the move that must come first. Reverse-reading prunes the options dramatically, because while many moves are possible at each step, very few lead to positions the ending can be reached from.",
          },
          {
            type: "p",
            text: "On the clock, this means the strongest Hexahedral runs look strange: a long, still pause at the start, then a burst of confident presses. Do not let the running timer bait you into moving early. The pause is where the run is won.",
          },
        ],
      },
      {
        heading: "Practicing puzzles for a feud",
        blocks: [
          {
            type: "ol",
            items: [
              "Use test-play for the reading phase. Work out lines with nothing recorded, then switch to recorded attempts to execute them.",
              "Drill the execution separately. Once you know the line, the remaining time is pure input crispness — practice the sequence until it flows without checking.",
              "Bank a safe solve early in the feud, then optimize. A recorded clean solve puts you on the board; refinement passes shave the seconds that win it.",
              "Try experimental lines in Try for Free practice mode, where runs are never recorded — every recorded run replaces your leaderboard time, even one that collapses.",
            ],
          },
          {
            type: "p",
            text: "If you are choosing your first feud and reflex games are not your strength, these two are your home ground. Read the full game guides for the controls and scoring details, find a feud using either game on the hub, and put a plan on the board.",
          },
        ],
      },
    ],
  },
  {
    slug: "fair-play-valid-attempts",
    path: "/blog/fair-play-valid-attempts",
    title: "Fair play on Feud: what counts as a valid attempt (and what gets you flagged)",
    excerpt:
      "Feud is decided by skill, which only works if the leaderboard is honest. Here is exactly what makes an attempt valid, what gets a time thrown out, and what gets an account flagged or banned.",
    date: "2026-06-18",
    readingTime: "6 min read",
    tag: "Fair play",
    lead:
      "The whole promise of Feud is that the best player wins — not the luckiest, not the one who found a loophole. That promise only holds if the leaderboard reflects real play. So fair play is not a side rule on Feud; it is the foundation the entire platform stands on. Here is how it works in practice: what counts, what gets invalidated, and what crosses the line into a flag or a ban.",
    sections: [
      {
        heading: "What counts as a valid attempt",
        blocks: [
          {
            type: "p",
            text: "A valid attempt is a genuine, start-to-finish completion of the feud's game, played normally, within the time the feud is active. There is nothing exotic about it — the vast majority of runs are valid by default. You do not need to do anything special to keep an attempt valid; you simply have to play the game the way it is meant to be played.",
          },
          {
            type: "ul",
            items: [
              "It is a real completion of the game under normal play, by you.",
              "It does not depend on cheats, automation, exploits, or manipulation of the game or the platform.",
              "It was set while the feud was live — not before it opened or after it closed.",
              "It reflects your own skill, not a tool or another person playing on your behalf.",
            ],
          },
        ],
      },
      {
        heading: "What gets a time invalidated",
        blocks: [
          {
            type: "p",
            text: "An invalidated time is simply removed from the leaderboard — it no longer counts toward winning. Times are invalidated when they were not earned through legitimate play. The point is not to punish a single mistake but to make sure the board ranks skill and nothing else.",
          },
          {
            type: "ul",
            items: [
              "Using cheats or modified game files to alter how the game behaves.",
              "Automation — scripts, bots, macros, or any tool that plays for you or assists your inputs.",
              "Exploiting a bug or unintended shortcut to post a time that normal play could not reach.",
              "Manipulating the platform — tampering with how times are recorded or submitted.",
            ],
          },
          {
            type: "p",
            text: "If a time is invalidated, your other legitimate times still stand. The system keeps your best valid run, so honest play is never at risk from someone else's cheating being removed.",
          },
        ],
      },
      {
        heading: "What gets an account flagged",
        blocks: [
          {
            type: "p",
            text: "Invalidating a time addresses the run; flagging addresses the player. Repeated or deliberate rule-breaking moves the consequence from the time to the account. This applies to both players and hosts.",
          },
          {
            type: "ul",
            items: [
              "Repeatedly submitting cheated, automated, or exploited times.",
              "For hosts: listing prohibited prizes, or running feuds in bad faith.",
              "Any deliberate attempt to manipulate outcomes, leaderboards, or the platform itself.",
            ],
          },
        ],
      },
      {
        heading: "Flags, bans, and prohibited listings",
        blocks: [
          {
            type: "p",
            text: "Hosts who violate the rules receive an account flag, and two flags result in a permanent ban. Some violations skip straight to a permanent ban with no appeal — most notably listing prohibited prizes such as pornography, weapons, controlled substances, or anything tied to illegal goods or trafficking. Feud reserves the right to remove any listing or account that breaks these terms at any time.",
          },
          {
            type: "p",
            text: "The thresholds are deliberately strict because the cost of a dishonest leaderboard is high: every cheated win is a real prize taken from a player who earned it. Strict enforcement is what keeps the competition worth entering.",
          },
        ],
      },
      {
        heading: "How to stay comfortably on the right side of the line",
        blocks: [
          {
            type: "p",
            text: "Fair play is easy to follow because the rules line up with simply playing the game well. You never need a tool or a trick — Feud is designed so that practice, route knowledge, and clean execution are what win. If you are improving your time by getting better at the game, you are playing exactly as intended.",
          },
          {
            type: "ol",
            items: [
              "Play the game yourself, with normal inputs — no scripts, macros, or assists.",
              "If you find a bug that lets you skip part of the game, do not exploit it; report it.",
              "Hosts: list only legal, ethical prizes, and describe them honestly.",
              "When in doubt, ask whether your advantage comes from skill or from a shortcut. Skill is always fine.",
            ],
          },
          {
            type: "p",
            text: "This is the same principle behind why Feud is a game of skill rather than chance: the link between how well you play and whether you win has to stay intact. Fair-play enforcement is simply how that link is protected — for everyone on the board.",
          },
        ],
      },
    ],
  },
  {
    slug: "how-to-win-your-first-feud",
    path: "/blog/how-to-win-your-first-feud",
    title: "How to win your first feud: a beginner's guide to skill-based Feuds",
    excerpt:
      "New to Feud? Here is exactly how a first-time player goes from browsing the hub to holding the top time when the clock runs out — without spending a cent.",
    date: "2026-06-16",
    readingTime: "7 min read",
    tag: "Beginner",
    lead:
      "Feud turns winning real prizes into a competition: instead of a random draw, the player holding the fastest valid leaderboard time when the feud ends wins the prize. That sounds intimidating if you have never done it, but winning your first feud is mostly about approach, not raw talent. Here is the path a smart beginner takes.",
    sections: [
      {
        heading: "Understand what you are actually competing for",
        blocks: [
          {
            type: "p",
            text: "Every feud is built around one real prize — a single item or a whole bundle — and one game from the Feud Game Library. Whoever holds the fastest valid completion time when the feud's timer hits zero wins that item. There is no entry fee, no purchase, and no luck involved: you are racing the clock and the other players, nothing else.",
          },
          {
            type: "p",
            text: "Because entry is free and attempts are unlimited, the cost of trying is only your time. That changes the whole strategy. You are not protecting a single expensive attempt; you are free to experiment, fail, learn the game, and only then post a serious run.",
          },
        ],
      },
      {
        heading: "Pick the right feud to start with",
        blocks: [
          {
            type: "p",
            text: "Do not start with the most crowded, highest-value feud on the hub. Start with one whose game suits you and whose competition is light enough that a clean run can place well.",
          },
          {
            type: "ul",
            items: [
              "Choose a game you enjoy — you will practice it more, and practice is what wins.",
              "Check the leaderboard before you commit. A feud with a few entries and a beatable top time is a better first target than one with hundreds of players.",
              "Mind the end time. A feud ending in an hour leaves no room to practice; one ending in several days does.",
            ],
          },
        ],
      },
      {
        heading: "Learn the game before you chase a time",
        blocks: [
          {
            type: "p",
            text: "The single biggest beginner mistake is sprinting on attempt one. Your first few runs should be reconnaissance: learn the controls, the layout, and where you tend to lose time. Do this in Try for Free practice mode, where runs are never recorded — every recorded attempt you finish becomes your leaderboard time, even a slow one.",
          },
          {
            type: "p",
            text: "Read the game guide for whatever game the feud uses. Each guide breaks down the controls on desktop and mobile, how scoring works, and the specific techniques that save the most time. Ten minutes of reading often beats an hour of blind attempts.",
          },
        ],
      },
      {
        heading: "Practice deliberately, not just repeatedly",
        blocks: [
          {
            type: "ol",
            items: [
              "Map the course first. Take a couple of slow runs purely to memorize the route or layout.",
              "Fix one mistake at a time. Identify the single spot costing you the most and rerun until it is clean.",
              "Then push for speed. Once the route is muscle memory, start trimming seconds where it is safe.",
              "Bank your best, then improve on it. Each clean run resets the bar you are trying to beat.",
            ],
          },
        ],
      },
      {
        heading: "Time your serious attempts near the end",
        blocks: [
          {
            type: "p",
            text: "Leaderboards move. A top time posted early in a feud can be beaten an hour later — and because every completed run replaces your leaderboard time, your own next run can knock you down too. Post a strong time early, then come back near the deadline and only start another recorded attempt when you are confident you can match or beat it. The player who checks in during the final stretch — and still has practice in their hands — often wins.",
          },
        ],
      },
      {
        heading: "Avoid the common first-timer mistakes",
        blocks: [
          {
            type: "ul",
            items: [
              "Going for speed before you know the game — overshoots and resets cost more than a careful pace.",
              "Entering one attempt and leaving. Feuds reward people who come back and refine.",
              "Ignoring the rules of fair play. Cheats, automation, and exploits invalidate your time and can get you flagged.",
              "Picking feuds purely by prize value instead of by how well the game fits you.",
            ],
          },
          {
            type: "p",
            text: "Win or lose, your first feud teaches you how the platform feels. By your second or third, you will already be choosing better feuds and posting cleaner times — which is exactly how consistent winners are made.",
          },
        ],
      },
    ],
  },
  {
    slug: "astray-speedrun-tactics",
    path: "/blog/astray-speedrun-tactics",
    title: "Astray speedrun tactics: reading the maze two corridors ahead",
    excerpt:
      "The Astray maze rewards anticipation over reflexes. Here is how top players read the board ahead of the ball and turn a careful run into a fast one.",
    date: "2026-06-10",
    readingTime: "8 min read",
    tag: "Strategy",
    lead:
      "Astray looks simple — roll a ball to the exit, eight times — but the fast times all share one habit: the player is never looking at the ball. They are looking at where the ball is about to be. This is the difference between reacting and anticipating, and it is the core of every good Astray run. Before we get to tactics, though, there is something about how I built the Feud version of Astray that changes how you should practice it.",
    sections: [
      {
        heading: "The same eight mazes, every run — and that's deliberate",
        blocks: [
          {
            type: "p",
            text: "When I set Astray up for Feud, I made one decision that matters more than any tactic in this article: the maze generator is seeded by level number. Level 1 always produces the same 11×11 maze, level 2 the same 13×13 maze, and so on up to the 25×25 maze on level 8 — for every player, on every attempt. Nobody ever gets an easier or harder layout than you. That is what makes it a fair, pure test of skill, and it has a huge practical consequence:",
          },
          {
            type: "p",
            text: "Every second you spend learning a level is banked permanently. The route you find on attempt three is still the route on attempt thirty. Astray on Feud is not a reaction game with random courses — it is a memorization-and-execution game, closer to a speedrun category than to an arcade run. Treat it that way and your times drop fast.",
          },
        ],
      },
      {
        heading: "The clock starts once — and never pauses",
        blocks: [
          {
            type: "p",
            text: "One more thing worth knowing about the implementation: the timer starts when you begin level 1 and runs continuously to the moment you touch the exit of level 8. It does not pause between levels. Your recorded time is one number for the whole eight-maze gauntlet, measured to the hundredth of a second. That means hesitation at the start of a new level — the two seconds you spend getting your bearings — is exactly as expensive as hesitation mid-maze. Players who pre-learn each level's opening moves flow into new levels without that orientation pause, and it is worth several seconds across a full run.",
          },
        ],
      },
      {
        heading: "Why look-ahead beats reaction time",
        blocks: [
          {
            type: "p",
            text: "The ball in Astray carries momentum. By the time you see it reach a junction, it is already too late to turn cleanly — you overshoot, slap a wall, and bleed speed recovering. If instead your eyes are a corridor or two ahead, your hands turn before the ball arrives, and the ball flows through the gap without losing pace. Reaction time is fixed; anticipation is a skill you can train — and because the mazes never change, you can train it on the exact corridors you will race.",
          },
        ],
      },
      {
        heading: "Build a mental map on your scouting runs",
        blocks: [
          {
            type: "p",
            text: "Spend your first attempts on each level mapping it, not racing it. You are looking for the through-line: the shortest route that you can actually execute, not the theoretically shortest one. Note the two or three junctions where you keep hesitating — those are where the time is hiding. And remember the exit always sits in the far corner of the maze from where you start, so your route always has an overall diagonal direction; junctions that move you toward that corner are usually the right guess even before you have the level memorized.",
          },
          {
            type: "ul",
            items: [
              "Identify the commit points: long straights where you can safely build speed.",
              "Identify the danger points: tight double-turns where you must slow down first.",
              "Pick one route and run it every time. A consistent line you can repeat beats a faster line you fumble.",
            ],
          },
        ],
      },
      {
        heading: "Manage momentum like a driver, not a button-masher",
        blocks: [
          {
            type: "ol",
            items: [
              "Tap to turn, hold to sprint. Use short taps in twisty sections and longer holds only where there is room.",
              "Brake before corners. Ease off just before a turn so the ball does not slam the far wall.",
              "Hug the inside of turns. The inside line is shorter and keeps your momentum pointed forward.",
              "Never fight the ball. Rapid opposite inputs cancel momentum and leave it jittering in place.",
            ],
          },
        ],
      },
      {
        heading: "Stay calm on levels seven and eight",
        blocks: [
          {
            type: "p",
            text: "The late levels are large and tangled, and that is precisely where most runs fall apart. The instinct is to speed up to 'make up time,' but a controlled pace through a big maze almost always beats a frantic one that ends in a wall. Keep the same deliberate rhythm you used on the early levels; consistency through the final stretch is what protects a good time.",
          },
        ],
      },
      {
        heading: "A simple drill routine",
        blocks: [
          {
            type: "p",
            text: "If you want to improve quickly, stop running the whole maze end to end every time. Instead, isolate the two junctions that cost you the most and run just those sections until they are automatic. Then string the level back together. Do this kind of focused, repetitive practice in Try for Free mode, where runs are never recorded — it is the fastest way to turn a good Astray run into a winning one.",
          },
        ],
      },
    ],
  },
  {
    slug: "road-hopper-competitive-tactics",
    path: "/blog/road-hopper-competitive-tactics",
    title: "Road Hopper for competition: momentum, lane-timing, and clean lines",
    excerpt:
      "Casually, Road Hopper is about survival. Competitively, it is about never stopping. Here is how to keep forward momentum and post a low finish time.",
    date: "2026-06-02",
    readingTime: "7 min read",
    tag: "Strategy",
    lead:
      "Played casually, the hop-and-dodge game is about not dying. Played for a feud, it is about something subtly different: finishing the course as fast as possible. Survival and speed pull in opposite directions, and learning to lean toward speed — safely — is what separates a competitive time from a comfortable one. And as with Astray, there is a design decision in the Feud version that should shape how you practice.",
    sections: [
      {
        heading: "It is the same road for everyone — 110 steps of it",
        blocks: [
          {
            type: "p",
            text: "Road Hopper is not randomly generated per run. I built it on a fixed seed, so the world is identical for every player on every attempt: the same sequence of roads, rivers, and rail lines, with the same lane speeds and directions, every single time. The finish line sits exactly 110 steps from the start. Two things follow from that.",
          },
          {
            type: "ul",
            items: [
              "First, the leaderboard is a pure skill comparison — nobody's run was easier than yours, so the only way past a rival's time is to play the same course better.",
              "Second, the course is learnable. The stretch that keeps ending your runs today will be in the same place tomorrow, which means you can practice it specifically until it stops being a problem.",
            ],
          },
          {
            type: "p",
            text: "The 110-step figure also gives you a concrete way to think about cost: a perfect run is 110 forward hops. Every sideways shuffle and every second spent waiting on a square is overhead on top of that fixed minimum. Competitive play is the art of keeping that overhead near zero.",
          },
        ],
      },
      {
        heading: "Adopt the competitive mindset: forward bias",
        blocks: [
          {
            type: "p",
            text: "Every hop that is not forward costs you time. Sideways shuffles to dodge traffic are sometimes necessary, but each one is a small tax on your finish time. The competitive habit is a forward bias: default to moving ahead, and only step sideways when forward is genuinely blocked. Hesitation — sitting safely on a square waiting for a 'perfect' gap — is the most common time sink.",
          },
        ],
      },
      {
        heading: "Read lanes one ahead, not the lane you are in",
        blocks: [
          {
            type: "p",
            text: "Like most timed games, the skill is anticipation. While you are crossing the current lane, your eyes should already be solving the next one: where is the gap, and will it still be there when you arrive? Planning one lane ahead lets you flow through two lanes in rhythm instead of stopping between every one.",
          },
          {
            type: "ul",
            items: [
              "Watch the spacing and speed of vehicles, not just their position.",
              "Pre-decide your next hop so you move the instant the gap opens.",
              "Keep a steady rhythm — consistent timing is easier to sustain than bursts.",
            ],
          },
        ],
      },
      {
        heading: "Rivers and rails: respect the timing windows",
        blocks: [
          {
            type: "ol",
            items: [
              "On rivers, treat logs as moving platforms — match their drift and hop in rhythm rather than freezing.",
              "Never ride a log to the edge; hop off before it carries you out of bounds.",
              "On rails, the window is binary — fully clear or fully wait. Half-commitments are what end runs.",
            ],
          },
        ],
      },
      {
        heading: "Recover cleanly from near-misses",
        blocks: [
          {
            type: "p",
            text: "Even good runs include a moment where the gap closes and you have to break rhythm. The mistake is panicking and throwing two or three desperate hops. Instead, reset: take one safe square, re-read the lane ahead, and rebuild your rhythm. A half-second pause to reset is far cheaper than the time you lose flailing — or the run you lose entirely.",
          },
          {
            type: "p",
            text: "Try for Free practice runs are never recorded, so be aggressive there and learn exactly where your forward bias pays off and where it gets you into trouble. Save recorded attempts for runs you can finish cleanly — every one of them replaces your leaderboard time. Push the pace in practice, study your near-misses, and your finish times will steadily drop.",
          },
        ],
      },
    ],
  },
  {
    slug: "hosting-a-great-feud",
    path: "/blog/hosting-a-great-feud",
    title: "Hosting a great feud: choosing the right prize, game, and end time",
    excerpt:
      "A great feud is not just a prize — it is a well-run competition. Here is how hosts pick the prize, write the listing, choose the game, and set a timer that draws players.",
    date: "2026-05-24",
    readingTime: "7 min read",
    tag: "Hosting",
    lead:
      "Hosting on Feud is its own skill. The prize matters, but so does everything around it: an honest listing, a game that fits, and an end time that gives players room to compete. Get those right and your feud fills up; get them wrong and even a great prize sits quiet.",
    sections: [
      {
        heading: "Pick a prize people actually want to compete for",
        blocks: [
          {
            type: "p",
            text: "The best feud prizes are desirable, clearly describable, and genuinely yours to give. You do not need a luxury prize — you need something that makes a player think 'I'd put in real effort to win that.' Niche prizes with a passionate audience often draw more committed competition than generic ones.",
          },
        ],
      },
      {
        heading: "Write an honest, specific listing",
        blocks: [
          {
            type: "p",
            text: "Players decide whether to invest their time based on your listing. Vague or overstated listings erode trust and suppress entries. Be precise and truthful.",
          },
          {
            type: "ul",
            items: [
              "Use a clear title and a description that states condition, specifics, and anything a winner should know.",
              "Add at least one real photo or video of the actual prize — not a stock image.",
              "Set expectations about delivery so the eventual winner knows what happens next.",
            ],
          },
        ],
      },
      {
        heading: "Choose a game that matches your audience",
        blocks: [
          {
            type: "p",
            text: "Each feud is decided by one game from the library, and the game shapes who competes. A quick, pick-up-and-play game lowers the barrier and tends to attract more casual entrants; a deeper puzzle rewards dedicated players and can produce tighter competition. Match the game to the crowd you want, and link them to the game guide so newcomers are not scared off.",
          },
        ],
      },
      {
        heading: "Set a smart end time",
        blocks: [
          {
            type: "ol",
            items: [
              "Give players room to practice. Feuds go live immediately, so an extremely short timer limits competition to whoever happens to be online.",
              "Do not overshoot either. A timer that is too long loses urgency; momentum matters.",
              "Remember you can edit the end time while a feud is active if you need to extend interest.",
              "A feud can run up to 60 days from creation — use that range deliberately, not by default.",
            ],
          },
        ],
      },
      {
        heading: "Promote it, then follow through",
        blocks: [
          {
            type: "p",
            text: "If you are running a feud for your own community, Privacy Mode keeps it off the public hub and accessible only through the link you share — ideal for audience Feuds. Public or private, share the link where your audience already is, and keep an eye on the leaderboard as the deadline approaches.",
          },
          {
            type: "p",
            text: "When the feud ends, the top valid time wins. Reach out to your winner promptly and arrange delivery as you described. A host who runs a clean, honest feud builds a reputation that makes the next one fill up faster.",
          },
        ],
      },
    ],
  },
  {
    slug: "skill-vs-chance",
    path: "/blog/skill-vs-chance",
    title: "Skill vs. chance: why Feud is a competition, not gambling",
    excerpt:
      "Feud awards real prizes, but it is a game of skill — not gambling. Here is the practical difference, and why it matters for how the platform is built.",
    date: "2026-05-12",
    readingTime: "5 min read",
    tag: "How Feud works",
    lead:
      "Because Feud awards real prizes, people sometimes ask whether it is a form of gambling. It is not, and the distinction is not just semantics — it is built into how every feud works. The short version: gambling pays out on chance, while Feud pays out on performance.",
    sections: [
      {
        heading: "The practical difference between skill and chance",
        blocks: [
          {
            type: "p",
            text: "Gambling generally combines three things: you pay to enter (a wager), the outcome is decided by chance, and you win or lose money based on that chance. Remove any one of those and you no longer have gambling. Feud removes all three. There is no wager, the outcome is decided by skill, and the prize is earned by performance.",
          },
        ],
      },
      {
        heading: "No entry fee, no wager",
        blocks: [
          {
            type: "p",
            text: "Entering a feud is free, and you can take as many attempts as you like. You never stake money on the result. Without something of value risked on the outcome, the core ingredient of gambling simply is not present.",
          },
        ],
      },
      {
        heading: "Everyone starts under identical conditions",
        blocks: [
          {
            type: "p",
            text: "Every player faces the same game under the same rules, with no advantage tied to how long you have had an account. Boosts exist in some games, but they cannot be bought mid-run, only one can be used per attempt, every player is given three free ones of each kind on registration, and any leaderboard time set with one is marked on the leaderboard. Nothing on sale posts a time for you — how well you play is still the variable that decides the result.",
          },
        ],
      },
      {
        heading: "The outcome is determined by performance",
        blocks: [
          {
            type: "p",
            text: "Winners are decided by the fastest valid leaderboard time, not by a random draw. Two players can run the same feud a hundred times and the better player will consistently post the better time. That repeatability is the signature of a game of skill — chance does not reward practice, but skill does.",
          },
          {
            type: "p",
            text: "This is why fair play is enforced so strictly: cheats, automation, and exploits are invalidated precisely because they break the link between skill and outcome. Keeping that link intact is what makes Feud a competition rather than a lottery — and it is the principle the entire platform is designed around.",
          },
        ],
      },
    ],
  },
  {
    slug: "reading-the-leaderboard",
    path: "/blog/reading-the-leaderboard",
    title: "Reading a leaderboard: how your latest run decides winners",
    excerpt:
      "The leaderboard is the whole game. Here is how your leaderboard time is set, why every completed run counts, and how to read your position as the clock runs down.",
    date: "2026-04-28",
    readingTime: "5 min read",
    tag: "How Feud works",
    lead:
      "Everything in a feud comes down to one number: your leaderboard time, and where it sits when the timer ends. Understanding exactly how that board works changes how you practice and when you make your move.",
    sections: [
      {
        heading: "What your leaderboard time means",
        blocks: [
          {
            type: "p",
            text: "The leaderboard does not keep your fastest run, your average, or your total attempts. It keeps a single number for each player: the time of your most recent valid completed run. Post a faster run and you move up; post a slower run and it replaces your old time, so you can move down. At the scheduled end of the feud, whoever holds the top valid time wins the prize.",
          },
        ],
      },
      {
        heading: "Why every run counts",
        blocks: [
          {
            type: "p",
            text: "Because every completed run replaces your leaderboard time, a bad run is not harmless — it can drop you down the board. This is the most important thing for new players to internalize: practice in Try for Free mode, where runs are never recorded, and start a recorded attempt when you are ready to post a time you can stand behind.",
          },
        ],
      },
      {
        heading: "What makes a time valid",
        blocks: [
          {
            type: "ul",
            items: [
              "It is a genuine completion of the game under normal play.",
              "It does not rely on cheats, automation, exploits, or manipulation.",
              "It was set within the feud's active window.",
            ],
          },
          {
            type: "p",
            text: "Times that fail these conditions are invalidated, and repeated attempts to game the system can get an account flagged or banned. The board is meant to reflect real skill, and validity rules are how that is protected.",
          },
        ],
      },
      {
        heading: "Reading your position and timing your push",
        blocks: [
          {
            type: "p",
            text: "Check the gap between your time and the one above you — that tells you how much you need to find. Early in a feud, a strong time can sit at the top for a while; late in a feud, the board tends to tighten as serious players post their final runs. The savvy move is to bank a safe time early, then return near the deadline to see whether the board has moved and whether one more run is worth the risk — a slower finish would replace the time you banked.",
          },
        ],
      },
    ],
  },
];

// Old slugs → current paths (the hop-and-dodge game was renamed to Road Hopper
// in July 2026). Keeps previously indexed/shared URLs working via redirect.
export const BLOG_SLUG_REDIRECTS = {
  "crossy-road-competitive-tactics": "/blog/road-hopper-competitive-tactics",
};

export const getPostBySlug = (slug) =>
  BLOG_POSTS.find((post) => post.slug === slug) || null;

// Newest first, for the blog index.
export const getPostsSortedByDate = () =>
  [...BLOG_POSTS].sort((a, b) => new Date(b.date) - new Date(a.date));

export const formatPostDate = (isoDate) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
};
