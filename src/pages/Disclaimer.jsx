import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const terms = [
  {
    title: "Skill-based games only",
    body: "All games on Feud are 100% skill-based. Every player starts with the same level and conditions—no pay-to-win, no stat advantages.",
  },
  {
    title: "Win by best completion time",
    body: "Each game is a race for the best completion time. The player with the fastest valid completion is declared the winner.",
  },
  {
    title: "Seller shipping responsibility",
    body: "Sellers are solely responsible for shipping the prize item to the winner, including any handling and delivery arrangements.",
  },
  {
    title: "Funds held until receipt",
    body: "All funds are held in escrow until the winner confirms receipt of the item. Payouts occur only after confirmation.",
  },
  {
    title: "Cancellation and refunds",
    body: "Feuds can be cancelled at any time. All players who purchased a game pass will receive a refund if a feud is cancelled.",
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
];

export default function Disclaimer() {
  const navigate = useNavigate();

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
            onClick={() => navigate("/")}
            className="text-gray-500 hover:text-gray-700"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-4 text-sm text-gray-700">
          {terms.map((section, idx) => (
            <div key={section.title} className="space-y-2 py-3 border-b border-gray-200 last:border-0">
              <div className="font-semibold text-gray-900">{section.title}</div>
              <p className="leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-md bg-gray-800 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-900"
          >
            I agree
          </button>
        </div>
      </div>
    </div>
  );
}
