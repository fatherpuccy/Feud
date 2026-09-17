import { Link } from "react-router-dom";
import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";
import EligibilityBanner from "../components/EligibilityBanner";

export default function HowItWorks() {
  return (
    <ContentPageLayout
      title="How Feud Works"
      documentTitle="How It Works"
      subtitle="Feud is a skill-based competitive hub. Hosts list real items as prizes, choose a game, and host a feud. Players compete head-to-head and the best performance wins the item."
    >
      <EligibilityBanner />

      <ContentSection heading="The basics">
        <p>
          A <strong>feud</strong> is a head-to-head competition built around a real item. A host puts
          up an item as the prize, selects one of the games from the Feud Game Library, and sets an end
          time. Players then attempt the game as many times as they like. When the feud closes, the
          player with the best valid completion time is declared the winner and receives the item.
        </p>
        <p>
          Every game on Feud is <strong>skill-based</strong>. Each player starts under identical
          conditions, with no advantages tied to spending, account age, or activity. Feud is a
          competition platform, not a gambling service.
        </p>
      </ContentSection>

      <ContentSection heading="For players">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>Browse the Feud hub.</strong> Explore active feuds and find an item worth
            competing for.
          </li>
          <li>
            <strong>Open a feud.</strong> Review the item details, photos, the game being played, and
            the current leaderboard.
          </li>
          <li>
            <strong>Start an attempt.</strong> Play the selected game. Your best valid completion time
            is recorded to the leaderboard automatically.
          </li>
          <li>
            <strong>Climb the leaderboard.</strong> Keep practicing and improving — only your best
            valid time counts.
          </li>
          <li>
            <strong>Win the item.</strong> If you hold the best valid time when the feud ends, you win
            and receive a confirmation email with next steps.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="For hosts">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>List your item.</strong> Add a clear title, an honest description, and at least one
            photo or video so players know exactly what they are competing for.
          </li>
          <li>
            <strong>Pick a game.</strong> Choose a game from the Feud Game Library to define how players
            compete.
          </li>
          <li>
            <strong>Set the schedule.</strong> Feuds go live immediately. Choose an end time up to a
            maximum of 60 days from creation. You can edit the end time while the feud is active.
          </li>
          <li>
            <strong>Host the competition.</strong> Players compete and the leaderboard updates in real
            time. You can optionally enable Privacy Mode to keep a feud off the public Feud hub.
          </li>
          <li>
            <strong>Crown the winner.</strong> When the feud ends, the player at the top of the
            leaderboard with a valid time wins the item. The result is shown on your dashboard and the
            winner is notified by email.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="How winners are decided">
        <p>
          Each game is a race for the best valid completion time. The leaderboard ranks every player's
          best recorded attempt. At the scheduled end of the feud, the player at the top of the
          leaderboard with a valid time is the winner. Results are based purely on performance — there
          is no random draw.
        </p>
      </ContentSection>

      <ContentSection heading="The games you compete in">
        <p>
          Every feud is built around one game from the Feud Game Library. The games are quick to learn
          but reward practice, and each one is timed so your best run is what climbs the leaderboard.
          We publish a detailed guide for each game with controls, scoring, and strategy:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <Link className="text-orange-500 hover:underline" to="/guides/astray">
              Astray
            </Link>{" "}
            — a 3D rolling-ball maze with eight levels.
          </li>
          <li>
            <Link className="text-orange-500 hover:underline" to="/guides/road-hopper">
              Road Hopper
            </Link>{" "}
            — a hop-and-dodge race across roads, rivers, and rails.
          </li>
          <li>
            <Link className="text-orange-500 hover:underline" to="/guides/tilt-maze">
              Tilt Maze
            </Link>{" "}
            — a puzzle where one tilt slides every ball at once.
          </li>
          <li>
            <Link className="text-orange-500 hover:underline" to="/guides/hexahedral">
              Hexahedral
            </Link>{" "}
            — a logic puzzle about pressing blocks flat in the fewest moves.
          </li>
          <li>
            <Link className="text-orange-500 hover:underline" to="/guides/rainbow-racers">
              Rainbow Racers
            </Link>{" "}
            — a two-lap 3D unicorn run, with six rivals trying to hold you up.
          </li>
        </ul>
        <p>
          New to the library? Start with the{" "}
          <Link className="text-orange-500 hover:underline" to="/guides">
            full game guides
          </Link>{" "}
          to learn the fastest way to play each one.
        </p>
      </ContentSection>

      <ContentSection heading="Fair play">
        <p>
          Feud is designed so that everyone competes on equal footing. Attempts that use cheats,
          automation, exploits, or manipulation are invalid and may lead to disqualification. Hosts
          and players who repeatedly break the rules can have feuds removed and accounts flagged or
          banned.
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
