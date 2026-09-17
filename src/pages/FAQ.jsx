import ContentPageLayout, { ContentSection } from "../components/ContentPageLayout";
import EligibilityBanner from "../components/EligibilityBanner";

const FAQS = [
  {
    q: "What is Feud?",
    a: "Feud is a skill-based competitive hub. Hosts list real items as prizes, choose a game, and host a feud. Players compete head-to-head, and the player with the fastest leaderboard time when the feud ends wins the item.",
  },
  {
    q: "Does it cost anything to enter? Is Feud free?",
    a: "Feud is completely free for all participants. No purchase is necessary to enter any feud, there are no entry fees, and every attempt is free and unlimited. Because no payment is ever required to compete, Feud is a skill-based competition, not a gambling service.",
  },
  {
    q: "Is Feud gambling?",
    a: "No. Every game on Feud is skill-based. All players start under identical conditions with no advantage from spending or account history, and winners are determined by performance, not chance. Feud is a competition platform, not a gambling service.",
  },
  {
    q: "How do I win an item?",
    a: "Open a feud, start an attempt, and complete the selected game as fast as you can. Every completed attempt is saved to the leaderboard automatically, and your most recent run is your leaderboard time. If you hold the top time at the moment the feud ends, you win.",
  },
  {
    q: "How many times can I play a feud?",
    a: "You can attempt a feud's game as many times as you like before it ends. Every completed attempt counts: your most recent valid time replaces your previous one on the leaderboard, so a slower run can move you down. Try for Free practice runs are never recorded.",
  },
  {
    q: "How long does a feud last?",
    a: "Feuds go live the moment they are created. The host sets the end time, which can be up to 60 days from the date of creation. Hosts can edit the end time while a feud is active.",
  },
  {
    q: "Who can create or enter a feud?",
    a: "You must be 18 or older to create or enter feuds, and you are responsible for participating only where local laws permit skill-based competitions.",
  },
  {
    q: "What is Privacy Mode?",
    a: "Hosts can enable Privacy Mode on a feud so it is not listed publicly on the Feud hub. The feud is then accessible only through a direct link shared by the host, which lets hosts run competitions for their own community.",
  },
  {
    q: "What items are not allowed?",
    a: "Items must be legal and ethical. Prohibited items include (but are not limited to) pornography, weapons, controlled substances, and anything related to illegal goods or trafficking. Listing prohibited items results in a permanent ban.",
  },
  {
    q: "Can I edit a feud after it goes live?",
    a: "Yes. Active feuds allow edits to the title, description, item specifics, images, videos, and end time. All feuds go live immediately upon creation — there is no scheduled or upcoming mode.",
  },
  {
    q: "What does cloning a feud do?",
    a: "Cloning creates a brand-new feud using the same listing information. It does not restore, revert, or reopen a previous feud.",
  },
  {
    q: "What happens if a feud is cancelled?",
    a: "If a feud is cancelled before it ends or cannot be completed, it is marked as cancelled and no prize is awarded for that feud.",
  },
  {
    q: "How does Feud handle cheating?",
    a: "Attempts that rely on cheats, automation, exploits, or manipulation are invalid. Players or hosts who repeatedly break the rules can be disqualified, have feuds removed, and have their accounts flagged or banned.",
  },
  {
    q: "What games can I play on Feud?",
    a: "Feuds are built around games from the Feud Game Library, including Astray (a 3D rolling-ball maze), Road Hopper (a hop-and-dodge race), Tilt Maze (a multi-ball tilt puzzle), Hexahedral (a block-flattening logic puzzle), and Rainbow Racers (a two-lap 3D unicorn run past six obstructive rivals). Each game is timed, and we publish an in-depth guide for every game covering controls, scoring, and strategy.",
  },
  {
    q: "Do I need to install anything to play?",
    a: "No. Every game runs directly in your web browser on desktop, tablet, and mobile. There is nothing to download or install — open a feud, start an attempt, and play.",
  },
  {
    q: "How do I get a better time?",
    a: "Practice and route knowledge matter more than raw speed. Because every recorded run replaces your leaderboard time, learn the layout in Try for Free practice mode, where runs are never recorded, and start a recorded attempt when you can post a clean, fast run. Each game guide breaks down the specific techniques that save the most time.",
  },
  {
    q: "How do I contact Feud?",
    a: "You can reach the team at lamine.diouf@feuds.ca for support or general questions.",
  },
];

export default function FAQ() {
  return (
    <ContentPageLayout
      title="Frequently Asked Questions"
      documentTitle="FAQ"
      subtitle="Answers to the most common questions about playing, hosting, and winning on Feud."
    >
      <EligibilityBanner />

      {FAQS.map((item) => (
        <ContentSection key={item.q} heading={item.q}>
          <p>{item.a}</p>
        </ContentSection>
      ))}
    </ContentPageLayout>
  );
}
