import { ContentSection } from "../../components/ContentPageLayout";
import GuideLayout from "./GuideLayout";

export default function RainbowRacersGuide() {
  return (
    <GuideLayout
      slug="rainbow-racers"
      title="Rainbow Racers Guide: Two Laps Against the Clock"
      subtitle="Rainbow Racers is a 3D unicorn race over two laps of a giant rainbow circuit of rolling hills and S-bends. This guide covers the one-thumb controls, the sliding gold pads that knock you back down the track, and the lines that take seconds off a run."
    >
      <ContentSection heading="What Rainbow Racers is">
        <p>
          Rainbow Racers puts you on a unicorn at the start line of Nova Mile, a giant circuit of
          rolling hills and quick S-bends, striped in the colors of the rainbow. Six rival unicorns line up with you, and the
          race is two laps. On Feud the clock starts the moment the countdown ends and stops when you
          cross the line at the end of lap two. Your finishing time is what the leaderboard ranks.
        </p>
        <p>
          Your place in the race is shown for fun, but it does not affect your score. A run where you
          finish fourth in a fast time beats a run where you win the race slowly. The circuit, the
          gold pads and the rivals are the same for every player, so times are directly
          comparable. Only the color of the sky changes from one attempt to the next.
        </p>
      </ContentSection>

      <ContentSection heading="Controls">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Running:</strong> your unicorn gallops forward on its own. You only have to steer.
          </li>
          <li>
            <strong>Steer on a keyboard:</strong> <strong>A</strong> and <strong>D</strong>, or the
            left and right arrow keys.
          </li>
          <li>
            <strong>Steer on a phone or tablet:</strong> hold the left or right half of the screen.
            Let go to run straight.
          </li>
          <li>
            <strong>Brake (keyboard only):</strong> <strong>S</strong> or the down arrow. You will
            rarely want it, since braking always costs time.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How a run is scored on Feud">
        <p>
          The timer runs from the end of the countdown until you complete the second lap. The top of
          the screen shows your lap and race position, and your running time is in the bottom-left
          corner. A clean run takes just under a minute. You can replay freely before the feud ends,
          and your best valid time is the one that counts.
        </p>
      </ContentSection>

      <ContentSection heading="What changes your speed">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Leaving the track.</strong> Nova Mile is a narrow circuit. Once your unicorn is
            off the rainbow, it slows to a crawl, and it cannot go past the edge. Cutting a corner
            across the grass is always slower than staying on the track.
          </li>
          <li>
            <strong>Gold pads.</strong> Five gold strips, each one lane wide, sit on the circuit
            once a lap each — and they do not stay put. Every pad slides slowly left and right
            across the rainbow on its own sweep, so the lane that was clear on lap one may not be on
            lap two. Clip one and your unicorn is knocked back down the circuit: it keeps facing
            the way it was going but slides backwards for about two thirds of a second, losing
            roughly a hundred units of track and every bit of its speed, and you have no steering
            until it lets go. You then have to make that ground again from a standing start.
          </li>
          <li>
            <strong>Bumps.</strong> A collision shoves both unicorns. Being bumped from behind pushes
            you forward, but running into the back of a rival slows you down.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="Strategy: drive the shortest clean line">
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <strong>Hug the inside of every bend.</strong> Your unicorn does not lose speed when it
            turns, so the shortest route around the circuit is the fastest one. Stay close to the
            inside edge without crossing it. The tightest bends are slightly sharper than your unicorn
            can turn at full speed, so swing to the outside just before them and cut back to the inside.
          </li>
          <li>
            <strong>Link the S-bends.</strong> The circuit flicks left and right sixteen times a lap.
            Finish each bend already lined up for the next one instead of straightening out in between.
          </li>
          <li>
            <strong>Open up the hairpin.</strong> One corner is far tighter than the rest, and it is
            the one place a straight-line approach will run you off the rainbow. Move to the outside
            before you reach it, turn in late, and let the unicorn drift back out on the way through.
          </li>
          <li>
            <strong>Steer in short taps.</strong> Holding a direction for too long swings you wide on
            a track this narrow. Small, early corrections keep you on the inside line.
          </li>
          <li>
            <strong>Pick your side of a pad early.</strong> Watch which way a gold pad is drifting
            as you come up on it and commit to the side it is moving away from. Deciding late, or
            following it across the track, is how you end up on it — and being knocked back costs
            far more than the wider line you would have taken.
          </li>
          <li>
            <strong>Get clear of the pack early.</strong> The first corners are crowded. Go around
            rivals rather than into them, and use the opening straight to find open track.
          </li>
          <li>
            <strong>Learn the circuit once, then race it.</strong> The layout never changes. Spend an
            attempt learning where the bends tighten and where the hills hide the next turn, then run
            for time.
          </li>
        </ol>
      </ContentSection>

      <ContentSection heading="Common mistakes">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Oversteering into the edge.</strong> A long, held turn carries you off the track,
            where you slow to a crawl. Tap instead.
          </li>
          <li>
            <strong>Chasing position.</strong> Passing rivals only matters if it is on your line. The
            clock is the only score.
          </li>
          <li>
            <strong>Tailgating.</strong> Running into the back of a slower unicorn scrubs your speed.
            Move to a free lane before you catch up.
          </li>
          <li>
            <strong>Reading a pad from where it was.</strong> The gold pads move. Remembering one as
            "the pad on the blue stripe" will catch you out on the next lap, when it has slid two
            lanes over. Look at where it is now, not where it was.
          </li>
        </ul>
      </ContentSection>
    </GuideLayout>
  );
}
