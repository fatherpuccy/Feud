import { ContentSection } from "../../components/ContentPageLayout";
import GuideLayout from "./GuideLayout";

export default function CrossyRoadGuide() {
  return (
    <GuideLayout
      slug="crossy-road"
      title="Crossy Road Guide: Cross Fast, Finish Faster"
      subtitle="Crossy Road on Feud is a hop-and-dodge race across roads, rivers, and rails. This guide explains the controls, how the course is timed, and the lane-reading rhythm that keeps you moving forward."
    >
      <ContentSection heading="What Crossy Road is">
        <p>
          Crossy Road is a fast forward-racing game. You guide a character hop by hop across a stream of
          obstacles — busy roads with moving cars, rivers you cross by hopping on floating logs, and
          train tracks that fire across the screen. The course is a fixed run of roughly 110 steps, and
          a timer counts the whole way. Reach the end without getting hit, swept off, or run over, and
          your finishing time goes to the leaderboard.
        </p>
        <p>
          Unlike the endless mobile version, the Feud course has a defined finish line, so this is a
          sprint rather than a survival game. The winning skill is keeping forward momentum: every
          fraction of a second you spend hesitating on a safe tile is time added to your run.
        </p>
      </ContentSection>

      <ContentSection heading="Controls">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Forward:</strong> the hop that matters most — it moves you one step closer to the
            finish.
          </li>
          <li>
            <strong>Back, left, and right:</strong> use these to dodge traffic, line up with a gap, or
            step onto a passing log. Sideways hops do not cost you progress, so use them freely to find
            a safe lane.
          </li>
          <li>
            <strong>Desktop:</strong> the arrow keys map to the four directions.
          </li>
          <li>
            <strong>Mobile and tablet:</strong> on-screen directional buttons let you hop with your
            thumb. Tap rather than hold — each tap is one clean hop.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How a run is scored on Feud">
        <p>
          The timer runs from your first hop until you cross the finish line, and your best valid time
          is what the feud&apos;s leaderboard keeps. You can replay as much as you want before the feud
          closes, so treat early runs as reconnaissance: learn where the rivers and rail sections sit,
          then push for speed once you know what is coming.
        </p>
      </ContentSection>

      <ContentSection heading="Strategy: keep moving forward">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>Read the next lane, not the current one.</strong> Before you finish a hop, you
            should already know whether the lane ahead is clear. Planning one row ahead is the single
            biggest time-saver.
          </li>
          <li>
            <strong>Hop into gaps, not in front of cars.</strong> Aim for the space behind a vehicle
            that just passed — that gap is the safest and longest-lasting window.
          </li>
          <li>
            <strong>On rivers, match the log&apos;s movement.</strong> Step onto a log as it moves
            toward your path, then hop off before it carries you to the edge. Never stand still on a
            log near the screen boundary.
          </li>
          <li>
            <strong>Respect the train tracks.</strong> Trains are fast and unforgiving. Wait for one to
            pass, then cross immediately in the gap rather than gambling on a partial crossing.
          </li>
          <li>
            <strong>Use sideways hops to wait safely.</strong> If the lane ahead is blocked, shuffle
            left or right on a safe row instead of stopping — it keeps your timing fluid and your eyes
            on the traffic pattern.
          </li>
          <li>
            <strong>Build a rhythm.</strong> Many sections have a repeating traffic cadence. Once you
            feel the beat, you can hop on rhythm without stopping, which is where the fastest times come
            from.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="Common mistakes">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Over-hopping forward.</strong> Mashing forward into a lane you have not read is the
            number-one cause of a run-ending collision.
          </li>
          <li>
            <strong>Freezing on safe tiles.</strong> Hesitation feels safe but it is pure lost time.
            Keep a steady cadence and use sideways hops to wait.
          </li>
          <li>
            <strong>Drifting off the screen on logs.</strong> A log will carry you past the edge if you
            linger. Always plan your exit hop the moment you land on one.
          </li>
        </ul>
      </ContentSection>
    </GuideLayout>
  );
}
