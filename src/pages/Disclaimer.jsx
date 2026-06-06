import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const terms = [
  {
    title: "Skill-Based Games Only",
    body: "All games on Feud are skill-based. Every player starts with the same conditions, with no advantages based on purchases, stats, or prior activity. Feud is a skill-based competition platform, not a gambling company.",
  },
  {
    title: "Win by Best Completion Time",
    body: "Each game is a race for the best valid completion time. The player with the fastest valid completion when the Feud ends is declared the winner.",
  },
  {
    title: "Free to Play",
    body: "Feud is completely free for all participants. No purchase is necessary to enter any Feud. All attempts are free and unlimited. Every attempt is recorded toward the leaderboard automatically.",
  },
  {
    title: "Eligibility",
    body: "You must be 18 or older to create or enter Feuds. You are responsible for participating only where local laws permit skill-based competitions.",
  },
  {
    title: "Winner Determination",
    body: "The winner is the player with the best valid completion time at the scheduled end of the Feud. Winner details are made available to the host through the Winners page upon Feud conclusion. The winner will also receive an email notification confirming their win.",
  },
  {
    title: "Immediate Start and Host-Set End Time",
    body: "Feuds go live the moment they are created. Hosts choose the end date and time. A Feud cannot run for more than 60 days from the date of creation.",
  },
  {
    title: "Privacy Mode",
    body: "Hosts may enable Privacy Mode on their Feud. When enabled the Feud will not be publicly visible on the platform and can only be accessed through the direct link shared by the host. This allows hosts to restrict participation exclusively to their own community.",
  },
  {
    title: "Editing Active Feuds",
    body: "Active Feuds allow edits to title, description, item specifics, images, videos, and end time. There is no upcoming or scheduled mode. All Feuds go live immediately upon creation.",
  },
  {
    title: "Cloning Feuds",
    body: "Cloning creates a new Feud with the same listing information. It does not restore or revert a previous Feud.",
  },
  {
    title: "Cancellation",
    body: "If a Feud is cancelled before it ends or cannot be completed, it will be marked as cancelled and no prize will be awarded for that Feud.",
  },
  {
    title: "Prohibited Items",
    body: "Items listed on Feud must be legal and ethical. Hosts listing prohibited items including but not limited to pornography, weapons, controlled substances, items related to human trafficking, organ trafficking, or any other illegal goods will be permanently banned without appeal.",
  },
  {
    title: "Account Flags and Bans",
    body: "Hosts who violate platform rules will receive an account flag. Two flags result in a permanent ban. Feud reserves the right to remove any listing or account that violates these terms at any time.",
  },
  {
    title: "Platform Operation",
    body: "Feud is a registered business operating in Ontario, Canada. Contact: lamine.diouf@feuds.ca",
  },
];

export default function Disclaimer() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const closeDisclaimer = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate(isAuthenticated ? "/profile" : "/", { replace: true });
  };

  useEffect(() => {
    // Trap background scroll
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="text-lg font-semibold text-gray-900">Terms &amp; Conditions</div>
          <button
            type="button"
            onClick={closeDisclaimer}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-4 text-sm text-gray-700">
          {terms.map((section) => (
            <div key={section.title} className="space-y-2 py-3 border-b border-gray-200 last:border-0">
              <div className="font-semibold text-gray-900">{section.title}</div>
              <p className="leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={closeDisclaimer}
            className="rounded-md bg-gray-800 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-900"
          >
            I agree
          </button>
        </div>
      </div>
    </div>
  );
}
