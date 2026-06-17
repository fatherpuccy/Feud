import { ContentSection } from "../../components/ContentPageLayout";
import GuideLayout from "./GuideLayout";

export default function AstrayGuide() {
  return (
    <GuideLayout
      slug="astray"
      title="Astray Maze Guide: Roll Faster, Win More Feuds"
      subtitle="Astray is a 3D rolling-ball maze with eight escalating levels. This guide covers the controls, what changes as the maze grows, and the line-reading habits that take seconds off a clean run."
    >
      <ContentSection heading="What Astray is">
        <p>
          Astray is a physics-based maze game. You control a small metal ball and the camera follows it
          from above as it rolls across a tiled floor surrounded by brick walls. Your only job is simple
          to describe and surprisingly hard to do quickly: steer the ball from its starting corner to
          the maze exit. Do that eight times — the maze grows larger and more tangled with each level —
          and the run is complete. A timer runs the entire time, and on Feud that finishing time is
          exactly what the leaderboard ranks.
        </p>
        <p>
          Because the ball moves with momentum, Astray rewards smooth, deliberate steering over frantic
          taps. A ball that is carrying speed in the right direction is fast; a ball ping-ponging off
          walls is slow. Most of the time you lose in Astray comes from over-correcting, not from
          getting lost.
        </p>
      </ContentSection>

      <ContentSection heading="Controls">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Desktop:</strong> use the four arrow keys to push the ball up, down, left, and
            right. Holding a key keeps applying force in that direction, so the ball accelerates the
            longer you hold it.
          </li>
          <li>
            <strong>Mobile and tablet:</strong> a touch joystick appears on screen. Drag from the
            joystick toward the direction you want to roll; the further you push, the stronger the nudge.
          </li>
          <li>
            <strong>Instructions:</strong> on desktop you can hold the <strong>I</strong> key at any
            time to bring the in-game instructions back up.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How a run is scored on Feud">
        <p>
          The clock starts on your first input and stops the moment you clear the final level. Your best
          valid time is saved to the feud&apos;s leaderboard automatically, and you can take as many
          attempts as you like before the feud ends. That changes how you should practice: early runs
          are for learning the maze layouts, and later runs are where you push for a clean, fast time
          now that you know the route.
        </p>
      </ContentSection>

      <ContentSection heading="Strategy: how to shave off seconds">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>Look ahead, not at the ball.</strong> Keep your eyes a corridor or two in front of
            the ball so your next turn is already planned. Reacting at the last moment is what causes
            overshoots.
          </li>
          <li>
            <strong>Tap to turn, hold to sprint.</strong> Use short taps for tight, twisty sections and
            longer holds only on straightaways where there is room to build speed safely.
          </li>
          <li>
            <strong>Brake before corners.</strong> Ease off just before a turn so the ball does not
            slam into the far wall. A controlled corner is faster than a fast corner you have to recover
            from.
          </li>
          <li>
            <strong>Use walls as guides, not bumpers.</strong> Hugging the inside of a turn keeps your
            line short. Bouncing off the outside wall wastes both distance and momentum.
          </li>
          <li>
            <strong>Commit to one route.</strong> Once you have learned a level, run the same path every
            time. Muscle memory is worth more than finding a marginally shorter line you cannot execute
            cleanly.
          </li>
          <li>
            <strong>Stay calm on later levels.</strong> Levels seven and eight are large. The temptation
            is to speed up, but that is where most runs fall apart. Keep the same controlled pace you
            used on the early levels.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="Common mistakes">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Holding a direction too long.</strong> The ball keeps accelerating, sails past the
            opening, and you lose time turning around.
          </li>
          <li>
            <strong>Tapping frantically in tight sections.</strong> Rapid opposite inputs cancel your
            momentum and leave the ball jittering in place.
          </li>
          <li>
            <strong>Not learning the layout first.</strong> Blind exploration on a timed run is slow.
            Spend an attempt or two mapping each level before chasing a fast time.
          </li>
        </ul>
      </ContentSection>
    </GuideLayout>
  );
}
