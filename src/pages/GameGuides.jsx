import { Link } from "react-router-dom";
import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";
import { GAME_GUIDES } from "../lib/gameGuides";

export default function GameGuides() {
  return (
    <ContentPageLayout
      title="Feud Game Guides"
      documentTitle="Game Guides"
      subtitle="Every feud is decided by skill in one of the games from the Feud Game Library. These in-depth guides explain how each game works, the controls on desktop and mobile, and the strategies that turn a good run into a winning leaderboard time."
    >
      <ContentSection heading="Why these guides exist">
        <p>
          On Feud, the player with the fastest leaderboard time when a feud ends wins the item.
          That means the difference between watching and winning is almost always technique — knowing
          the route, reading the board ahead of your character, and avoiding the small mistakes that
          add seconds to your time. Each guide below is written for that goal: practical, game-specific
          advice you can use on your very next attempt.
        </p>
        <p>
          Pick the game you are competing in, read the strategy section, then jump into a feud and put
          it into practice. You can attempt a feud&apos;s game as many times as you like before it ends,
          and every completed run counts — your most recent time is your leaderboard time — so every
          guide is really about running clean and fast, every time.
        </p>
      </ContentSection>

      <ContentSection heading="Browse the guides">
        <div className="grid gap-4 sm:grid-cols-2">
          {GAME_GUIDES.map((guide) => (
            <Link
              key={guide.slug}
              to={guide.path}
              className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-5 transition-colors hover:border-orange-300 hover:bg-orange-50/40"
            >
              <span className="text-lg font-semibold text-neutral-900 group-hover:text-orange-600">
                {guide.game}
              </span>
              <span className="mt-1 text-sm font-medium text-orange-500">{guide.tagline}</span>
              <span className="mt-3 text-sm leading-relaxed text-neutral-600">{guide.summary}</span>
              <span className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-neutral-500">
                <span className="rounded-full bg-neutral-100 px-2.5 py-1">{guide.difficulty}</span>
                <span className="rounded-full bg-neutral-100 px-2.5 py-1">{guide.levels}</span>
              </span>
              <span className="mt-4 text-sm font-semibold text-orange-500 group-hover:underline">
                Read the {guide.game} guide →
              </span>
            </Link>
          ))}
        </div>
      </ContentSection>

      <ContentSection heading="How scoring works across every game">
        <p>
          All Feud games share the same core scoring rule, so the fundamentals carry across the whole
          library:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Your latest valid time counts.</strong> Every completed run replaces your leaderboard
            time, so a slower run can move you down. Practice in Try for Free mode, where runs are never
            recorded.
          </li>
          <li>
            <strong>Everyone starts equal.</strong> No advantage is tied to account age or activity, and
            nothing you can buy posts a time for you.{" "}
            <Link className="text-orange-500 hover:underline" to="/blog/boosts-are-not-pay-to-win">
              Boosts
            </Link>{" "}
            are limited to one per attempt, given free to every player on registration, and marked on the
            leaderboard when used.
          </li>
          <li>
            <strong>Cheating is invalidated.</strong> Attempts that rely on automation, exploits, or
            manipulation do not count and can lead to disqualification. The leaderboard is meant to
            reflect real skill.
          </li>
          <li>
            <strong>The clock is the opponent.</strong> Whether a game is a maze, a race, or a logic
            puzzle, finishing cleanly and quickly is what moves you up the board.
          </li>
        </ul>
        <p>
          Ready to compete? Head to the{" "}
          <Link className="text-orange-500 hover:underline" to="/marketplace">
            Feud hub
          </Link>{" "}
          to find an active feud, or read{" "}
          <Link className="text-orange-500 hover:underline" to="/how-it-works">
            How Feud Works
          </Link>{" "}
          for the full rundown.
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
