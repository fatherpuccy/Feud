import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";

export default function About() {
  return (
    <ContentPageLayout
      title="About Feud"
      documentTitle="About"
      subtitle="Feud is a competitive hub that turns winning real prizes into a game of skill."
    >
      <ContentSection heading="What we are building">
        <p>
          Feud reimagines how people win real prizes online, turning it into a competition. Instead of a
          random draw, players earn the chance to win real prizes through skill. Hosts list real prizes,
          choose a game, and host a feud. Players across the Feud hub compete head-to-head, and the
          person with the best valid performance when the feud ends takes the prize home.
        </p>
        <p>
          The result is a Feud hub that is fun to participate in, rewards practice and skill, and
          gives hosts an engaging new way to give away prizes and grow an audience.
        </p>
      </ContentSection>

      <ContentSection heading="Our principles">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Skill, not chance.</strong> Every game is skill-based. Everyone starts under the
            same conditions, and winners are decided by performance.
          </li>
          <li>
            <strong>Real prizes, real outcomes.</strong> Prizes are genuine goods listed by hosts and
            awarded to the winners.
          </li>
          <li>
            <strong>Fair competition.</strong> We invalidate cheating, automation, and exploits so the
            leaderboard reflects true skill.
          </li>
          <li>
            <strong>Transparency.</strong> Prize details, the game being played, and the live
            leaderboard are visible before you compete.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How Feud makes money">
        <p>
          Feud generates revenue primarily through advertising displayed across the platform. This
          model keeps competition free and accessible while supporting the services that run the
          Feud hub and power the games.
        </p>
      </ContentSection>

      <ContentSection heading="Where we operate">
        <p>
          Feud is operated from Ontario, Canada. We are focused on building a competitive Feud hub
          that is fair, fun, and trustworthy for both hosts and players. We continue to expand the game
          library, improve the experience, and add features that make hosting and winning feuds better.
        </p>
      </ContentSection>

      <ContentSection heading="Who we are">
        <p>
          Feud was founded and is run by <strong>Lamine</strong> and <strong>Abdoulaye</strong>,
          two Ontario-based developers who designed and built the platform — the Feud hub, the game
          library, the leaderboard and anti-cheat systems — and who write the strategy guides and
          articles published on the{" "}
          <a className="text-orange-500 hover:underline" href="/blog">
            Feud blog
          </a>
          . Everything on this site, from how a valid attempt is verified to how each game is tuned
          for competition, comes from building and playing the platform first-hand. Articles are
          written and fact-checked against the platform&apos;s actual code by Lamine and Abdoulaye,
          with drafting assistance from writing tools.
        </p>
      </ContentSection>

      <ContentSection heading="Game library credits">
        <p>
          The games in the Feud Game Library are built on open-source foundations, substantially
          adapted by us for fair competition — seeded levels so every player faces identical
          conditions, millisecond timing, and leaderboard and anti-cheat integration. Credit where
          it is due:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Astray</strong> is based on the public-domain WebGL maze by Rye Terrell.
          </li>
          <li>
            <strong>Road Hopper</strong> and <strong>Tilt Maze</strong> are adapted from
            MIT-licensed games by Talha Bin Yousaf.
          </li>
          <li>
            <strong>Hexahedral</strong> is adapted from the MIT-licensed puzzle by Matthew Miner.
          </li>
          <li>
            <strong>Rainbow Racers</strong> is adapted from the MIT-licensed js13k 2026 racing game by
            Antix Development.
          </li>
        </ul>
        <p>
          Full license texts ship with each game (for example{" "}
          <a className="text-orange-500 hover:underline" href="/games/road-hopper/LICENSE">
            Road Hopper&apos;s license
          </a>
          ).
        </p>
      </ContentSection>

      <ContentSection heading="Get in touch">
        <p>
          Questions, feedback, partnership ideas, or support requests are always welcome. Reach us at{" "}
          <a className="text-orange-500 hover:underline" href="mailto:lamine.diouf@feuds.ca">
            lamine.diouf@feuds.ca
          </a>
          .
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
