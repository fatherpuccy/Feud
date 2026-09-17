// Central metadata for the Feud game guides. Used by the guides hub page,
// the individual guide pages, the in-app navigation, and SEO/sitemap wiring.
//
// Each guide is a substantial, original how-to-play + strategy article for one
// of the skill games in the Feud Game Library. Keeping the summaries here means
// the hub page and internal links stay in sync with the detail pages.

export const GAME_GUIDES = [
  {
    slug: "astray",
    path: "/guides/astray",
    title: "Astray Maze Guide",
    game: "Astray",
    tagline: "Roll the ball through eight 3D mazes against the clock.",
    summary:
      "Astray drops you into a rolling-ball maze rendered in 3D. Learn the controls, how the eight levels escalate, and the line-reading technique that shaves seconds off every run.",
    difficulty: "Medium",
    levels: "8 levels",
    bestFor: "Players who like precision steering and reading a maze ahead of time.",
  },
  {
    slug: "road-hopper",
    path: "/guides/road-hopper",
    title: "Road Hopper Guide",
    game: "Road Hopper",
    tagline: "Cross traffic, rivers, and rails without losing momentum.",
    summary:
      "A fast hop-and-dodge race across roads, rivers, and train tracks. We break down lane reading, safe-hop timing, and how to keep moving forward for the lowest possible finish time.",
    difficulty: "Easy to learn",
    levels: "110-step course",
    bestFor: "Players who like quick reflexes and rhythm-based timing.",
  },
  {
    slug: "tilt-maze",
    path: "/guides/tilt-maze",
    title: "Tilt Maze Guide",
    game: "Tilt Maze",
    tagline: "Tilt the board to roll every ball into the center.",
    summary:
      "Every move slides all the balls at once. This guide explains how to plan multi-ball moves, avoid wasted tilts, and clear all eight levels with a clean, fast solve.",
    difficulty: "Medium",
    levels: "8 levels",
    bestFor: "Players who enjoy spatial planning and puzzle logic.",
  },
  {
    slug: "hexahedral",
    path: "/guides/hexahedral",
    title: "Hexahedral Guide",
    game: "Hexahedral",
    tagline: "Press every block flat in the fewest moves possible.",
    summary:
      "A pure logic puzzle where you push 3D blocks down across a grid. Learn how rolling blocks behave, how to plan a route backward from the goal, and how to solve in the minimum moves.",
    difficulty: "Brain-teaser",
    levels: "Move-based puzzles",
    bestFor: "Players who like methodical, low-stress logic puzzles.",
  },
  {
    slug: "rainbow-racers",
    path: "/guides/rainbow-racers",
    title: "Rainbow Racers Guide",
    game: "Rainbow Racers",
    tagline: "Two laps of a giant rainbow track, with six rival unicorns in your way.",
    summary:
      "A 3D unicorn run where only your finishing time counts and six rivals exist to spoil it. Learn the one-thumb steering, how booster pads and bumps change your speed, how the rivals block and shove, and the cornering line that takes seconds off every lap.",
    difficulty: "Easy to learn",
    levels: "2-lap race",
    bestFor: "Players who like arcade racing and clean cornering.",
  },
];

export const getGuideBySlug = (slug) =>
  GAME_GUIDES.find((guide) => guide.slug === slug) || null;
