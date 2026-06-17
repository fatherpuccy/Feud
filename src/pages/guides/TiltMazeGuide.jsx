import { ContentSection } from "../../components/ContentPageLayout";
import GuideLayout from "./GuideLayout";

export default function TiltMazeGuide() {
  return (
    <GuideLayout
      slug="tilt-maze"
      title="Tilt Maze Guide: Move Every Ball at Once"
      subtitle="Tilt Maze is a puzzle where a single tilt slides every ball on the board. This guide covers the controls, how multi-ball moves work, and the planning that clears all eight levels quickly."
    >
      <ContentSection heading="What Tilt Maze is">
        <p>
          Tilt Maze is a logic-and-precision puzzle. The board holds one or more balls, and your goal
          is to roll <strong>every</strong> ball into the center target. The twist that makes it
          interesting: a single tilt moves all of the balls in the same direction at the same time, and
          each ball rolls until a wall stops it. Solve the board, and the next of eight levels loads.
          A timer runs throughout, so on Feud your finishing time is what the leaderboard ranks.
        </p>
        <p>
          With one ball it is a straightforward maze. With several balls it becomes a real puzzle,
          because the move that brings one ball closer to the center may push another into a dead end.
          The skill is finding a sequence of tilts that works for every ball at once.
        </p>
      </ContentSection>

      <ContentSection heading="Controls">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Start:</strong> click or tap the joystick to begin the level.
          </li>
          <li>
            <strong>Tilt:</strong> use the four joystick directions (up, down, left, right). Each tilt
            slides every ball that way until it hits a wall or the edge.
          </li>
          <li>
            <strong>Reset:</strong> press the space bar to reset the current level if a sequence goes
            wrong — often faster than trying to untangle a bad position.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How a run is scored on Feud">
        <p>
          The clock runs from your first move until the final level is solved, and your best valid time
          is saved to the feud&apos;s leaderboard. Because you can replay freely before the feud ends,
          the smart approach is to solve each level slowly the first time to learn the solution, then
          run the whole set again at speed once you know the move sequences by heart.
        </p>
      </ContentSection>

      <ContentSection heading="Strategy: plan the whole sequence">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>Think in full slides, not single steps.</strong> A ball does not stop mid-corridor —
            it travels until a wall blocks it. Picture where each ball ends up <em>before</em> you tilt.
          </li>
          <li>
            <strong>Solve the hardest ball first.</strong> When there are multiple balls, identify the
            one with the most constrained path and build your sequence around getting it home, then fit
            the easier balls into the same moves.
          </li>
          <li>
            <strong>Use walls as brakes.</strong> Walls are the only thing that stops a ball precisely.
            Plan moves that end with a ball pinned against the wall you want, setting up the next slide.
          </li>
          <li>
            <strong>Watch for balls that block each other.</strong> Two balls in the same row or column
            can collide and stop early. Sometimes that is useful; sometimes it ruins a line — know which
            before you commit.
          </li>
          <li>
            <strong>Reset early.</strong> If a position looks tangled, hit space and restart the level
            rather than spending moves trying to recover. A clean restart is usually faster.
          </li>
          <li>
            <strong>Memorize the move list.</strong> Once you solve a level, the solution is a fixed
            sequence of directions. Commit it to memory so your scoring run is just fast, confident
            inputs.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="Common mistakes">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Tilting without a plan.</strong> Random moves rarely converge when several balls
            move together. Map the sequence in your head first.
          </li>
          <li>
            <strong>Forgetting the other balls.</strong> It is easy to focus on one ball and accidentally
            knock another off course with the same tilt.
          </li>
          <li>
            <strong>Grinding a broken position.</strong> If a level is tangled, the reset key is faster
            than a long recovery.
          </li>
        </ul>
      </ContentSection>
    </GuideLayout>
  );
}
