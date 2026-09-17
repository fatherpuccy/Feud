import { ContentSection } from "../../components/ContentPageLayout";
import GuideLayout from "./GuideLayout";

export default function RainbowRacersGuide() {
  return (
    <GuideLayout
      slug="rainbow-racers"
      title="Rainbow Racers Guide: Two Laps Against the Clock"
      subtitle="Rainbow Racers is a 3D unicorn run over two laps of a giant rainbow circuit of rolling hills and S-bends, with six rival unicorns trying to hold you up. This guide covers the one-thumb controls, how booster pads and bumps change your speed, what the rivals do to you, and the lines that take seconds off a run."
    >
      <ContentSection heading="What Rainbow Racers is">
        <p>
          Rainbow Racers puts you on a unicorn at the start line of Nova Mile, a giant circuit of
          rolling hills and quick S-bends, striped in the colors of the rainbow. Six rival unicorns line up with you, and the
          run is two laps. On Feud the clock starts the moment the countdown ends and stops when you
          cross the line at the end of lap two. Your finishing time is what the leaderboard ranks.
        </p>
        <p>
          The six rivals are not trying to beat you to the line. Their whole job is to cost you time.
          They chase you down, sit in front of you and slow to a crawl, cut across the lane you were
          about to use, and lean on you through the bends to put you on the grass. You cannot drop
          them for good either: a rival left behind gets a run at catching back up, and one that ends
          up too far up the road will dawdle until you arrive.
        </p>
        <p>
          Your place in the race is shown for fun, but it does not affect your score, and with the
          rivals loitering rather than racing it usually reads first. The clock is the only thing that
          counts. The circuit, the booster pads and the rivals behave the same way for every player,
          so times are directly comparable. Only the color of the sky changes from one attempt to the
          next.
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
            <strong>Booster pads.</strong> Gold strips, each one lane wide, sit on the track five
            times per lap. Running over one gives a short burst above top speed.
          </li>
          <li>
            <strong>Bumps.</strong> A collision shoves both unicorns, and a rival can never shove you
            further up the road — being hit by one only ever costs you. Running into the back of a
            rival costs you most of all, which is exactly why they keep putting themselves there.
          </li>
          <li>
            <strong>Being leaned on.</strong> A rival alongside you in a bend is steering into you, not
            past you. The push carries you towards the edge, and off the rainbow you slow to a crawl.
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
            <strong>Take boosters that are on your line.</strong> A booster in the lane you were
            already using is free time. Crossing the whole track to reach one usually costs more than
            it gives.
          </li>
          <li>
            <strong>Do not fight the pack, go round it.</strong> The rivals come at you in waves, and
            each one backs off for a moment after it makes contact. That moment is your gap: change
            lane early and take it, rather than trading bumps with a unicorn that is happy to trade.
          </li>
          <li>
            <strong>Read the unicorn in front.</strong> One that drifts across into your lane is setting
            up to brake in front of you. Commit to the other side before it arrives, because once it
            is on your nose you are stuck behind it.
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
            <strong>Chasing position.</strong> Passing rivals only matters if it is on your line, and
            they are not racing you anyway. The clock is the only score.
          </li>
          <li>
            <strong>Tailgating.</strong> Running into the back of a rival scrubs your speed, and a
            rival that has settled in front of you is waiting for exactly that. Move to a free lane
            before you catch up.
          </li>
          <li>
            <strong>Getting even.</strong> Shoving a rival back costs you the same speed it costs them,
            and they do not care about their own lap. Drive past the problem instead.
          </li>
        </ul>
      </ContentSection>
    </GuideLayout>
  );
}
