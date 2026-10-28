import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";

export default function Disclaimer() {
  return (
    <ContentPageLayout
      title="Disclaimer"
      documentTitle="Disclaimer"
      description="How Feud works: a free-to-play, skill-based competition platform — not gambling. Entry is always free, players must be 18 or older, and winners are decided by the fastest valid leaderboard time."
      subtitle="Feud is a skill-based competition platform, not a gambling service."
    >
      <ContentSection heading="Skill-based games only">
        <p>
          All games on Feud are skill-based. Every player starts with the same conditions, with no
          advantages based on purchases, stats, or prior activity. Feud is a skill-based competition
          platform, not a gambling company.
        </p>
      </ContentSection>

      <ContentSection heading="Free to play — no purchase necessary">
        <p>
          Feud is completely free for all participants. No purchase is necessary to enter any feud.
          All attempts are free and unlimited, and every attempt is recorded toward the leaderboard
          automatically.
        </p>
      </ContentSection>

      <ContentSection heading="Eligibility">
        <p>
          You must be 18 or older to create or enter feuds. You are responsible for participating only
          where local laws permit skill-based competitions.
        </p>
      </ContentSection>

      <ContentSection heading="Win by fastest leaderboard time">
        <p>
          Each game is a race for the fastest valid completion time. Every completed attempt counts:
          your leaderboard time is your most recent completed attempt, so a slower run can move you
          down. The player with the fastest leaderboard time when the feud ends is declared the winner.
        </p>
      </ContentSection>

      <ContentSection heading="Winner determination">
        <p>
          The winner is the player with the fastest leaderboard time — their most recent valid
          completed attempt — at the scheduled end of the feud. Winner details are made available to the host through the Winners page upon feud
          conclusion. The winner will also receive an email notification confirming their win.
        </p>
      </ContentSection>

      <ContentSection heading="Immediate start and host-set end time">
        <p>
          Feuds go live the moment they are created. Hosts choose the end date and time. A feud cannot
          run for more than 60 days from the date of creation.
        </p>
      </ContentSection>

      <ContentSection heading="Privacy Mode">
        <p>
          Hosts may enable Privacy Mode on their feud. When enabled, the feud is not publicly visible on
          the platform and can only be accessed through the direct link shared by the host. This allows
          hosts to restrict participation exclusively to their own community.
        </p>
      </ContentSection>

      <ContentSection heading="Editing active feuds">
        <p>
          Active feuds allow edits to title, description, prize specifics, images, videos, and end time.
          There is no upcoming or scheduled mode — all feuds go live immediately upon creation.
        </p>
      </ContentSection>

      <ContentSection heading="Cloning feuds">
        <p>
          Cloning creates a new feud with the same listing information. It does not restore or revert a
          previous feud.
        </p>
      </ContentSection>

      <ContentSection heading="Cancellation">
        <p>
          If a feud is cancelled before it ends or cannot be completed, it will be marked as cancelled
          and no prize will be awarded for that feud.
        </p>
      </ContentSection>

      <ContentSection heading="Prohibited prizes">
        <p>
          Prizes listed on Feud must be legal and ethical. Hosts listing prohibited prizes — including but
          not limited to pornography, weapons, controlled substances, items related to human
          trafficking, organ trafficking, or any other illegal goods — will be permanently banned
          without appeal.
        </p>
      </ContentSection>

      <ContentSection heading="Account flags and bans">
        <p>
          Hosts who violate platform rules will receive an account flag. Two flags result in a permanent
          ban. Feud reserves the right to remove any listing or account that violates these terms at any
          time.
        </p>
      </ContentSection>

      <ContentSection heading="Platform operation and contact">
        <p>
          Feud is a registered business operating in Ontario, Canada. For questions, contact us at{" "}
          <a className="text-orange-500 hover:underline" href="mailto:lamine.diouf@feuds.ca">
            lamine.diouf@feuds.ca
          </a>
          .
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
