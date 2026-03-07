import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const terms = [
  {
    title: "Skill-based games only",
    body: "All games on Feud are skill-based. Every player starts with the same conditions, with no pay-to-win or stat-based advantages.",
  },
  {
    title: "Win by best completion time",
    body: "Each game is a race for the best valid completion time. The player with the fastest valid completion is declared the winner.",
  },
  {
    title: "Eligibility",
    body: "You must be 18 or older to create or enter feuds. You are responsible for participating only where local laws allow.",
  },
  {
    title: "Free Entry Route",
    body: "Participants may submit one free entry per Feud by emailing support@feudgames.com with their full name, account email, and the Feud ID. Free entries must be received at least 24 hours before the scheduled end time and will be processed within 72 hours. Free entries are treated equally and have the same chance of winning as paid entries. No purchase is necessary to enter.",
  },
  {
    title: "Entry Limits & Ticket Counter",
    body: "Each Feud includes a visible countdown to the scheduled end time along with real-time entry tracking, allowing participants to monitor the status of the competition at all times.",
  },
  {
    title: "Seller shipping responsibility",
    body: "Sellers are responsible for shipping the prize item to the winner, including handling, delivery arrangements, and shipping or tracking proof.",
  },
  {
    title: "Funds held until delivery confirmation",
    body: "Funds are held securely by our payment processing partner until delivery is confirmed by the winner. Seller payout is released only after confirmation.",
  },
  {
    title: "Cancellation & Refunds",
    body: "If a feud is cancelled before it ends, or if it cannot be completed, paid entries are refunded. Free entries are marked as cancelled for that feud and no refund is due.",
  },
  {
    title: "Disputes / Non-Delivery",
    body: "Sellers must provide shipping or tracking proof, and the winner must confirm delivery before payout is released. If an item is not delivered, the winner can open a dispute. Payout is held while admins review available evidence from both parties, and may be delayed or withheld pending investigation. Resolution may release payout or issue refunds to paid entries.",
  },
  {
    title: "Immediate start, seller-set end time",
    body: "Feuds go live the moment they are created. Sellers choose the end time and can adjust it while the feud is active.",
  },
  {
    title: "Editing active feuds",
    body: "Active feuds allow edits to title, description, item specifics, images, videos, and the end time. There is no upcoming mode.",
  },
  {
    title: "Cloning feuds",
    body: "Cloning creates a new feud with the same information. It does not restore or revert a previous feud.",
  },
  {
    title: "Prohibited items",
    body: "Items must be legal and ethical. Sellers offering items such as pornography, human trafficking, organ trafficking, gambling, or food will be permanently banned without appeal.",
  },
  {
    title: "Not gambling",
    body: "Feud is a skill-based competition platform, not a gambling company.",
  },
  {
    title: "Platform commission",
    body: "A 10% commission is taken from all feuds to cover platform services and operations.",
  },
  {
    title: "Operator / Contact",
    body: "Operated by Feud (Ontario, Canada) (entity pending registration). Contact: support@feudgames.com",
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
