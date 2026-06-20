import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";

export default function PrivacyPolicy() {
  const lastUpdated = "June 8, 2026";

  return (
    <ContentPageLayout
      title="Privacy Policy"
      documentTitle="Privacy Policy"
      description="How Feud collects, uses, and protects your personal information when you play, host, or browse the skill-based giveaway hub."
      subtitle={`Last updated: ${lastUpdated}`}
    >
      <ContentSection>
        <p>
          This Privacy Policy explains how Feud (&quot;Feud&quot;, &quot;we&quot;, &quot;us&quot;, or
          &quot;our&quot;) collects, uses, and protects your information when you use our website at
          feuds.ca and related services (the &quot;Platform&quot;). By using the Platform, you agree to
          the practices described in this policy.
        </p>
      </ContentSection>

      <ContentSection heading="Information we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account information</strong> such as your name, email address, and password when
            you register.
          </li>
          <li>
            <strong>Player contact details</strong> &mdash; when you register to play a feud we collect
            only your username, email address, and phone number. This information is collected for a
            single purpose: so the host can reach out to you if you win the item. We do not collect
            your home or shipping address.
          </li>
          <li>
            <strong>Activity data</strong> such as feuds you create or enter, game attempts,
            completion times, and leaderboard results.
          </li>
          <li>
            <strong>Technical data</strong> such as your IP address, browser type, device information,
            and pages visited, collected automatically through cookies and similar technologies.
          </li>
        </ul>
      </ContentSection>

      <ContentSection heading="How we use your information">
        <ul className="list-disc space-y-2 pl-5">
          <li>To operate the Platform, run feuds, and record leaderboard results.</li>
          <li>To contact a winner and connect them with the host who provided the item.</li>
          <li>To communicate with you about your account, feuds, and important updates.</li>
          <li>To prevent fraud, cheating, and abuse, and to enforce our Terms &amp; Conditions.</li>
          <li>To measure and improve the performance and content of the Platform.</li>
        </ul>
      </ContentSection>

      <ContentSection heading="Cookies and advertising">
        <p>
          We use cookies and similar technologies to keep you signed in, remember preferences, measure
          traffic, and display advertising.
        </p>
        <p>
          We use <strong>Google AdSense</strong>, a third-party advertising service, to serve ads on
          the Platform. Third-party vendors, including Google, use cookies to serve ads based on a
          user's prior visits to this and other websites. Google's use of advertising cookies enables
          it and its partners to serve ads to you based on your visit to our site and/or other sites on
          the Internet.
        </p>
        <p>
          You may opt out of personalized advertising by visiting{" "}
          <a
            className="text-orange-500 hover:underline"
            href="https://www.google.com/settings/ads"
            target="_blank"
            rel="noopener noreferrer"
          >
            Google Ads Settings
          </a>
          . You can also opt out of some third-party vendors' use of cookies for personalized
          advertising at{" "}
          <a
            className="text-orange-500 hover:underline"
            href="https://www.aboutads.info/choices/"
            target="_blank"
            rel="noopener noreferrer"
          >
            aboutads.info/choices
          </a>
          . Most browsers also let you refuse or delete cookies through their settings.
        </p>
      </ContentSection>

      <ContentSection heading="How we share information">
        <p>
          We do not sell your personal information. We share information only as needed to operate the
          Platform: with hosts to identify and award winners, with service providers who help us run
          the Platform (such as hosting, analytics, email, and advertising partners), and where
          required by law or to protect the rights and safety of Feud and its users.
        </p>
      </ContentSection>

      <ContentSection heading="Data retention and security">
        <p>
          <strong>Player information is kept only as long as it is needed to award a prize.</strong>
          When a feud ends, the contact information (username, email, and phone number) of every player
          who did not win is erased automatically. The winner's contact information is retained for
          <strong> 60 days</strong> so that the host can reach out and arrange delivery of the item.
          After 60 days, the winner's contact information is deleted as well.
        </p>
        <p>
          For other data, we retain personal information for as long as needed to provide the Platform
          and meet legal obligations, then delete or anonymize it. We use reasonable technical and
          organizational measures to protect your information, though no method of transmission or
          storage is completely secure.
        </p>
      </ContentSection>

      <ContentSection heading="Your rights">
        <p>
          Depending on where you live, you may have the right to access, correct, or delete your
          personal information, or to object to or restrict certain processing. To exercise these
          rights, contact us using the details below.
        </p>
      </ContentSection>

      <ContentSection heading="Children's privacy">
        <p>
          The Platform is intended for users who are 18 or older. We do not knowingly collect personal
          information from anyone under 18. If you believe a minor has provided us information, please
          contact us so we can remove it.
        </p>
      </ContentSection>

      <ContentSection heading="Changes to this policy">
        <p>
          We may update this Privacy Policy from time to time. When we do, we will revise the &quot;Last
          updated&quot; date above. Your continued use of the Platform after changes take effect
          constitutes acceptance of the updated policy.
        </p>
      </ContentSection>

      <ContentSection heading="Contact us">
        <p>
          If you have questions about this Privacy Policy or how we handle your information, contact us
          at{" "}
          <a className="text-orange-500 hover:underline" href="mailto:lamine.diouf@feuds.ca">
            lamine.diouf@feuds.ca
          </a>
          .
        </p>
      </ContentSection>
    </ContentPageLayout>
  );
}
