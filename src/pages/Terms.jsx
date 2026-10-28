import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";

export default function Terms() {
  const lastUpdated = "August 10, 2026";

  return (
    <ContentPageLayout
      title="Terms & Conditions"
      documentTitle="Terms & Conditions"
      description="The terms governing use of Feud, the skill-based competitive hub — eligibility, fair play, hosting rules, and winner determination."
      subtitle={`Last updated: ${lastUpdated}`}
    >
      <ContentSection>
        <p>
          These Terms &amp; Conditions (&quot;Terms&quot;) govern your access to and use of Feud
          (&quot;Feud&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) and the website at
          feuds.ca and related services (the &quot;Platform&quot;). By creating an account, entering or
          hosting a feud, or otherwise using the Platform, you agree to these Terms.
        </p>
      </ContentSection>

      <ContentSection heading="1. Skill-based games only">
        <p>
          All games on Feud are skill-based. Every player starts with the same conditions, with no
          advantages based on purchases, stats, or prior activity. Feud is a skill-based competition
          platform, not a gambling company.
        </p>
      </ContentSection>

      <ContentSection heading="2. Boosts and virtual items">
        <p>
          Boosts are in-game advantages available in supported feuds. Every registered player
          receives 2 free Boosts of each available kind, and any left unused top back up on a rolling
          72-hour cycle for as long as the feud they registered in remains active. Purchasing a pack of
          Boosts does not grant any advantage a free player couldn't eventually have — it only lets you
          skip the 72-hour wait for that refill. A Boost never determines the outcome of a run by itself
          — see Section 1 above. Purchased and free Boosts share the same balance and neither expire nor
          carry over once a feud ends.
        </p>
        <p>
          Some feuds also offer an Unlimited Boost Pass: a single purchase that removes the limit on how
          many Boosts you may hold, across every kind the game offers, for a fixed window of time stated
          at checkout. The Pass is the one Boost purchase that is time-limited — it ends when its window
          ends, whether or not you used it, and it does not carry over once a feud ends. It does not
          change how Boosts work during a run: you may still use only one Boost of each kind per attempt,
          exactly as every other player may. Buying a Pass while one is already running extends your
          existing window rather than replacing it. Any Boosts already in your balance are untouched
          while a Pass is active and remain available after it ends.
        </p>
      </ContentSection>

      <ContentSection heading="3. Eligibility">
        <p>
          You must be 18 or older to create or enter feuds. You are responsible for participating only
          where local laws permit skill-based competitions, and for complying with all applicable laws.
        </p>
      </ContentSection>

      <ContentSection heading="4. Win by fastest leaderboard time">
        <p>
          Each game is a race for the fastest valid completion time. Every completed attempt is
          recorded to the leaderboard automatically, and your leaderboard time is always your most
          recent completed attempt — a faster run moves you up, and a slower run replaces your previous
          time and can move you down. Practice runs in Try for Free mode are never recorded. The player
          with the fastest leaderboard time when the feud ends is declared the winner.
        </p>
      </ContentSection>

      <ContentSection heading="5. Feud duration">
        <p>
          Feuds go live the moment they are created. Hosts choose the end date and time, which may
          be edited while the feud is active. A feud cannot run for more than 60 days from the date of
          creation.
        </p>
      </ContentSection>

      <ContentSection heading="6. Host responsibilities">
        <p>
          Hosts are responsible for listing accurate prize descriptions, photos, and condition details,
          and for making the prize available to the winner after the feud ends.
        </p>
      </ContentSection>

      <ContentSection heading="7. Winner determination">
        <p>
          The winner is the player with the fastest leaderboard time — their most recent valid
          completed attempt — at the scheduled end of the feud. The winner's details are made available to the host through the Winners page upon feud
          conclusion, and the winner receives an email notification confirming their win.
        </p>
      </ContentSection>

      <ContentSection heading="8. Privacy Mode">
        <p>
          Hosts may enable Privacy Mode on a feud. When enabled, the feud is not publicly visible on
          the Platform and can only be accessed through the direct link shared by the host. This
          allows hosts to restrict participation to their own community.
        </p>
      </ContentSection>

      <ContentSection heading="9. Editing and cloning feuds">
        <p>
          Active feuds allow edits to the title, description, prize specifics, images, videos, and end
          time. There is no upcoming or scheduled mode; all feuds go live immediately upon creation.
          Cloning creates a new feud with the same listing information — it does not restore or revert a
          previous feud.
        </p>
      </ContentSection>

      <ContentSection heading="10. Fair play and prohibited conduct">
        <p>
          Attempts that rely on cheats, automation, bots, exploits, or any manipulation of results are
          invalid and may lead to disqualification. You may not interfere with the Platform, attempt to
          gain unauthorized access, or use the Platform for any unlawful purpose.
        </p>
      </ContentSection>

      <ContentSection heading="11. Prohibited prizes">
        <p>
          Prizes listed on Feud must be legal and ethical. Hosts listing prohibited prizes — including but
          not limited to pornography, weapons, controlled substances, items related to human
          trafficking, organ trafficking, or any other illegal goods — will be permanently banned
          without appeal.
        </p>
      </ContentSection>

      <ContentSection heading="12. Account flags and bans">
        <p>
          Hosts who violate platform rules will receive an account flag. Two flags result in a
          permanent ban. Feud reserves the right to remove any listing or account that violates these
          Terms at any time.
        </p>
      </ContentSection>

      <ContentSection heading="13. Cancellation">
        <p>
          If a feud is cancelled before it ends or cannot be completed, it will be marked as cancelled
          and no prize is awarded for that feud.
        </p>
      </ContentSection>

      <ContentSection heading="14. Advertising">
        <p>
          Feud generates revenue through advertisements displayed on the Platform.
        </p>
      </ContentSection>

      <ContentSection heading="15. Disclaimers and limitation of liability">
        <p>
          The Platform is provided on an &quot;as is&quot; and &quot;as available&quot; basis without
          warranties of any kind. To the maximum extent permitted by law, Feud is not liable for
          indirect, incidental, or consequential damages arising from your use of the Platform or
          interactions between users.
        </p>
      </ContentSection>

      <ContentSection heading="16. Changes to these Terms">
        <p>
          We may update these Terms from time to time. When we do, we will revise the &quot;Last
          updated&quot; date above. Your continued use of the Platform after changes take effect
          constitutes acceptance of the updated Terms.
        </p>
      </ContentSection>

      <ContentSection heading="17. Platform operation and contact">
        <p>
          Feud is operated by Feud (Ontario, Canada). For questions about these Terms, contact us at{" "}
          <a className="text-orange-500 hover:underline" href="mailto:lamine.diouf@feuds.ca">
            lamine.diouf@feuds.ca
          </a>
          .
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
